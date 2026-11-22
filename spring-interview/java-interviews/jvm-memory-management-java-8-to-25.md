# JVM Internals: Java Memory Management from Java 8 to Java 25

## Overview
Most "Java memory" material is really about garbage collection: which collector, which pause goal, which flag. This page is about the other half — **where the bytes actually live and how they are accounted for** — and how that changed between Java 8 and Java 25.

The arc is not one story but four. The **heap** stayed generational and mostly got re-described (regions in 9, container-aware sizing in 10, compact headers in 24–25). **Class metadata** left the heap entirely in 8 and then learned to shrink in 16. **Thread stacks**, historically the reason a service could not afford more threads, partly moved onto the heap in 21. And **off-heap memory**, once `Unsafe` and direct `ByteBuffer`s, got a designed API in 22 with deterministic release.

The practical consequence: on Java 25 a container's memory limit is consumed by at least six subsystems, and `-Xmx` describes exactly one of them. Sizing the heap without accounting for the rest is how a pod with "plenty of heap left" gets `OOMKilled`.

## Key Concepts

### Where a JVM's memory goes

| Region | Holds | Bounded by | Read it with |
|---|---|---|---|
| **Java heap** | Objects, arrays, TLABs, G1 regions | `-Xmx` or `-XX:MaxRAMPercentage` | `jcmd <pid> GC.heap_info` |
| **Metaspace** | Class metadata, method bytecode, constant pools, annotations | `-XX:MaxMetaspaceSize` (unlimited by default) | `jcmd <pid> VM.metaspace` (11+) |
| **Compressed class space** | `Klass*` structures addressed by 32-bit class pointers | `-XX:CompressedClassSpaceSize` (1 GB default, reserved) | NMT `Class` category |
| **Code cache** | JIT nmethods, runtime stubs, intrinsic stubs | `-XX:ReservedCodeCacheSize` (240 MB default) | `jcmd <pid> Compiler.codecache` |
| **Thread stacks** | One native stack per platform thread, plus guard pages | `-Xss` × live threads | NMT `Thread` category |
| **Direct buffers** | `ByteBuffer.allocateDirect`, Netty pools, NIO | `-XX:MaxDirectMemorySize` (defaults to max heap) | `BufferPoolMXBean`, NMT `Other` |
| **GC structures** | Card table, remembered sets, mark bitmaps, region metadata | Derived from heap size and shape | NMT `GC` category |
| **Symbol/string tables** | Interned strings, VM symbols | `-XX:StringTableSize`, class count | `jcmd <pid> VM.stringtable` |
| **Shared archives** | CDS/AOT class data, read-only, shared between JVMs | Archive size | NMT `Shared class space` |

Three of these are unbounded unless you bound them: metaspace, direct memory (bounded only by the heap default), and thread stacks (bounded only by thread count). That is the whole reason a JVM with a healthy heap can still be killed by the kernel.

### Heap sizing: three eras

| Era | Default max heap | What the JVM saw |
|---|---|---|
| 8 before 8u191 | 1/4 of **host** RAM | Nothing about cgroups; a 512 MB container got a heap sized for the node |
| 8u191+, 10+ | 1/4 of the **cgroup** limit | `-XX:+UseContainerSupport` on by default |
| 11, 17, 21, 25 | 1/4 of the cgroup limit, tunable as a percentage | `-XX:MaxRAMPercentage` (default **25**), `-XX:InitialRAMPercentage` (default 1.5625) |

Two details that bite in practice:

- **cgroup v2** support landed in 15 and was backported to 11.0.16 and 8u372. An older patch release on a cgroup v2 host silently falls back to host numbers — the JVM does not warn, it just sizes the heap for the node.
- A hard `-Xmx` still wins over percentages. Mixing `-Xmx` in a base image with `MaxRAMPercentage` in a manifest produces whichever value the last flag set, which is why "the percentage didn't work" is usually a duplicate flag.

### Object layout and per-object overhead

Every object begins with a header, then its fields, padded so the total is a multiple of 8 bytes:

| Layout | Mark word | Class pointer | Header | `class Pair { int a; int b; }` |
|---|---|---|---|---|
| 64-bit, compressed class pointers (heap < 32 GB) | 8 bytes | 4 bytes | **12 bytes** | 12 + 8 = 20 → **24 bytes** |
| 64-bit, uncompressed (heap ≥ 32 GB, or ZGC) | 8 bytes | 8 bytes | **16 bytes** | 16 + 8 = 24 → **24 bytes** |
| Compact headers (24 experimental, 25 product) | 8 bytes total, class pointer folded in | — | **8 bytes** | 8 + 8 = 16 → **16 bytes** |

An array adds a 4-byte length field after the header. `UseCompressedOops` turns itself on for heaps below roughly 32 GB because it halves every reference; ZGC does not use compressed oops at all, so heap-sizing arithmetic written for G1 does not transfer.

The saving from compact headers is often stated as "4 bytes per object", which overstates it: objects are 8-byte aligned, so a given object shrinks by 0 or by 8 bytes depending on whether the removed 4 bytes straddled an alignment boundary. JEP 534's measurements (SPECjbb2015: 22% less heap, 8% less CPU) come from object-dense workloads where the 8-byte cases dominate.

### Metaspace: PermGen removed, then made elastic

Java 8 deleted the permanent generation (JEP 122). Class metadata moved to **native memory**, outside the heap, managed in per-class-loader arenas that bump-allocate from chunks. The consequences are still the ones interviewers ask about:

- `-XX:PermSize` and `-XX:MaxPermSize` are ignored with a warning; there is nothing to size per generation any more.
- `-XX:MaxMetaspaceSize` is **unlimited by default**. A classloader leak therefore shows up as native memory growth and eventually a container kill, not as `OutOfMemoryError: Metaspace`. Setting the cap converts a silent kill into a heap-dump-producing OOME.
- Class unloading requires a collection that can unload classes — a full GC on G1, or the concurrent class-unloading cycle on ZGC/Shenandoah. "Metaspace keeps growing" is usually "classes are still reachable from a live classloader", not a collector bug.
- The compressed class space is a separate 1 GB **reservation** (`CompressedClassSpaceSize`) backing 32-bit class pointers. Reserved is not committed; it costs address space, not RAM, until used.

Java 16 replaced the allocator with **Elastic Metaspace** (JEP 387): smaller chunk granularity, unused chunks returned to the OS promptly, and the pathological "metaspace expansion triggers a GC that reclaims nothing" behaviour largely gone. Flags like `MinMetaspaceExpansion` and `MaxMetaspaceExpansion` became obsolete; `MetaspaceSize` survived as the initial high-water mark (roughly 21 MB) at which the first class-unloading collection is requested.

In Java 25, metaspace log lines moved to their own `metaspace` tag. On 24 and earlier, `-Xlog:gc*` printed metaspace usage inside `gc,heap` lines; on 25 you need `-Xlog:metaspace*` or `-Xlog:gc*,metaspace*` to see the same numbers. Any log-scraping dashboard that parses metaspace from GC lines goes blank after the upgrade — quietly, because the lines are simply absent.

### Threads: platform stacks versus virtual thread stacks

A platform thread reserves `-Xss` of address space (1 MB on 64-bit Linux and Windows) and commits it lazily as the stack is used. Reserving is cheap; committing is not, and the guard page means a deep recursion fails with `StackOverflowError` rather than corrupting memory. But 500 threads × 1 MB is 500 MB of reservation and whatever is actually touched in committed pages — a real cost that historically justified small thread pools.

Virtual threads (JEP 444, Java 21) invert this. Their stacks are **heap objects** — `StackChunk`s that start at a few hundred bytes and grow and shrink as the thread runs, copied between the carrier's native stack and the heap on mount/unmount. Ten thousand idle virtual threads cost kilobytes each, not megabytes, and they are collected like any other object.

The memory traps are different, not absent:

- **`ThreadLocal` scales with thread count**, so per-request state stored in one becomes a leak multiplied by 10,000. Scoped values (JEP 506, Java 25) exist partly for this: immutable, scoped, and cheaper per use.
- **Pinning** — a virtual thread blocked inside `synchronized` could not unmount before Java 24 (JEP 491), and a pinned thread holds its carrier. That is a throughput problem with a memory symptom: carrier threads are the scarce resource.
- **Carrier pool size** is `jdk.virtualThreadScheduler.parallelism`, defaulting to the CPU count. It does not bound the number of virtual threads; nothing does except your own admission control.

### Off-heap memory you allocate yourself

Three generations of the same need — memory outside the heap with a lifetime you control:

1. **Direct `ByteBuffer`s.** `allocateDirect` charges against `MaxDirectMemorySize`, which defaults to the value of `-Xmx`; the buffer is freed by a `Cleaner` when the buffer object is collected, so a full GC is what reclaims it. `-XX:+DisableExplicitGC` turns `System.gc()` into a no-op, which is a classic way to turn direct-buffer pressure into an OOME with an almost-empty heap. Netty pools and accounts its own allocations on top of this.
2. **`sun.misc.Unsafe`.** Arbitrary `allocateMemory`/`freeMemory` with no bounds checks and no lifetime. Deprecated for removal in 23 (JEP 471), runtime-warned in 24 (JEP 498), controllable with `--sun-misc-unsafe-memory-access=allow|warn|debug|deny`. If a dependency logs an Unsafe warning on 24+, it is on a removal path with a dated end.
3. **Foreign Function & Memory API.** Final in 22 (JEP 454): `Arena` owns a `MemorySegment`, and closing the arena frees everything deterministically — no cleaner, no GC dependency. Native access is gated by `--enable-native-access` (JEP 472 in 24) for both FFM downcalls and JNI.

The accounting question to ask of any off-heap user is not "how much does it allocate" but "what frees it, and when". Cleaner-based release is tied to GC; arena-based release is tied to scope; `Unsafe` is tied to a `freeMemory` call somebody may forget.

### Strings and interned data

Two changes dominate string memory between 8 and 25:

- **Compact Strings** (JEP 254, Java 9). `String` stores a `byte[]` plus a coder instead of a `char[]`: Latin-1 content takes one byte per character, everything else two. ASCII-heavy services saw string-heavy heaps drop by close to half, and it is invisible in the API.
- **String deduplication** (JEP 192, 8u20, G1 only). `-XX:+UseStringDeduplication` finds `String` objects with equal backing arrays and points them at one copy. It reduces heap, not allocation rate, and it costs a concurrent pass — useful for caches of near-duplicate strings, useless for short-lived ones.

Interning still exists and still costs permanent-ish memory: interned strings live in the string table (and in CDS archives since 9), sized by `-XX:StringTableSize`. Interning unbounded user input is a leak with extra steps.

## Code Example – The same service, Java 8 flags and Java 25 flags

The Java 8 invocation that a lot of services still carry:

```bash
java -Xms1g -Xmx1g \
     -XX:MaxPermSize=256m \
     -XX:+UseG1GC \
     -jar app.jar
# Java HotSpot(TM) 64-Bit Server VM warning: Ignoring option MaxPermSize; support was removed in 8.0
```

The `MaxPermSize` line does nothing — not an error, just a warning that gets scrolled past. The equivalent intent on 25, with every non-heap consumer bounded:

```bash
java -XX:InitialRAMPercentage=70 -XX:MaxRAMPercentage=70 \
     -XX:MaxMetaspaceSize=192m \
     -XX:CompressedClassSpaceSize=256m \
     -XX:MaxDirectMemorySize=256m \
     -XX:ReservedCodeCacheSize=128m \
     -XX:+UseCompactObjectHeaders \
     -XX:+ExitOnOutOfMemoryError \
     -Xlog:gc*,metaspace*:file=/var/log/app/gc.log:time,uptime,level,tags:filecount=5,filesize=20m \
     -jar app.jar
```

Flag-by-flag translation:

| Java 8 intent | Java 25 equivalent | Note |
|---|---|---|
| `-Xmx2g` | `-XX:MaxRAMPercentage=70` | Percentage of the container limit; keep `-Xmx` only if you want a fixed heap |
| `-XX:MaxPermSize=256m` | `-XX:MaxMetaspaceSize=256m` | Different subsystem, different failure mode: OOME instead of nothing |
| (unset) | `-XX:MaxDirectMemorySize=…` | Unset means "as large as the heap" |
| (unset) | `-XX:ReservedCodeCacheSize=…` | Unbounded growth until the code cache fills, then compilation stops |
| `-Xss512k` per thread | same, or virtual threads | Virtual threads move stacks to the heap |

`-XX:+ExitOnOutOfMemoryError` matters more than it looks: with an unbounded metaspace or direct memory, the JVM may never raise OOME, and the container runtime kills the process with no dump and no stack trace.

## Code Example – Accounting for non-heap memory with NMT

Native Memory Tracking is the only supported way to see all of it in one place. It must be enabled at startup:

```bash
java -XX:NativeMemoryTracking=summary -XX:MaxRAMPercentage=70 -jar app.jar

# then, against the running process
jcmd <pid> VM.native_memory summary scale=MB
jcmd <pid> VM.metaspace
jcmd <pid> GC.heap_info
```

Abridged output from a 1 GiB-heap service under load:

```
Total: reserved=2432MB, committed=1180MB
-                 Java Heap (reserved=1024MB, committed=1024MB)
-                     Class (reserved=180MB, committed=96MB)
                            (classes #18422)
-                    Thread (reserved=212MB, committed=24MB)
                            (thread #205)
-                      Code (reserved=140MB, committed=48MB)
-                        GC (reserved=96MB, committed=92MB)
-                  Internal (reserved=18MB, committed=18MB)
-                    Symbol (reserved=12MB, committed=11MB)
-    Native Memory Tracking (reserved=6MB, committed=6MB)
```

Read it as three different questions:

- **Reserved** is address space. The 1024 MB Java heap reservation is not 1 GB of RAM; only the committed part is. Thread reservation of 212 MB for 205 threads (~1 MB each) is likewise mostly address space.
- **Committed** is what the allocator has actually taken from the OS, and it is the number to compare against the cgroup limit — with a margin, because RSS can exceed committed transiently and because page cache, JNI libraries, and the runtime itself are not in this table.
- **The categories** tell you what to tune. `Class` growing forever is a classloader leak. `Thread` growing with request rate is an unbounded executor. `Code` near `ReservedCodeCacheSize` means compilation has stopped. `GC` scaling with heap is expected; `GC` growing after a flag change is a hint that region or remembered-set work increased.

NMT costs a few percent of throughput and some memory of its own, so it is a diagnostic setting, not a permanent one. `jcmd <pid> VM.native_memory baseline` then `summary.diff` shows growth since a point in time, which is the fastest way to attribute a slow leak.

## Explanation

### The memory-relevant timeline

| Release | Change | Why it matters for memory |
|---|---|---|
| **8** | PermGen removed → Metaspace (JEP 122); compressed oops and compressed class pointers on by default; string dedup in 8u20 (JEP 192) | The split between heap and native memory that every modern sizing exercise assumes |
| **9** | Compact Strings (JEP 254); G1 default (regions) | String-heavy heaps shrink; heap is no longer one contiguous young/old space |
| **10** | Container awareness (`UseContainerSupport`, backported to 8u191) | The heap starts following the cgroup limit instead of the host |
| **12–13** | G1 returns unused committed memory (JEP 346); ZGC uncommits (JEP 351) | RSS can fall after a spike instead of ratcheting up |
| **15** | cgroup v2 detection | Limits honoured on modern hosts; older 8/11 patches silently read the host |
| **16** | Elastic Metaspace (JEP 387); ZGC concurrent stack scanning (JEP 376) | Class metadata returns to the OS; metaspace footprint drops |
| **18** | Finalization deprecated for removal (JEP 421), `--finalization=disabled` | The last GC-dependent resource-release mechanism starts its exit |
| **21** | Virtual threads (JEP 444); generational ZGC (JEP 439) | Thread stacks become heap objects; ZGC gets a young generation |
| **22** | Foreign Function & Memory API final (JEP 454); G1 region pinning (JEP 423) | Designed off-heap lifetime; native critical sections stop blocking collection |
| **23–24** | Unsafe memory access deprecated (JEP 471) then warned (JEP 498); JNI restriction prep (JEP 472); compact headers experimental (JEP 450); virtual thread pinning fixed (JEP 491) | Migration pressure on off-heap code, and 4 bytes off every header |
| **25** | Compact headers product (JEP 519); 32-bit x86 removed (JEP 503); metaspace logging split; generational Shenandoah (JEP 521) | Opt-in layout change to test now; log parsers and 32-bit agent builds break |

Collector-policy changes — CMS removal, ZGC's generational default, pause goals — are the subject of `jvm-gc-evolution-java-8-to-25.md` and are deliberately left out here.

### Three numbers that changed shape

**Per-object overhead: 12 → 8 bytes.** Small in isolation, decisive in aggregate, because most Java heaps are dominated by small objects. It is also the one change on this list that is opt-in in 25 and becomes the default in 27 (JEP 534), which means the transition period is exactly when heap walkers, agents, and JNI code that assumed a 12-byte header break.

**Metaspace granularity: 1 MB chunks → elastic chunks returned to the OS.** On Java 8–15, a framework that loaded and discarded classloaders could hold hundreds of megabytes of partly-used chunks. Elastic metaspace made that footprint track live classes much more closely, and made `MaxMetaspaceSize` behave like a cap rather than a tripwire.

**Thread cost: 1 MB of stack → kilobytes of heap.** This is the change that altered application architecture more than any flag. It also moved a memory problem: thread-count-driven native memory became heap pressure, which the collector can actually reclaim.

### Why the heap is the wrong number to watch

`-Xmx` is a bound on one region. The process footprint is heap **plus** metaspace **plus** code cache **plus** direct buffers **plus** stacks **plus** GC structures **plus** the JVM and its native libraries. In a container, the kernel kills on RSS against the cgroup limit, so:

- A service can be `OOMKilled` (exit code 137, no `OutOfMemoryError`, no heap dump) with 40% of its heap free.
- `-XX:+HeapDumpOnOutOfMemoryError` never fires, because no Java-level allocation failed.
- Raising `-Xmx` makes it worse, not better, by shrinking the room left for everything else.

The complementary signal is that a genuine Java OOME names the region it exhausted — `Java heap space`, `Metaspace`, `Direct buffer memory`, `unable to create native thread` — and that message is the fastest way to tell which of the six subsystems to look at.

### Upgrade traps

1. **Dead flags are not always fatal.** `-XX:MaxPermSize` warns and is ignored; `-XX:+UseConcMarkSweepGC` prevents startup on 14+. Audit `JAVA_TOOL_OPTIONS` in base images, not just the deployment manifest.
2. **Removing `-Xmx` silently applies 25%.** A service that "worked fine" with `-Xmx` set may be heap-starved the moment someone adopts percentages and leaves the default.
3. **Metaspace logging moved in 25.** `-Xlog:gc*` no longer carries metaspace lines; add `metaspace*` to the tag set before upgrading, or dashboards will show zero.
4. **Finalization is on a removal path.** `--finalization=disabled` on 18+ is a cheap way to find code — usually an old library — that relies on `finalize()` to release native resources. Cleaners and try-with-resources are the replacements.
5. **Unsafe warnings appear on 24+.** They go to stderr at first use, one warning per category, and they name the calling class. Treat them as a dependency inventory.
6. **JNI and FFM need `--enable-native-access`.** Without it, 24+ warns; the plan is to deny by default in a later release, so the warning is a deadline.
7. **Compact headers change object layout.** Enable with `-XX:+UseCompactObjectHeaders` and test agents, heap dumps, JNI field offsets, and anything using `Unsafe.objectFieldOffset`. The escape hatch is `-XX:-UseCompactObjectHeaders`; it is scheduled for deprecation after 27.
8. **32-bit x86 is gone in 25.** Old native agent builds and vendored `.so` files for that port have nowhere to run — and the port's ~1.5–3 GB practical heap ceiling is a reminder of how much of modern sizing assumes 64-bit address space.
9. **ZGC does not use compressed oops.** Moving a service from G1 to ZGC changes reference width and therefore object sizes; a heap that fit at 24 GB may not fit at the same object count.

### A sizing recipe that survives contact with production

1. Start from the **container limit**, not the host, and verify the JVM sees it (`jcmd <pid> VM.flags -all | grep -E 'MaxHeapSize|MaxRAMPercentage'`).
2. Give the heap a **percentage, not the whole budget** — 60–75% is the usual band; the rest is not waste, it is the other five subsystems and page cache.
3. Cap **metaspace** so a classloader leak produces `OutOfMemoryError: Metaspace` with a heap dump instead of exit 137.
4. Cap **direct memory** if anything uses NIO or Netty; otherwise it defaults to the heap size and can double the effective ceiling.
5. Size the **thread budget**: `-Xss` × peak platform threads, plus the code cache (128–256 MB is typical for Spring Boot with C2).
6. Leave **10–15% headroom** for GC structures, JVM internals, and RSS overshoot.
7. **Verify under load with NMT**, then repeat after any JDK upgrade — because 9, 10, 16, 21, and 25 each changed one of these numbers.

## Related Tips

- **Interview framing**: "What replaced PermGen?" — Metaspace in Java 8, native memory, elastic since 16. "Why is my pod OOMKilled with a healthy heap?" — metaspace, direct buffers, stacks, code cache, or the JVM itself. "How big is an object?" — header (12 bytes, 8 with compact headers) + fields + padding to 8. "Where do objects live?" — TLAB inside a G1 region, not in one contiguous young space.
- **Five defaults worth memorising**: max heap = 25% of the limit; `InitialRAMPercentage` = 1.5625; `MaxDirectMemorySize` = max heap when unset; `CompressedClassSpaceSize` = 1 GB reserved; `-Xss` = 1 MB on 64-bit Linux/Windows.
- **Two distinctions that answer most follow-ups**: *reserved* versus *committed* (address space versus RAM), and *heap* versus *process* (one region versus everything the cgroup counts).
- **Measure before tuning**: `jcmd VM.native_memory summary`, `jcmd VM.metaspace`, `jcmd GC.heap_info`, `jcmd GC.class_histogram`. The flags follow from which category is growing, not from which flag is fashionable.
- **Cross-reference**: `jvm-gc-evolution-java-8-to-25.md` for collector policy per release; `jvm-gc-tuning-spring-boot-containers.md` for the container budget and GC log reading; `jvm-g1-heap-layout-tlabs-and-grooming.md` for regions, TLABs and remembered sets; `jvm-internals-index.md` for the rest of the set.

---
*File: `jvm-memory-management-java-8-to-25.md`*
