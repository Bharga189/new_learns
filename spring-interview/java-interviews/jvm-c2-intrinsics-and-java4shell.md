# JVM Internals: C2 Intrinsics and the Java4Shell Bounds-Check Failure

## Overview
**Java4Shell** (CVE-2026-114938, disclosed 17 November 2026) is a heap out-of-bounds write in OpenJDK's hardware-accelerated Base64 decoder, rated 9.2 (Critical) under CVSS 4.0 and 8.1 under CVSS 3.1. Although the name echoes Log4Shell and Spring4Shell, the mechanism is unrelated: there is no JNDI lookup, deserialization or expression evaluation. The bug lives in **HotSpot's C2 JIT intrinsic** for Base64 and is a length-underflow that produces an all-ones store mask.

The interesting part — and the reason it makes a good interview question — is *why Java's array bounds checks never applied*. The answer is a lesson in how memory safety is delegated at the JIT boundary: C2 replaces a Java method body with a trusted native stub, and from that point the only thing enforcing bounds is the stub's own arithmetic.

## Key Concepts

- **Tiered compilation**: a method starts interpreted, is profiled and compiled by C1, and after roughly 10,000 invocations (tier 4) is compiled by C2, the optimizing compiler.
- **Intrinsic**: a method C2 refuses to compile from Java and instead replaces with a call to a hand-written HotSpot assembly routine (`StubRoutines`). Correctness contract: *identical observable semantics to the Java body* — same return value, same exceptions, same bounds behavior.
- **`@IntrinsicCandidate`**: the annotation marking a method whose call sites may be replaced by an intrinsic. `java.util.Base64.Decoder`'s internal `decodeBlock(...)` is one; on x86-64 it becomes `StubRoutines::base64_decode`.
- **Why intrinsics exist**: SIMD. The Base64 stub uses AVX-512 VBMI instructions to convert 64 input bytes into 48 output bytes per step, instead of a byte-at-a-time table lookup in Java.
- **Bounds check**: in ordinary Java, `dst[i] = b` is guarded by a comparison against `dst.length`. C2 hoists and eliminates checks it can prove redundant, but never removes a check it cannot reason about.
- **Blind spot**: a call to a stub is *opaque* to C2. The compiler cannot see the vector stores inside the assembly, so it cannot instrument them. It must trust the stub to write no further than the length it was promised.
- **Masked store**: AVX-512 writes use a 64-bit mask, where bit *i* enables the store of byte *i*. A mask of `~0ULL` means "write all 64 bytes".
- **`BZHI`** (*zero high bits starting with specified bit position*): the instruction used to build that mask from a length. It reads the count from the low byte of the operand, and any count ≥ 64 leaves all 64 bits set.

## Code Example – Observing intrinsic selection

No source changes are needed; the JIT decision is visible at runtime. Warm the decoder, then check whether the intrinsic is active in the running process.

```java
import java.nio.charset.StandardCharsets;
import java.util.Base64;

public class IntrinsicCheck {
    private static volatile int sink;

    public static void main(String[] args) {
        Base64.Decoder decoder = Base64.getDecoder();
        byte[] src = "A".repeat(64).getBytes(StandardCharsets.US_ASCII);
        byte[] dst = new byte[4096];

        // ~10k invocations is enough to reach the C2 tier
        for (int i = 0; i < 200_000; i++) {
            sink += decoder.decode(src, dst);
        }
        System.out.println("warmed; now inspect with: jcmd " + ProcessHandle.current().pid() + " VM.flags -all");
    }
}
```

```bash
# In the same process, confirm the workaround flags are in effect
jcmd <PID> VM.flags -all | grep -E 'UseBASE64Intrinsics|UseAVX'
# -XX:-UseBASE64Intrinsics  -> UseBASE64Intrinsics = false
# -XX:UseAVX=2              -> UseAVX = 2
```

## Code Example – Bounded trigger (safe to run)

The public PoC from Calif shows the corruption without crashing: every byte written outside the decoded output still lands *inside* a larger backing array, so nothing else in the JVM is damaged. It warms the decoder to C2, then decodes a malformed tail into a 4096-byte array.

```java
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Base64;

/** Bounded standalone trigger: every write stays inside a real 4096-byte array. */
public final class Base64Trigger {
    private static volatile int sink;

    public static void main(String[] args) {
        Base64.Decoder decoder = Base64.getDecoder();
        byte[] valid     = "A".repeat(64).getBytes(StandardCharsets.US_ASCII);
        byte[] malformed = ("A".repeat(64) + "=").getBytes(StandardCharsets.US_ASCII);
        byte[] target    = new byte[4096];

        // Warm-up: get decodeBlock compiled to the AVX-512 intrinsic
        for (int i = 0; i < 200_000; i++) {
            sink += decoder.decode(valid, target);
        }

        Arrays.fill(target, (byte) 0x5a);
        boolean rejected = false;
        try {
            decoder.decode(malformed, target);     // 64 'A' + '='  (17.0.6+)
        } catch (IllegalArgumentException expected) {
            rejected = true;                       // thrown AFTER the write happened
        }

        int changed = 0, first = -1, last = -1;
        for (int i = 50; i < target.length; i++) {
            if (target[i] != (byte) 0x5a) {
                changed++;
                if (first < 0) first = i;
                last = i;
            }
        }

        System.out.printf("runtime=%s rejected=%s changed=%d first=%d last=%d%n",
                System.getProperty("java.runtime.version"), rejected, changed, first, last);
        if (!rejected || changed != 62 || first != 50 || last != 111) {
            System.err.println("NOT REPRODUCED");
            System.exit(1);
        }
        System.out.println("REPRODUCED");
    }
}
```

On an affected runtime the decoder rejects the input, yet **62 bytes at offsets 50–111** of the 4096-byte array were overwritten — 62 bytes past the end of the 50-byte logical output buffer.

## Code Example – The faulty stub arithmetic

The essential logic of the x86-64 tail handler, in pseudocode:

```cpp
// Tail handler: fewer than 64 input bytes remain
input_mask  = bzhiq(-1, input_length);
output_len  = (input_length / 4) * 3;        // 1 / 4 * 3 = 0

if (input[input_length - 1] == '=') {
    output_len -= 1;                          // 0 - 1 = -1  (no non-negative check)
    input_mask >>= 1;
}
if (input[input_length - 2] == '=') {
    output_len -= 1;                          // may reach -2
    input_mask >>= 1;
}

output_mask = bzhiq(-1, output_len);          // -1 -> low byte 255 -> all 64 bits set

evmovdqub(Address(dst, dp), output_mask, tmp, true, Assembler::AVX_512bit);
```

Any tail of the form `=`, `==`, `X=`, `X==`, `XY=` or `===` makes `output_len` zero, and the padding decrement drives it negative. `BZHI` then leaves the mask fully set, turning a masked store into a full 64-byte overwrite.

## Explanation

The failure has four layers, and each one is worth being able to explain on its own.

**1. The JIT boundary is where the checks stop.** In interpreted or C1 code, the Base64 decode loop is ordinary Java: every `dst[dp + n] = ...` carries a bounds check against `dst.length`. Once C2 recognizes the `@IntrinsicCandidate` method, it emits `call StubRoutines::base64_decode` and stops looking inside. The vector stores are invisible to the compiler, so no check can be inserted around them. C2's implicit contract is that the stub writes at most `decodedOutLength` bytes.

**2. The caller's allocation was correct.** `Base64.Decoder.decode(byte[])` sizes the result with `ceil(65 / 4) * 3 - 1 = 50` bytes. The Java layer was not the bug; the buffer really is 50 bytes long.

**3. The stub computed its own bound from a signed value.** The tail handler derives the number of output bytes as `(remaining / 4) * 3`, then subtracts one per padding character. A one-byte tail yields `0`, and the padding adjustment makes it `-1`. There is no assertion that the result stayed non-negative.

**4. An underflow became an unbounded store.** The count is converted to a mask with `BZHI`, which truncates the count to its low byte. `-1` becomes 255, which is ≥ 64, so no bits are cleared: `output_mask == ~0ULL`. `evmovdqub` therefore writes all 64 bytes at offset 48 of a 50-byte array — 62 bytes past the end. This is the classic "length underflow feeding an implicit trust decision" shape, the same family as Heartbleed.

**Why the exception does not contain the damage.** The stub detects the malformed input, returns early, and the Java layer throws `IllegalArgumentException`. But the store already happened, and a Java exception does not roll back native memory writes. In `decode(byte[])` the exception propagates before the `Arrays.copyOf(dst, ret)` fix-up, and applications that catch the exception and continue (`return null` for a bad token) keep running on a corrupted heap. A write into unused heap space goes unnoticed; a write into a neighbouring object header surfaces later, often as a crash during garbage collection.

**Why exploitation is not automatic.** The overwrite is *constrained*: only the landing position is attacker-controlled, and the bytes are mostly a fixed pattern (`69 a6 9a`, with bytes 48–63 always `0x9a`) plus leftover tail bytes filled with `a`. Calif's chain first corrupts a neighbouring array's length (a "writer"), which upgrades the fixed spill into a bounded chosen-value write, then corrupts a second array's length to read heap contents back through an application response (a "reader", i.e. a heap disclosure). Reaching reliable RCE required per-application heap grooming, TLAB-aware placement and live request scheduling — there is no universal payload.

**Prerequisites matter for triage.** The vulnerable path only runs when *all* of the following hold:

| Condition | Detail |
|---|---|
| Runtime | OpenJDK 17.0.6+ (also 21, 25, 27); Java 8 and 11 are not affected |
| Distribution | Oracle Java SE, Corretto, Temurin, Microsoft Build, Zulu, Liberica, SapMachine, Red Hat OpenJDK, GraalVM for JDK |
| CPU | x86-64 with AVX-512 **VBMI** (Intel Ice Lake/Sapphire Rapids+, AMD Zen 4+); ARM64 unaffected |
| Code path | Attacker-controlled input reaching `Base64.getDecoder()` / `getUrlDecoder()`; `getMimeDecoder()` bypasses the intrinsic |
| JIT state | The method must be compiled to C2, so the decoder has to be hot |

CPU check on Linux (all four flags must be present):

```bash
grep -m1 '^flags' /proc/cpuinfo | tr ' ' '\n' | grep -E '^(avx512f|avx512bw|avx512vbmi|bmi2)$'
```

**Fixed releases** (Oracle builds end in `.1`): 17.0.21.1+4, 21.0.13.1+4, 25.0.5.1+4, 27.0.1.1+4. Rebuild container images rather than only updating the host JDK, and restart the JVM so it picks up the new runtime.

**Interim mitigations** if a patch cannot ship immediately:

```bash
-XX:-UseBASE64Intrinsics   # narrow: keeps the Java decode loop, no AVX-512 Base64 path
-XX:UseAVX=2               # broader: disables AVX-512 entirely; x86-64 only
```

`-XX:UseAVX=2` is not recognised by native ARM64 JVMs, which will fail to start — never put it in a shared startup configuration for a mixed-architecture fleet.

## Related Tips

- **Interview framing**: "If Java is memory-safe, how did this happen?" The answer is that Java's safety is a property of compiled code the JIT can see; intrinsics hand that responsibility to C++/assembly, and C2 trusts them. The bug was never a bypass of a check — the check simply does not exist at that layer.
- **Why 17.0.6 specifically**: that is when the AVX-512 Base64 intrinsic landed. Older builds either lack the path or take a different threshold (`128 × 'A' + '='` instead of `64 × 'A' + '='` on some 17 builds).
- **Detection idea**: a decoder exception is not proof of safety. If Base64 input is untrusted, the version and flags of the *running* process matter more than the JDK on `PATH` — verify with `jcmd <PID> VM.version` and `jcmd <PID> VM.flags -all`.
- **Don't cargo-cult the flags**: `-XX:-UseBASE64Intrinsics` costs throughput on Base64-heavy paths but leaves the rest of the JIT untouched; `-XX:UseAVX=2` affects every AVX-512-using JVM operation, so measure before choosing it as a long-term setting.
- **Process lesson**: the crash was reported publicly in June 2026 and a root-cause fix (`openjdk/jdk#32781`) was proposed in September but closed without merging. It was patched only after a demonstrated pre-auth RCE — a reminder that "it only causes a crash" is not a valid triage conclusion.

---
*File: `jvm-c2-intrinsics-and-java4shell.md`*
