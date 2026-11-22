# JVM Internals: Building a CI Harness That Actually Exercises JIT Intrinsics

## Overview
A test suite can pass for years without ever executing the intrinsic it is supposed to cover. The intrinsic is only selected when **all** of the following hold: the method reaches C2, the CPU reports the required features at JVM startup, the relevant `-XX:-Use...Intrinsics` flag is on, and the call site is not excluded by inlining or compilation policy. Normal CI violates at least two of those: tests are short-lived (no warm-up), and hosted runners are usually older Xeon or ARM instances without AVX-512 VBMI, SHA-NI or whichever extension the path needs.

Java4Shell is the concrete cost of that gap: the vulnerable path was reachable only on AVX-512 VBMI hardware after roughly 10,000 invocations, which is precisely the configuration no default pipeline runs.

This page covers what "exercised" has to mean, how to verify that a stub was actually selected, and how to lay out the matrix without doubling CI cost.

## Key Concepts

### Why intrinsics escape normal CI

| Failure mode | Symptom | Fix |
|---|---|---|
| No warm-up | Method stays interpreted or C1; stub never called | Loop or force tier 4 |
| New JVM per test | Compilation never amortises | One forked JVM per corpus, not per case |
| Wrong hardware | Feature-gated intrinsic falls back silently | Dedicated runner + explicit skip |
| `-Xint` / `-XX:-TieredCompilation` in the pipeline | No JIT at all | Assert the flag state |
| Intrinsic disabled by a workaround flag | Java path runs, tests pass | Assert `Use...Intrinsics=true` |
| Crash-only assertions | Corruption undetected, only SIGSEGV caught | Invariant tests on the destination buffer |

### What "exercised" must prove

Three separate assertions, in increasing cost:

1. **Selected** — the method was compiled to C2 and the intrinsic was used.
2. **Differential** — results are byte-identical to the `-XX:-Use...Intrinsics` reference run.
3. **Invariant** — the stub wrote nothing outside the destination it was promised (the assertion Java4Shell needed).

A test that only does (2) can pass while never selecting the intrinsic, because both runs took the Java path. A test that only does (1) proves the stub ran but not that it is correct.

### Harness axes

| Axis | Values worth running |
|---|---|
| Compiler | `-XX:-TieredCompilation` (C2 only), default tiered, `-XX:TieredStopAtLevel=1` (control) |
| Intrinsic | default, `-XX:-UseBASE64Intrinsics`, `-XX:UseAVX=2`, `-XX:UseAVX=3` |
| Hardware | x86-64 AVX-512 VBMI, x86-64 AVX2-only, AArch64 |
| Input corpus | tails 0–63 × padding positions, large inputs, malformed families |
| JDK | oldest supported LTS, latest LTS, current head |

Per-PR runs the cheap subset (default + disabled intrinsic on the developer's architecture); the full matrix belongs on a nightly schedule against self-hosted hardware.

## Code Example – A harness that reports what happened

The portable version needs nothing but the JDK: warm the decoder, then assert on a forked run's compilation log.

```java
import java.nio.charset.StandardCharsets;
import java.util.Base64;

/** Warms decodeBlock to C2 and emits a stable marker for the CI log parser. */
public final class IntrinsicWarmup {
    private static volatile int sink;

    public static void main(String[] args) {
        Base64.Decoder decoder = Base64.getDecoder();
        byte[] src = "A".repeat(64).getBytes(StandardCharsets.US_ASCII);
        byte[] dst = new byte[4096];

        for (int i = 0; i < 50_000; i++) {       // comfortably past the tier-4 threshold
            sink += decoder.decode(src, dst);
        }
        System.out.println("WARMUP_DONE sink=" + sink);
    }
}
```

```bash
# compileonly keeps the log small; C2-only skips the C1 tiers entirely
java -XX:-TieredCompilation \
     -XX:CompileCommand='compileonly,java.util.Base64$Decoder::decodeBlock' \
     -XX:+PrintCompilation -cp target/test-classes IntrinsicWarmup \
  | tee /tmp/compilation.log

# Assert the method reached tier 4 rather than being compiled by C1
grep -E 'Base64\$Decoder::decodeBlock' /tmp/compilation.log | grep -E '\s4\s' || {
  echo 'decodeBlock never reached C2 - intrinsic not exercised'; exit 1; }
```

`compileonly` restricts compilation to the one method, which makes the log deterministic and avoids noise from every other hot method in the test. `-XX:-TieredCompilation` removes the C1 stages so the first compilation is already tier 4 — the same trick lets a short test reach C2 without a long warm-up.

## Code Example – Forcing and checking compilation with WhiteBox

For JDK-internal tests, the WhiteBox API removes the guesswork: it can compile a method at a chosen level and report whether it is compiled.

```java
import java.lang.reflect.Method;

public final class ForcedCompilation {
    public static void main(String[] args) throws Exception {
        Class<?> wbClass = Class.forName("jdk.test.whitebox.WhiteBox");
        Object wb = wbClass.getMethod("getWhiteBox").invoke(null);

        Method decode = Class.forName("java.util.Base64$Decoder")
                .getDeclaredMethod("decodeBlock", byte[].class, int.class, int.class,
                                   byte[].class, int.class);
        decode.setAccessible(true);

        // Signature varies by JDK: newer builds accept (Method, level)
        wbClass.getMethod("enqueueMethodForCompilation", Method.class, int.class)
               .invoke(wb, decode, 4);

        boolean compiled = (boolean) wbClass.getMethod("isMethodCompiled", Method.class)
                                            .invoke(wb, decode);
        System.out.println("decodeBlock compiled=" + compiled);
        if (!compiled) throw new IllegalStateException("C2 compilation did not happen");
    }
}
```

```bash
# WhiteBox requires a diagnostic-VM opt-in and the test library on the boot class path
java -XX:+UnlockDiagnosticVMOptions -XX:+WhiteBoxAPI \
     -Xbootclasspath/a:"$JAVA_HOME/lib/whitebox.jar" \
     --add-exports java.base/jdk.internal.misc=ALL-UNNAMED \
     -cp target/test-classes ForcedCompilation
```

The `whitebox.jar` is built by the JDK's `make build-test-lib` and is not shipped in a normal JDK; the `isMethodCompiled` signature also differs between releases. Treat this as the rigorous option for a JDK or JVM-vendor test suite, and the `PrintCompilation` check as the portable one for application repositories.

## Code Example – The CI matrix

```yaml
name: jvm-intrinsics

on:
  pull_request:
  schedule: [{ cron: '0 3 * * *' }]      # full hardware matrix nightly

jobs:
  intrinsic:
    strategy:
      fail-fast: false
      matrix:
        include:
          - runner: ubuntu-24.04
            flags: '-XX:-TieredCompilation'
            name: x64-default
          - runner: ubuntu-24.04
            flags: '-XX:-TieredCompilation -XX:-UseBASE64Intrinsics'
            name: x64-reference
          - runner: ubuntu-24.04
            flags: '-XX:-TieredCompilation -XX:UseAVX=2'
            name: x64-avx2
          - runner: [self-hosted, linux, x64, avx512-vbmi]
            flags: '-XX:-TieredCompilation -XX:UseAVX=3'
            name: x64-vbmi
          - runner: ubuntu-24.04-arm
            flags: '-XX:-TieredCompilation'
            name: arm64

    runs-on: ${{ matrix.runner }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with: { distribution: temurin, java-version: '17' }

      - name: Detect CPU features
        id: cpu
        run: |
          if [ "$(uname -m)" = "aarch64" ]; then echo "vbmi=false" >> "$GITHUB_OUTPUT"; exit 0; fi
          n=$(grep -m1 '^flags' /proc/cpuinfo | tr ' ' '\n' \
              | grep -cE '^(avx512f|avx512bw|avx512vbmi|bmi2)$')
          echo "vbmi=$([ "$n" -eq 4 ] && echo true || echo false)" >> "$GITHUB_OUTPUT"

      - name: Run corpus
        if: matrix.name != 'x64-vbmi' || steps.cpu.outputs.vbmi == 'true'
        run: mvn -q test -Djvm.flags="${{ matrix.flags }}"

      - name: Skip note
        if: matrix.name == 'x64-vbmi' && steps.cpu.outputs.vbmi != 'true'
        run: echo "::warning::AVX-512 VBMI runner lacks the required CPU flags; intrinsic path not exercised"
```

Two design points. The VBMI job **skips loudly** rather than silently falling back — a warning that the path was not exercised is the difference between a green build and a build that tested nothing. And the reference job is not optional: without a `-XX:-UseBASE64Intrinsics` run, the differential assertion has nothing to compare against.

## Explanation

### The warm-up problem

Tier 4 is reached after roughly 10,000 invocations plus profile maturity, so a unit test that calls a decoder three times runs the Java path with bounds checks and proves nothing about the stub. The corpus therefore has to live in a long-lived JVM: one process that warms once and then runs thousands of cases, not a fresh JVM per parameterised test.

Two flags make this cheap. `-XX:-TieredCompilation` skips C1 entirely, so the first compilation of a hot method is C2. `-XX:CompileCommand=compileonly,<method>` keeps the compilation log focused on the method under test, which matters when the assertion is "this specific method reached tier 4".

### Verifying selection without a disassembler

`-XX:+PrintAssembly` is the definitive check that the stub was called, but it needs an `hsdis` plugin built for the exact platform — rarely available in CI, and its output format changes between JDK releases. Two cheaper signals are usually enough:

- `-XX:+PrintCompilation` shows the method with a tier-4 marker, proving C2 compiled it.
- `-XX:CompileCommand=print,<method>` produces the assembly only for that method, if `hsdis` happens to be installed; treat this as a bonus, not a gate.

Neither proves the intrinsic was *used* — C2 can compile a method and still call the Java body if the intrinsic is unavailable. That gap is why the differential run is not optional: if the stub is selected and wrong, the diff fails; if the stub is not selected, the diff passes but the compilation assertion and the flag assertion together tell you the run was a reference run in disguise.

Add a startup assertion on flags so a workaround left in `JAVA_TOOL_OPTIONS` cannot silently turn the suite into reference-only:

```bash
java -XX:+PrintFlagsFinal -version 2>/dev/null \
  | grep -E 'UseBASE64Intrinsics|UseAVX' 
# fail the job if UseBASE64Intrinsics is false in a job that claims to test the intrinsic
```

### What belongs in the corpus

The differential corpus is where most harnesses are weakest. For Base64 specifically it needs:

- every tail length 0–63, with and without `=`, `==`, and padding in the wrong position;
- inputs that are valid but non-canonical (non-zero trailing bits);
- lengths that straddle the 64-byte block boundary (63, 64, 65, 127, 128, 129);
- large inputs that exercise the main loop rather than the tail;
- URL-safe decoder variants, and the MIME decoder as a control that should *not* take the intrinsic;
- seeded random inputs, so a regression is reproducible from a seed printed in the failure.

Pair the corpus with the destination-buffer invariant: fill the output array with a sentinel and assert nothing past the logical output changed. That single assertion catches the entire Java4Shell class without knowing which bytes the stub writes.

### Hardware gating, done honestly

Hosted runners are generally Cascade Lake or EPYC — no AVX-512 VBMI — so the vulnerable path cannot be exercised there. Options, in order of preference:

1. **Self-hosted bare metal** with a known CPU label (`avx512-vbmi`), scheduled nightly and on changes to the JVM/native layer.
2. **Cloud instance types** that expose VBMI, pinned by instance type rather than by "latest".
3. **Emulation** (QEMU with AVX-512) only as a smoke test — performance is irrelevant but CPU feature reporting and instruction support are frequently incomplete.

Never let a missing feature produce a green run. Emit an explicit skip or warning, and fail the nightly job if no runner in the fleet has reported the feature for a week — otherwise the job quietly becomes decorative.

### Cost control

The full matrix is expensive, so split it by trigger:

- **Every PR**: default and reference on the developer's architecture, plus the invariant corpus. Fast, catches logic regressions.
- **Nightly**: the ISA matrix, ARM64, and the oldest supported JDK.
- **On changes** to the intrinsic, native code or JDK version: the full matrix, blocking merge.

Cache the Maven/Gradle dependencies, reuse one forked JVM per corpus, and keep the warm-up loop out of the per-case timeout budget.

## Related Tips

- **Interview framing**: "How do you test a JIT intrinsic?" — three assertions (selected, differential, invariant), a warmed long-lived JVM, a separate process for the reference path, and a matrix that includes the ISA where the stub actually exists.
- **Green means nothing without the skip warning**: a job that silently falls back to the Java path is worse than no job, because it looks like coverage.
- **`-XX:-TieredCompilation` is the cheapest warm-up fix**: it removes C1 and lets a short test reach C2, provided the invocation threshold is still crossed.
- **The invariant test outlives the CVE**: asserting "no writes past the logical output" catches future tail-handler mistakes regardless of which instruction or ISA introduced them — see `jvm-base64-tail-handler-fix-and-per-isa-problem.md`.
- **Cross-reference**: `jvm-jit-tiered-compilation-and-intrinsics.md` for the tier and intrinsic machinery, `jvm-c2-intrinsics-and-java4shell.md` for why this specific path went untested.

---
*File: `jvm-intrinsic-ci-harness.md`*
