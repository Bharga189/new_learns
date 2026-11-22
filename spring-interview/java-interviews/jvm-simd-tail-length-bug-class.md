# JVM Internals: The SIMD Tail-Length Bug Class

## Overview
Java4Shell's immediate cause is a Base64-specific arithmetic slip: `(1 / 4) * 3` is zero, a padding decrement makes it `-1`, and `BZHI` turns that into an all-ones mask. The *bug class* is broader and older than the CVE: any vectorised kernel that processes a buffer in fixed-width blocks must handle the final **ragged tail**, and the tail is where length arithmetic stops being about whole vectors. Three things go wrong repeatedly:

1. a **signed remainder** goes negative and only later becomes a store width;
2. a **count derived from the data** (padding, continuation bytes, block remainder) exceeds what is actually left;
3. a **mask width** is confused with a **vector width**, so "write nothing" becomes "write everything".

UTF-8 validation, Base64, `arraycopy`, CRC32 and string comparison all have this shape. AES is the instructive counter-example: it does not have a ragged tail at all, because it refuses inputs that are not block-aligned. Comparing the two designs shows why the fix for this class is structural rather than a single bounds check.

## Key Concepts

### Three ways to handle a ragged tail

| Strategy | How it works | Example kernels | Failure surface |
|---|---|---|---|
| **Quantise the domain** | Reject lengths that are not a multiple of the block size at entry | AES (`aescrypt`), GHASH | None at the tail — the tail cannot exist |
| **Block kernel + bounded remainder** | Wide kernel handles whole blocks; caller XORs/copies the remainder with explicit checks | ChaCha20, Poly1305, CTR/GCM modes | Caller-side off-by-one, not the kernel |
| **Masked tail inside the kernel** | Kernel derives a mask from `remaining` and does one final wide masked access | Base64, UTF-8, `arraycopy`, CRC32, compare/search | Negative or oversized counts feeding the mask — **this bug class** |

The third strategy is the fastest and the only one that puts length arithmetic on the critical path of a wide store. That is the trade every compiler and JVM makes, and it is why the same failure keeps recurring.

### The invariant

For a tail of `n` remaining bytes with vector width `W` (`0 ≤ n < W`):

- the mask must be derived from an **unsigned, clamped** value (`0 ≤ mask_bits ≤ W`);
- the number of **elements produced** must be derived from `n` and the encoding, never from a subtraction that can go below zero;
- the store must be bounded by both the mask and the destination's remaining capacity;
- on malformed input, the kernel must write **nothing** and report the error through its existing contract.

Every bug in this class is one of those four clauses missing.

### The shapes

| Shape | Mechanism | Typical kernel |
|---|---|---|
| Signed underflow | `len - padding` or `len - 1` goes negative, later read as a huge unsigned value | Base64 padding |
| Data-derived count | Encoding says "expect 3 more bytes" at the last byte of the buffer | UTF-8 truncated sequence |
| Mask/width confusion | 32-bit mask combined with a 64-byte store, or a count truncated to 8 bits | `BZHI` with a negative count |
| Silent over-read | Masked load reads past the logical end but within the mapping, so nothing crashes | CRC32, compare, search |
| Unbounded remainder copy | `memcpy(dst, src, remaining)` where `remaining` wrapped | Any scalar fallback |

## Code Example – The masked tail, broken and fixed

The general form, in illustrative C. This is the shape Base64's tail handler implements.

```c
// n = bytes remaining (< 32), out_n = elements this tail should produce
static void tail_broken(const uint8_t *src, size_t n, uint8_t *dst, int out_n) {
    uint32_t mask = mask_below(n);                 // 32 lanes
    int produced   = (int) n / 4 * 3 - padding_of(src, n);   // may go negative

    // BUG: produced is int; mask_below copies it to uint8_t internally
    uint32_t out_mask = mask_below(produced);      // -1 -> 255 -> all lanes set

    wide_store(dst, out_mask, transform(src, mask));   // writes 32 bytes
}

static void tail_fixed(const uint8_t *src, size_t n, uint8_t *dst,
                       size_t dst_remaining, int padding) {
    if (n == 0) return;
    if (n % 4 != 0 || padding > 2) return;         // malformed: no store at all

    size_t produced = n / 4 * 3 - (size_t) padding; // unsigned, cannot wrap
    if (produced == 0) return;
    if (produced > dst_remaining) return;           // capacity bound

    uint32_t out_mask = mask_below_u32((uint32_t) produced);
    wide_store(dst, out_mask, transform(src, mask_below(n)));
}
```

Two details are worth naming in review. The `padding_of` helper reads the last one or two bytes — so `n` must be at least 1, and a caller that passes `n == 0` with `padding` uninitialised creates a *different* bug in the same family. And `mask_below` must not accept a signed value at all; if the signature takes `uint32_t`, the compiler and the reviewer both see the conversion point.

## Code Example – UTF-8: the count comes from the data

UTF-8 is the clearest case of a **data-derived** remaining count. A lead byte declares how many continuation bytes follow; at the end of a buffer, the declaration can point past the end.

```c
// Illustrative validator: 4-byte sequences are checked as a unit
static bool utf8_broken(const uint8_t *s, size_t len) {
    size_t i = 0;
    while (i < len) {
        uint8_t b = s[i];
        if (b < 0x80) { i += 1; continue; }

        int need = (b >= 0xF0) ? 3 : (b >= 0xE0) ? 2 : (b >= 0xC0) ? 1 : -1;
        if (need < 0) return false;

        // BUG: no check that i + need < len
        if (!is_cont(s[i + 1])) return false;
        if (need >= 2 && !is_cont(s[i + 2])) return false;
        if (need == 3 && !is_cont(s[i + 3])) return false;

        i += (size_t) need + 1;
    }
    return true;
}
```

The over-read here does not usually crash: `s[i + 3]` is one to three bytes past the array, still inside the heap or page. The validator either accepts a truncated sequence (a correctness bug with real security consequences — it can let invalid UTF-8 reach a parser or a filesystem API that later disagrees) or rejects it by accident, depending on whatever byte happens to follow. The fix is a length check **before** the read, and a scalar path for the final `need` bytes:

```c
if (len - i <= (size_t) need) {         // unsigned subtraction, len >= i
    return validate_scalar(s + i, len - i);   // bounded, no wide access
}
```

Note the subtraction order. `i + need < len` can overflow for huge `need`; `len - i <= need` cannot, because `len >= i` is a loop invariant. That inversion is the same defensive move as clamping in the Base64 fix.

## Code Example – AES: the domain makes the tail impossible

AES is the contrast case. The block size is 16 bytes, and the JCE layer refuses anything else before an intrinsic is considered:

```java
Cipher aes = Cipher.getInstance("AES/ECB/NoPadding");        // no padding: caller owns alignment
aes.init(Cipher.ENCRYPT_MODE, key);

byte[] out = aes.doFinal("seventeen bytes!!".getBytes(StandardCharsets.UTF_8));
// javax.crypto.IllegalBlockSizeException: Input length not multiple of 16 bytes
// With PKCS5Padding the mode pads the 17th byte itself, so doFinal succeeds --
// the partial block is still never handed to the AES block intrinsic.
```

Underneath, `AESCrypt` calls the AES intrinsic only with a full 16-byte block, and the intrinsic itself has no masked tail to get wrong. Stream-like modes handle the remainder outside the block kernel:

- **CTR / GCM** generate keystream in 16-byte blocks and XOR only `len` bytes in Java, so the intrinsic always sees a full block.
- **ChaCha20** runs its block function on 64-byte blocks and lets the Java layer XOR the trailing bytes.
- **GHASH** processes 16-byte multiples; partial blocks are zero-padded by the caller.

The cost of this design is a per-call boundary: every ragged byte is handled by code with ordinary bounds checks, which is slower but obviously correct. The benefit is that the entire tail-length bug class is structurally absent from the kernel.

## Explanation

### Why the same bug appears in unrelated encodings

Vectorisation forces a decision at the block boundary, and every encoding answers "how many output elements does the remainder produce?" with arithmetic that is easy to get wrong:

| Kernel | Remainder → output arithmetic | Hazard |
|---|---|---|
| Base64 | `(n / 4) * 3 - padding` | Padding makes a zero value negative |
| UTF-8 → UTF-16 | lead byte declares 1–3 continuations | Declared count exceeds `len - i` |
| Hex decode | `n / 2` | Odd length leaves a dangling nibble |
| `arraycopy` | `n` bytes directly | Alignment peeling off-by-one |
| CRC32 | `n` bytes directly | Masked load past the end of the array |
| String compare/search | `n` elements, mask from `min(n, W)` | Over-read changes the result if not masked |

The Base64 case is the most dangerous of these because the arithmetic result is used as a **store width**. In UTF-8 validation and CRC32 it is usually used as a **load width**, which turns an over-write into an over-read — silent, but a disclosure risk if the extra bytes influence an observable result (a comparison, a hash, an error message, a length).

### Masked accesses suppress faults, which hides the bug

On AVX-512, masked loads and stores do not fault on masked-off elements, so a masked access whose mask is computed correctly is safe even at the very end of an array. Combine that with a *wrong* mask of all-ones and the access becomes a full-width faulting access — which is why Java4Shell crashed in some configurations and corrupted silently in others. On AVX2 there is no general masked load: kernels peel, align, or use `vpmaskmovd`, and the equivalent mistakes show up as over-reads inside the same page rather than as faults.

That asymmetry matters for testing. A green test run on AVX2 says nothing about the AVX-512 masked path, because the two paths do not share the tail code.

### Where rejection happens is part of the contract

The recurring second-order bug is *ordering*: the kernel writes, then discovers the input was malformed. In Base64 the Java layer throws after the stub returned; in a UTF-8 decoder, a `CharsetDecoder` with `CodingErrorAction.REPORT` returns `CoderResult.malformedForLength(...)` at the offending byte, leaving previously decoded characters in the output buffer. Both are defensible designs **only if** the caller knows the buffer may contain partial output and the malformed bytes were never consumed.

SIMD rewrites of these decoders break that quietly. A wide validator that reads past the end to decide "malformed" has already touched memory it does not own, and a wide decoder that writes a full vector before checking the tail has already scribbled on the caller's buffer. The fix pattern is the same in every case: **decide validity first, then write** — the layer-2 fix from `jvm-base64-tail-handler-fix-and-per-isa-problem.md`.

### What a kernel author should take away

1. **Quantise if you can.** If the algorithm has a natural block size and the caller can be forced to respect it, do that; AES proves the tail can be designed out.
2. **If you cannot quantise, make the count unsigned at the boundary.** A negative value must not be representable in the variable that becomes a mask.
3. **Never derive a store width from data.** Derive it from `min(output_bound, dst_capacity)`, and derive the *mask* from a separate, validated count.
4. **Bound every wide access.** `min(n, W)` for loads, `min(produced, dst_remaining)` for stores, both computed with unsigned arithmetic.
5. **Write only after validation.** For malformed input, the kernel's memory side effects must be zero, regardless of which layer reports the error.
6. **Share the tail code.** Five implementations of one contract means five chances to get the same arithmetic wrong; one helper with the invariants asserted is cheaper than five reviews.

### Testing the class, not the instance

The tests that matter are the ones from `jvm-intrinsic-ci-harness.md`, generalised:

- **Boundary corpus**: for every block size `W`, inputs of length `0..W+2`, `kW-1`, `kW`, `kW+1`, with every possible partial-encoding shape (padding, truncated sequence, dangling nibble).
- **Sentinel destination**: fill the output with a marker, assert nothing past the logical output changed — catches over-writes without knowing the expected bytes.
- **Guarded source**: place the input at the end of an `mmap`'d page followed by `PROT_NONE` memory, so any over-read faults deterministically instead of silently succeeding. This is the standard technique for turning a silent over-read into a test failure.
- **Differential oracle**: the scalar/Java implementation, in a separate process with the intrinsic disabled.

The guarded-page trick is the one most teams skip, and it is the only way to make an over-read test reproducible: without it, the test passes on the developer's machine and fails in production when the array happens to end at a page boundary.

## Related Tips

- **Interview framing**: "Why do SIMD parsers break at the end of the buffer?" — because the tail is the only place where a fixed vector width meets a variable logical length, and the conversion is arithmetic that reviewers read as bookkeeping.
- **AES is the model, Base64 is the warning**: block-quantised kernels have no tail to get wrong; masked-tail kernels put a length calculation on the path of a wide store.
- **Over-reads are bugs even when they do not crash**: they can change a comparison result, leak adjacent heap into a hash or error message, and pass every test that does not guard the page boundary.
- **Unsigned at the boundary**: converting a signed remainder to a mask is where the class becomes memory-unsafe. Make the conversion impossible to write by accident.
- **Cross-reference**: `jvm-base64-tail-handler-fix-and-per-isa-problem.md` for the three-layer fix, `jvm-c2-intrinsics-and-java4shell.md` for the concrete failure, and `jvm-intrinsic-ci-harness.md` for the corpus and matrix.

---
*File: `jvm-simd-tail-length-bug-class.md`*
