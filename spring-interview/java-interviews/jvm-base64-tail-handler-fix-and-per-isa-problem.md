# JVM Internals: Fixing the Base64 Tail Handler Across Every ISA

## Overview
The Java4Shell bug (`jvm-c2-intrinsics-and-java4shell.md`) is easy to describe and hard to patch correctly. The tail handler computes an output length of `0`, subtracts one per padding byte, and hands `-1` to `BZHI`, which leaves all 64 mask bits set — so a masked store becomes a full 64-byte overwrite. The obvious patch is a clamp. The clamp stops the published payload, and it is still not the fix.

Two problems sit underneath. First, the stub's *contract* is observable equivalence with the Java decoder, and a fix that changes what the stub returns (rather than only how wide it stores) changes which exception the caller throws and when. Second, the same tail logic is written separately for scalar, AVX2, AVX-512 VBMI and AArch64 AdvSIMD, so a fix in one path leaves the others carrying the same shape.

This page covers the three layers of a correct fix, the invariants that make the tail handler safe, and the differential test matrix that has to run on hardware CI usually lacks.

## Key Concepts

| Concept | Meaning |
|---|---|
| Precondition | What the caller guarantees: a tail whose padding is legal. The bug is a violated precondition reaching a trust decision. |
| Sanitisation | Making a bad value harmless at the point of use (clamping the mask count). Stops the store, hides the violated precondition. |
| Sentinel | The stub's "malformed input" return value (`-1` by convention); the Java layer translates it into `IllegalArgumentException`. |
| Mask derivation | `BZHI` truncates its count to the low byte; any count ≥ 64 reads as "all bits set". Count must be unsigned and validated. |
| Capacity bound | Defence in depth: `MIN(output_len, dst_remaining)` so no future arithmetic mistake writes past the caller's buffer. |
| Differential testing | Comparing intrinsic output with the Java reference implementation on the same inputs, in separate JVMs. |
| ISA variance | Scalar, AVX2, AVX-512 VBMI, AArch64 AdvSIMD — same contract, different code, different latent failures. |

### Tail invariants

For a tail of `n` input bytes (`0 < n < 64`), a correct handler satisfies all of:

1. `n % 4 == 0` for any input that reaches a store — padding is only legal when the total length is a multiple of four.
2. Padding appears only at the end, and at most twice.
3. `output_len = (n / 4) * 3 - padding`, with `0 < output_len ≤ 45`.
4. The store width is `min(output_len, 48)`; the vector width bound is never exceeded.
5. For malformed input, the handler writes **nothing** and returns the sentinel.

Invariant 5 is the one the bug broke: the handler wrote before deciding the input was bad.

## Code Example – The three layers

```cpp
// Layer 1 (required): make the count safe at the point of use.
// Preserves the caller's contract: same return value, same later exception.
int decoded = compute_tail_output_len(input_length, padding);   // may be <= 0
uint32_t n  = decoded > 0 ? (uint32_t) decoded : 0u;
uint64_t output_mask = (n >= 64) ? ~0ULL : ((1ULL << n) - 1);

// Layer 2 (root cause): refuse malformed tails before any store.
// NOTE: returning the sentinel here changes which layer throws, so the
// caller must already translate sentinel -> the same IllegalArgumentException.
if (input_length % 4 != 0 || padding > 2 || n == 0) {
    return DECODE_ERROR;
}

// Layer 3 (defence in depth): never exceed the destination the caller sized.
size_t store_width = MIN2((size_t) n, dst_remaining);

evmovdqub(Address(dst, dp), bzhi_mask(store_width), tmp, true, Assembler::AVX_512bit);
```

Layer 1 alone is the minimal patch that keeps observable behaviour identical: the store becomes a no-op, the sentinel and the Java-side exception are unchanged. Layer 2 is the actual fix, but it is an **interface change** — it moves rejection into the stub — so it must be reviewed together with every caller. Layer 3 is what prevents the next variant of this bug from being a heap corruption instead of a mis-decode.

The trap is stopping at layer 1. `MAX2(output_len, 0)` looks like a bounds check, reviews cleanly, and passes any test built from the published PoC, while leaving the store width derived from unvalidated input.

## Code Example – Sentinel and differential tests

A test that only asserts "no crash" would have passed on the vulnerable build. These two tests would not.

```java
/** A malformed tail must not touch bytes past the maximum legal output. */
@ParameterizedTest
@MethodSource("malformedTails")
void malformedTailsWriteNothing(String input) {
    byte[] dst = new byte[256];
    Arrays.fill(dst, (byte) 0x5a);           // sentinel

    try {
        Base64.getDecoder().decode(input.getBytes(StandardCharsets.US_ASCII), dst);
        fail("expected rejection: " + input);
    } catch (IllegalArgumentException expected) {
        // legal: the input is rejected
    }

    int legalMax = (input.length() / 4) * 3; // most any legal decode could produce
    for (int i = legalMax; i < dst.length; i++) {
        assertEquals((byte) 0x5a, dst[i], "byte " + i + " written past logical output");
    }
}

static Stream<String> malformedTails() {
    return Stream.of("A=", "A==", "=", "==", "===", "AB=", "A".repeat(64) + "=",
                     "A".repeat(65), "A".repeat(66), "A".repeat(67), "A".repeat(128) + "=");
}
```

The second test is the one that catches divergence between implementations, because it compares against the Java decoder running **without** the intrinsic in a separate JVM:

```bash
# Same corpus, two JVMs, compare canonical output
java -cp target/test-classes TestCorpus > /tmp/intrinsic.out
java -XX:-UseBASE64Intrinsics -cp target/test-classes TestCorpus > /tmp/reference.out
diff -u /tmp/reference.out /tmp/intrinsic.out
```

In-process comparison is not possible: the intrinsic decision is made once, at compile time, and cannot be toggled per call. Any test that claims to compare both paths in one process is comparing the same path twice.

## Code Example – Running the matrix per ISA

```bash
# 1. Does this host even have the vulnerable configuration?
grep -m1 '^flags' /proc/cpuinfo | tr ' ' '\n' \
  | grep -cE '^(avx512f|avx512bw|avx512vbmi|bmi2)$'      # need 4

# 2. AVX2 path (AVX-512 disabled) on the same build
java -XX:UseAVX=2 -cp target/test-classes TestCorpus > /tmp/avx2.out

# 3. Java reference path
java -XX:-UseBASE64Intrinsics -cp target/test-classes TestCorpus > /tmp/java.out

# 4. ARM64 path — needs an ARM host or emulation; UseAVX is x86-only and must be absent
docker run --rm --platform linux/arm64 eclipse-temurin:17-jdk \
  java -cp /tests TestCorpus > /tmp/aarch64.out

diff -u /tmp/java.out /tmp/avx2.out
diff -u /tmp/java.out /tmp/aarch64.out
```

A run that never selects the VBMI path proves nothing about it. The matrix earns its keep only when the AVX-512 host genuinely reports all four flags and the log confirms the intrinsic was selected.

## Explanation

### What the contract actually promises

An intrinsic must be *observationally indistinguishable* from the Java body: same return value, same exception type, same exception timing, same bytes in the destination. That is stricter than "does not crash", and it is why the fix cannot be a local clamp plus a shrug.

Consider the three possible ways to handle a malformed tail:

| Behaviour | Store | Return | Caller sees |
|---|---|---|---|
| Current (buggy) | 64 bytes | sentinel | exception, after corruption |
| Clamp only | 0 bytes | sentinel | exception, no corruption — **contract preserved** |
| Reject early, new sentinel | 0 bytes | different code | different exception path unless caller is updated |

The middle row is why layer 1 is required and the third row is why layer 2 is an interface change. Fixing the store without deciding the return-value contract produces a build that behaves differently from the Java decoder for inputs the caller was already handling.

### Why the invariant has to be `n % 4 == 0`

Padding is only legal at the end of an input whose total length is a multiple of four. The stub receives the *whole* input and processes it in 64-byte blocks, so the tail length is `total % 64`; for any valid input that value is itself a multiple of four. Every invalid shape — one byte, `"A="`, `"A=="`, `"==="` — has `n % 4 != 0` or more than two padding bytes. Rejecting on those two conditions covers the family rather than the PoC.

The subtlety: the Java layer currently defers that rejection until after the decode, which is precisely how the store happens first. Moving the check into the stub is the correct place, but it changes the order in which the exception is produced, so the caller's sentinel handling must be audited at the same time.

### Why the count must be unsigned

`BZHI` reads its count from the low byte of the operand. `-1` truncates to `255`, and any value ≥ 64 clears no bits, so the mask is `~0ULL`. Two independent mistakes are needed for the overflow: the decrement producing a negative value, and the mask instruction silently treating it as "very large". A correct fix addresses both — clamp the count *and* construct the mask from an unsigned value, so a future arithmetic slip cannot resurrect the all-ones store.

### Why the per-ISA duplication is the long-term problem

| Path | Selection | Store width | Why it can diverge |
|---|---|---|---|
| Java reference | `-XX:-UseBASE64Intrinsics` | element-wise, bounds-checked | The oracle for tests; never the vulnerable path |
| Scalar C++ | no SIMD, or tiny inputs | byte loop | Different padding bookkeeping; may not store wide at all |
| AVX2 | `UseAVX=2` | 32-byte vectors | Different mask idiom and padding shifts |
| AVX-512 VBMI | `UseAVX=3` + VBMI | 64-byte masked store | The crashing instance; `BZHI` + `evmovdqub` |
| AArch64 AdvSIMD | ARM64 | table lookup + mask | Unaffected by this CVE, same contract, independently written |

Five implementations of one contract means the bug class can survive a point fix. The only durable approach is shared validation: compute and check the tail length once, in a helper every path calls, so the invariant is expressed exactly once.

### Why this shipped

Three process failures, each individually sufficient:

1. **The crashing configuration is rare.** AVX-512 VBMI hosts are a minority, and CI rarely has one, so the affected path is not exercised by default.
2. **"It only crashes" was accepted as triage.** An out-of-bounds write with a constrained landing position was treated as a reliability issue rather than a security one; the fix PR (`openjdk/jdk#32781`) was closed unmerged in September 2026 and the CVE was only patched after a demonstrated pre-auth RCE.
3. **The minimal patch reviews well.** A clamp diff is three lines and passes the published trigger. Nothing about it invites the question "does this preserve the sentinel contract on every ISA?"

## Related Tips

- **Interview framing**: "How would you fix it?" — separate *sanitising the count* (required, contract-preserving) from *validating the precondition* (root cause, interface change) and from *bounding the store to the caller's capacity* (defence in depth). Naming all three is the answer; naming only the clamp is the trap.
- **Test the invariant, not the PoC**: assert nothing is written past the maximum legal output for a malformed tail, across lengths 0–63 and every padding position. A crash-free run proves nothing.
- **Two JVMs, not two calls**: the intrinsic decision is fixed at compile time, so differential testing requires separate processes with `-XX:-UseBASE64Intrinsics`.
- **Unreachable assertions are cheap**: `assert(output_len <= 48)` in a debug build catches the next arithmetic change before it reaches a release.
- **Security triage rule**: an out-of-bounds write is never "just a crash", regardless of how constrained the attacker's control appears — see `jvm-java4shell-exploitation-chain.md` for how constrained writes become RCE.

---
*File: `jvm-base64-tail-handler-fix-and-per-isa-problem.md`*
