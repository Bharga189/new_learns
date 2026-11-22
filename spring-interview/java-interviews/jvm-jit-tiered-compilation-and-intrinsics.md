# JVM Internals: Tiered Compilation and How Intrinsics Replace Java Code

## Overview
HotSpot runs Java code through several execution tiers: an interpreter, two C1 ("client") compilers with different profiling depth, and the C2 ("server") optimizing compiler. Most hot methods never run as the Java source you wrote — they are compiled to native code, and for a fixed set of well-known methods, even the Java *body* is discarded in favour of a hand-written assembly routine.

That last step is an **intrinsic**. Understanding the path from `@IntrinsicCandidate` in the JDK sources to a concrete `StubRoutines` call explains a whole class of behaviour that looks mysterious from Java: why `System.arraycopy` copies at memory speed, why `Math.sqrt` is a single instruction, why turning on a diagnostic flag can change whether a bug is reachable, and why a JVM bug can live in a method you never called directly.

This page is the companion to `jvm-c2-intrinsics-and-java4shell.md`, which uses these mechanics to explain CVE-2026-114938.

## Key Concepts

### Execution tiers

| Level | Compiler | Characteristics |
|---|---|---|
| 0 | Interpreter | No profiling beyond basic counters; bytecode dispatched in C++ |
| 1 | C1 | Compiled quickly, no profiling; good for short-lived code |
| 2 | C1 | Limited profiling (counters only) |
| 3 | C1 | Full profiling — the usual first compiled tier, feeds C2 |
| 4 | C2 | Optimizing compiler; uses profile data for inlining, devirtualization, escape analysis, vectorization |

- **Invocation and back-edge counters** decide promotion: a method is queued for compilation when it crosses its threshold, and a loop inside a long-running method triggers **OSR** (on-stack replacement) so the loop body is optimized while it is still running.
- **`-XX:+PrintCompilation`** prints every compilation as `<ms> <compile_id> <tier> <method> (<size> bytes) [flags]`; tier `3` and `4` appear as `3`/`4`, `%` marks OSR, `s` a synchronized method, `!` a method with exception handlers, `n` a native wrapper. When C2 replaces an earlier version, the old one is printed as `made not entrant` and a **deoptimization** moves running frames back to a lower tier.
- **`-XX:TieredStopAtLevel=1`** caps execution at C1 (fast startup), **`-XX:-TieredCompilation`** uses C2 only (slower warm-up, better peak).
- **Code cache**: compiled methods live as `nmethod` entries in a separate executable memory region; `-XX:+PrintCodeCache` / `jcmd <pid> Compiler.CodeHeap_Analytics` show occupancy.

### Intrinsics

- **Definition**: an intrinsic is a method whose call site C2 replaces with either (a) an inline IR expansion built by `LibraryCallKit`, or (b) a direct call into a hand-written assembly stub in `StubRoutines` / `SharedRuntime`.
- **Selection is not done by the annotation.** `@IntrinsicCandidate` is a marker for JDK tooling and documentation. At runtime HotSpot matches the *declaring class + method name + signature* against the `vmIntrinsics` table (`vmIntrinsics.hpp` + `vmSymbols`); a match sets `Method::intrinsic_id()` when the class is linked.
- **C2 consults that id** in `Parse::do_call()`: if `intrinsic_id() != vmIntrinsics::_none` and the intrinsic is not disabled by a flag, `do_intrinsic(...)` in `library_call.cpp` takes over and the Java bytecode is never parsed for that call.
- **Flags are checked per intrinsic.** `-XX:-UseBASE64Intrinsics`, `-XX:-UseAESIntrinsics`, `-XX:-UseSHA256Intrinsics`, `-XX:-UseCountedLoopSafepoints` and friends cause the intrinsic path to be skipped, at which point C2 compiles the normal Java body — which is why these flags work as mitigations for intrinsic bugs.
- **Hardware gating happens in the stub generator, at JVM startup.** The x86-64 Base64 stub is emitted only if the CPU reports AVX-512 VBMI; on other CPUs the vulnerable instruction path does not exist in the code cache at all.
- **The contract**: an intrinsic must be observationally identical to the Java body — same return value, same exceptions in the same cases, same bounds behaviour, same null handling, same memory semantics. C2 does not verify this. It is a promise made by whoever wrote the stub.
- **Blind spot**: once C2 emits a stub call, it cannot see the stores inside. Any bounds check, null check or exception ordering that the Java body would have performed must be reproduced by hand in assembly.

## Code Example – Reading a tiered compilation log

```java
public class TierLog {
    static int sum(int[] data) {          // hot loop -> OSR, then C2
        int s = 0;
        for (int v : data) s += v;
        return s;
    }

    public static void main(String[] args) {
        int[] data = new int[1_000_000];
        for (int round = 0; round < 20_000; round++) {
            sum(data);                    // crosses the invocation threshold
        }
        String s = "abc";
        for (int i = 0; i < 10; i++) s = s + i;   // StringBuilder path, mostly C1
        System.out.println(s.length());
    }
}
```

```bash
java -XX:+PrintCompilation TierLog
```

```text
    120    1       3       TierLog::sum (22 bytes)
    121    2       4       TierLog::sum (22 bytes)
    118    1 %     4       TierLog::sum @ 4 (22 bytes)      # OSR: loop optimized while running
    410   14       3       java.lang.StringBuilder::append (50 bytes)
    412   14       3       java.lang.StringBuilder::append (50 bytes)   made not entrant
```

Reading it: the method was compiled by C1 at tier 3, then recompiled by C2 at tier 4; the `%` entry is on-stack replacement for the loop; the `made not entrant` line is a deoptimization that sent new invocations back to a lower tier.

## Code Example – Confirming that an intrinsic is in play

Intrinsic selection leaves no trace in Java source, so confirm it from the running process rather than from your `PATH`.

```bash
# 1. Which runtime is actually executing?
jcmd <PID> VM.version

# 2. Are the intrinsic flags in the state you expect?
jcmd <PID> VM.flags -all | grep -E 'UseBASE64Intrinsics|UseAES|UseAVX'
#    -XX:-UseBASE64Intrinsics  ->  UseBASE64Intrinsics = false

# 3. Did the method reach C2, and did the call get inlined?
java -XX:+PrintCompilation -XX:+UnlockDiagnosticVMOptions -XX:+PrintInlining MyApp
```

The `-XX:+PrintInlining` log marks intrinsic call sites (the exact wording varies by JDK version, e.g. a trailing `(intrinsic)` next to `java.util.Arrays::copyOf`) — the clearest confirmation that the stub, not the Java body, is what runs.

```java
import java.util.Base64;
import java.nio.charset.StandardCharsets;

public class WarmDecoder {
    private static volatile int sink;

    public static void main(String[] args) {
        Base64.Decoder d = Base64.getDecoder();
        byte[] src = "A".repeat(64).getBytes(StandardCharsets.US_ASCII);
        byte[] dst = new byte[4096];
        // ~10k invocations is the usual C2 threshold; after this the stub handles decodeBlock
        for (int i = 0; i < 200_000; i++) sink += d.decode(src, dst);
        System.out.println("warm: " + ProcessHandle.current().pid());
        // inspect this PID with jcmd while it sleeps
        try { Thread.sleep(60_000); } catch (InterruptedException ignored) { }
    }
}
```

## Explanation

### The path from a Java call to an assembly stub

1. **Class link time.** When `java.util.Base64$Decoder` is loaded, HotSpot checks each method against the intrinsic table. `decodeBlock(byte[], int, int, byte[], int, boolean)` matches an entry, so its `Method` object gets a non-zero `intrinsic_id`.
2. **Profiling.** Calls run in the interpreter and then C1, accumulating counters and type profiles for the call site.
3. **Threshold crossed.** The method is queued for C2, either by invocation count or by back-edge count (OSR).
4. **C2 parses the method.** At the call to `decodeBlock`, `Parse::do_call()` sees the intrinsic id, checks the enabling flags, and hands control to the intrinsic implementation instead of `Parse::do_java_call`.
5. **Dispatch to native.** For Base64 the generated code calls `StubRoutines::base64_decode`, a routine emitted by `StubGenerator::generate_base64_decodeBlock` at JVM startup — with an AVX-512 VBMI variant only if the CPU supports it.
6. **The Java body is never compiled for that call site.** This is the step that matters for security: the bytecode-level checks that the method's source implies are simply not part of the generated code.

Contrast the two flavours of intrinsic:

| Flavour | How C2 handles it | Examples |
|---|---|---|
| IR expansion (`LibraryCallKit`) | C2 builds ordinary IR nodes inline, so the optimizer still sees and can fold the operations | `Math.abs`, `Integer.bitCount`, `Objects.checkIndex`-style range work, `String.indexOf` fast paths |
| Stub call | C2 emits `call StubRoutines::...`; the work inside is invisible to the optimizer | `System.arraycopy`, `Arrays.copyOf`, AES/SHA block transforms, Base64 decode blocks |

The second row is where Java's memory safety stops being a property of the compiled IR and becomes a property of somebody's assembly.

### What an intrinsic must reproduce

Everything the Java body guarantees, and nothing less:

- **Bounds**: never touch `dst` outside `[0, dst.length)`, and never read `src` outside its length, including when the input is malformed.
- **Exceptions**: throw the same exception type at the same point, and do not leave observable side effects before it if the Java body would not.
- **Null and state checks**: `null` arguments, closed streams, zero-length inputs.
- **Semantics of partial work**: e.g., `Base64.Decoder.decode(byte[], byte[])` may leave a partially written destination when decoding fails — the contract permits that *inside* the destination array, which is exactly the distinction Java4Shell violated by writing *outside* it.
- **Memory ordering**: whatever the Java memory model requires, including for `volatile`-adjacent operations.

There is no runtime verification of any of this. An intrinsic bug is a JVM bug, not an application bug, and it can be unreachable in the interpreter yet reachable after warm-up — which is why "it works in my local run" and "it doesn't reproduce in a unit test" are weak signals for this class of defect.

### Why the flags are a real mitigation lever

`-XX:-UseBASE64Intrinsics` is not a hack around the decoder; it is the documented switch that makes `do_intrinsic` bail out, so C2 compiles `decodeBlock`'s Java body, complete with its bounds checks. Because the flag is read per intrinsic at compile time, it must be applied to the JVM that is actually serving traffic and followed by a restart — changing the shell's `JAVA_HOME` or a `Dockerfile` label does nothing to a process that is already compiled and running.

Note the interaction with tiering: the vulnerable path requires tier 4. A service that is restarted frequently and never warms past C1 may never execute the stub, which makes "it didn't crash in staging" even less meaningful.

## Related Tips

- **Interview framing**: "What does the JIT do to a method after 10k calls?" — it profiles, then C2 compiles it, and for intrinsic candidates C2 replaces the call with a stub, so the Java body (and its checks) may never run at all. That single sentence explains both the performance profile of `arraycopy` and the shape of CVE-2026-114938.
- **When a bug "disappears" under a debugger or with `-Xint`**: the interpreter has no intrinsics. Reproducing with `-Xint` (or `-XX:TieredStopAtLevel=1`) changes which implementation executes, so it is a diagnostic tool, not proof that the bug is fixed.
- **Order of operations for verification**: check the runtime version (`jcmd VM.version`), then the effective flags (`jcmd VM.flags -all`), then the compilation log. The JDK on `PATH` and the JDK inside a container image are frequently not the same binary.
- **Don't set `-XX:UseAVX=2` fleet-wide**: it is honoured on x86-64 only, costs performance beyond Base64 because other JVM operations also lose AVX-512, and native ARM64 JVMs refuse to start with it.
- **For library authors**: if a method is on HotSpot's intrinsic list, assume your benchmark and your threat model both depend on an implementation you cannot read from Java. Test with the intrinsic explicitly disabled as well as enabled.

---
*File: `jvm-jit-tiered-compilation-and-intrinsics.md`*
