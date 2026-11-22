# JVM Internals: Reading Index

## Overview
Thirteen pages, 2,681 lines, one thread: **how HotSpot turns Java into native code, where that trust boundary fails, and what to do about it.** The set starts from tiered compilation and intrinsics, follows the Java4Shell bounds-check failure (CVE-2026-114938) down to the assembly, then generalises into the bug class, the collector mechanics and heap layout exploitation depends on, and the operational response.

Read them in order the first time. After that, the tables below work as a lookup: each page is self-contained and cross-linked, so nothing depends on reading a prerequisite first.

## At a Glance

| # | Page | Lines | Answers |
|---|---|---|---|
| 1 | [Tiered Compilation and Intrinsics](jvm-jit-tiered-compilation-and-intrinsics.md) | 158 | How Java reaches C2, and how `@IntrinsicCandidate` methods become `StubRoutines` calls |
| 2 | [C2 Intrinsics and the Java4Shell Bounds-Check Failure](jvm-c2-intrinsics-and-java4shell.md) | 182 | Why a heap OOB write happened in a memory-safe language |
| 3 | [Fixing the Base64 Tail Handler Across Every ISA](jvm-base64-tail-handler-fix-and-per-isa-problem.md) | 180 | What a correct patch looks like, and why a clamp is not it |
| 4 | [The SIMD Tail-Length Bug Class](jvm-simd-tail-length-bug-class.md) | 193 | Why UTF-8, Base64, CRC32 and `arraycopy` share the same failure, and why AES does not |
| 5 | [G1 Heap Layout, TLABs and Heap Grooming](jvm-g1-heap-layout-tlabs-and-grooming.md) | 308 | Where objects land, how remembered sets make mixed collections affordable, and why placement is predictable |
| 6 | [Garbage Collection from Java 8 to Java 25](jvm-gc-evolution-java-8-to-25.md) | 171 | Which collector is the default, what changed in each release, and what breaks on upgrade |
| 7 | [Choosing and Tuning a Collector for Spring Boot in Containers](jvm-gc-tuning-spring-boot-containers.md) | 199 | How to size heap and non-heap under a cgroup limit, pick a collector, and read the log |
| 8 | [Java Memory Management from Java 8 to Java 25](jvm-memory-management-java-8-to-25.md) | 243 | Where the bytes live: heap sizing, object headers, metaspace, stacks, off-heap, and how to account for them |
| 9 | [Advanced Runtime Features from Java 8 to Java 25](jvm-advanced-features-java-8-to-25.md) | 274 | `invokedynamic` and hidden classes, `VarHandle`, JFR, CDS/AOT caches, JVMCI, Loom, FFM, Class-File API |
| 10 | [The Java4Shell Exploitation Chain](jvm-java4shell-exploitation-chain.md) | 186 | How a 62-byte spill becomes a heap leak and then RCE |
| 11 | [Incident-Response Playbook for a Spring Boot Fleet](jvm-java4shell-incident-response-playbook.md) | 197 | Detect, scope, contain, eradicate, recover, verify |
| 12 | [Security Hardening Q&A: Log4Shell, Spring4Shell, Java4Shell](jvm-security-hardening-qa-log4shell-spring4shell-java4shell.md) | 144 | How the three compare, and how to prioritise them |
| 13 | [Building a CI Harness That Exercises JIT Intrinsics](jvm-intrinsic-ci-harness.md) | 246 | Why CI misses intrinsics, and how to build a matrix that does not |

## Reading Order

### Part 1 – Mechanics (read these first)

**1. Tiered Compilation and Intrinsics** — the interpreter → C1 → C2 ladder, the counters that trigger compilation, deoptimisation and OSR, the `vmIntrinsics` table lookup that actually decides an intrinsic (not the annotation), and the `Parse::do_call()` path that emits either IR or a stub call. The key idea: an intrinsic is a *contract*, and the stub owns memory safety from that point.

**2. C2 Intrinsics and the Java4Shell Bounds-Check Failure** — the concrete violation. `output_len = (1/4)*3 = 0`, a padding decrement makes it `-1`, `BZHI` reads the low byte and leaves an all-ones mask, and `evmovdqub` writes 64 bytes at offset 48 of a 50-byte array. Includes the safe bounded trigger, the CPU-feature check, affected builds and the two interim flags.

The pair is deliberately ordered: page 2 is incomprehensible without the tier/intrinsic model from page 1.

### Part 2 – The defect in depth

**3. Fixing the Base64 Tail Handler Across Every ISA** — three separable layers: sanitise the mask count (contract-preserving), validate the tail (root cause, but an interface change), bound the store by destination capacity (defence in depth). Explains why `MAX2(output_len, 0)` reviews well, passes the PoC, and still is not the fix — and why five per-ISA implementations mean a point fix leaves the class alive.

**4. The SIMD Tail-Length Bug Class** — zooms out. Three tail strategies (quantise the domain, block kernel plus bounded remainder, masked tail), four invariants, and the failure shapes: signed underflow, data-derived continuation counts in UTF-8, mask/width confusion, silent over-reads. AES is the counter-example that designs the tail out of existence.

### Part 3 – Memory and allocation

**5. G1 Heap Layout, TLABs and Heap Grooming** — regions (1–32 MB, ~2048 of them), humongous objects above half a region, the TLAB bump-pointer fast path, PLABs during evacuation, and what moves versus what stays. Then the internals behind G1's old-generation work: write barriers and 512-byte cards, points-into remembered sets in their sparse/fine/coarse forms, the five-phase marking cycle, how a mixed collection is assembled garbage-first, and the failure modes from `to-space exhausted` to coarse remembered sets. The point for the rest of the set: adjacency is engineerable, which is why a constrained write is exploitable at all.

**6. Garbage Collection from Java 8 to Java 25** — the release-by-release timeline from Parallel-by-default to G1-by-default, CMS deprecated in 9 and removed in 14, ZGC from experimental (11) to production (15) to generational-only (24), Shenandoah and Epsilon, and the object-header work in 24–25. Plus the upgrade traps: `-Xlog` syntax, dead CMS flags, Parallel-era tuning knobs, and `-XX:+ZGenerational` on 24+.

**7. Choosing and Tuning a Collector for Spring Boot in Containers** — what the JVM reads from cgroups, why the 25% `MaxRAMPercentage` default wastes a pod, a worked 2 GiB memory budget that shows heap plus metaspace plus stacks plus direct buffers exceeding the limit, and a deployment with explicit caps for each. Then collector selection by workload, G1 tuning in dependency order, the four log numbers that drive decisions (pause p99, allocation rate, promotion rate, full-GC count), and the difference between exit code 137 and `OutOfMemoryError`.

**8. Java Memory Management from Java 8 to Java 25** — the accounting page. Where memory goes beyond the heap (metaspace, compressed class space, code cache, thread stacks, direct buffers, GC structures), the three heap-sizing eras from host RAM to cgroup percentages, object layout from a 12-byte header to the 8-byte compact one, elastic metaspace and the classloader-leak signature, virtual thread stacks as heap objects, and the three generations of off-heap allocation that end at the FFM API. Then NMT as the measurement tool, the flag translation from 8 to 25, and why `-Xmx` is the wrong number to watch.

### Part 4 – The runtime platform

**9. Advanced Runtime Features from Java 8 to Java 25** — the capabilities that turned the JVM from something you tune into something you program against. `invokedynamic`'s bootstrap mechanism behind lambdas and string concatenation, method handles and `VarHandle` as the supported replacements for reflection and `Unsafe`, hidden classes and why framework-generated classes unload, JFR from commercial tool to JDK API, CDS through AppCDS and dynamic archives to the 24–25 AOT cache with method profiles, JVMCI and Graal, virtual threads as a runtime feature, FFM and native-access gating, the Class-File API, and the integrity timeline that removed the Security Manager, `Unsafe` and 32-bit x86.

### Part 5 – Operations

**10. The Java4Shell Exploitation Chain** — the ladder: fixed spill → writer array length corruption → reader array disclosure → klass-pointer type confusion → native function pointer (`MethodHandle`/`LambdaForm`, JIT spray, data-only). Includes why there is no universal payload and why the caught exception contains nothing.

**11. Incident-Response Playbook** — phases, ranked signals (`hs_err` with a Base64 stub frame is the strong one), fleet exposure check by `jcmd VM.version`, a fail-fast Spring Boot startup guard, evidence capture ordering, and the containment ladder where every option except "remove the surface" requires a restart.

**12. Security Hardening Q&A** — the three CVEs side by side, why the JVM-layer bug is different in kind (fleet-wide, invisible to SCA, hardware-gated), per-bug emergency mitigations, why WAF rules cannot help here, and a patch-priority model based on exposure × reachability × blast radius.

**13. CI Harness** — closes the loop by fixing the reason the bug shipped unexercised: three assertions (selected, differential, invariant), `-XX:-TieredCompilation` for cheap warm-up, WhiteBox for forced compilation, a five-way GitHub Actions matrix, loud skips when AVX-512 VBMI hardware is absent, and the guarded-page trick for making over-reads fail deterministically.

## Reading Paths

| If you have… | Read | Why |
|---|---|---|
| 20 minutes before an interview | 1 → 2 → 4 | The mechanism, the failure, and the generalisation — the three questions an interviewer actually asks |
| A security review to run | 2 → 10 → 11 → 12 | Identify, exploit model, respond, prioritise |
| To review a patch | 2 → 3 → 4 → 13 | Failure, correct fix, sibling kernels, regression coverage |
| To tune or debug heap behaviour | 6 → 5 → 7 → 8 → 1 | Collector history, layout and allocation, container sizing and log reading, memory accounting, then the JIT fast path |
| To modernise a Java 8 service | 9 → 8 → 6 | Runtime features, then memory accounting, then collector defaults |
| The whole set | 1 → 13 in order | Each page assumes only the ones before it |

## Concept Lookup

| Concept | Page |
|---|---|
| Tier 0–4, invocation/back-edge counters, OSR, deopt, code cache | 1 |
| `@IntrinsicCandidate`, `vmIntrinsics`, `vmSymbols`, `Parse::do_call()` | 1 |
| `StubRoutines::base64_decode`, `BZHI`, `evmovdqub`, AVX-512 VBMI, masked stores | 1, 2 |
| Padding invariants, sentinel returns, unsigned mask derivation | 3 |
| Block-quantised vs masked-tail kernels, guarded-page tests | 4 |
| Regions, humongous objects, TLAB/PLAB, compressed oops, evacuation | 5 |
| Card table, write barriers, remembered sets, IHOP, mixed collections, evacuation failure | 5 |
| GC defaults per release, CMS removal, ZGC/Shenandoah milestones, `-Xlog` migration | 6 |
| `MaxRAMPercentage`, metaspace/direct-memory caps, exit code 137, pause p99 from logs | 7 |
| Object headers, compressed oops, elastic metaspace, virtual-thread stacks, FFM arenas, NMT | 8 |
| `invokedynamic`, `LambdaMetafactory`, hidden classes, JFR, AOT cache, FFM arenas, Class-File API | 9 |
| Writer/reader arrays, klass-pointer confusion, JIT spray, heap disclosure | 10 |
| `hs_err_pid*.log`, `jcmd VM.flags -all`, `GC.heap_dump`, containment flags | 11 |
| CVE-2021-44228, CVE-2022-22965, CVE-2026-114938, fix versions, CVSS | 12 |
| `-XX:+PrintCompilation`, `compileonly`, WhiteBox, differential runs | 1, 13 |

## Related Tips

- **The anchor fact of the whole set**: Java's memory safety is a property of code the JIT can see. An intrinsic hands that responsibility to a stub, and C2 must trust it. Every page is a consequence of that one sentence.
- **Two numbers worth remembering**: 62 bytes at offsets 50–111 (the spill), and `-1` passed to `BZHI` (the cause).
- **Cross-set convention**: each page ends with a `Related Tips` section that names the interview framing for its topic — useful as a revision checklist rather than prose to read twice.
- **Not indexed here**: the language-feature pages in this directory (`java-8-*` through `java-17-*`) are independent of this set and can be read in any order.

---
*File: `jvm-internals-index.md`*
