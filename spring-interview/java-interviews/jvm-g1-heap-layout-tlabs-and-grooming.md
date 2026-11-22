# JVM Internals: G1 Heap Layout, TLABs and Heap Grooming

## Overview
G1 (Garbage-First) does not allocate objects into one contiguous heap. It chops the heap into equal-sized **regions**, hands each mutator thread a private **TLAB** (thread-local allocation buffer) to bump-allocate inside, and moves surviving objects between regions during collections. Those three facts explain most of G1's performance behaviour — and they are also why a fixed-size out-of-bounds write in one object can be made to land on a chosen neighbour, the technique called **heap grooming**.

This page covers the layout, the allocation fast path, remembered sets and mixed collections, the flags that influence all of them, and how grooming works well enough to reason about exploits such as the Java4Shell chain.

## Key Concepts

### Regions

| Heap size | Typical region size | Regions (approx.) |
|---|---|---|
| 512 MB – 2 GB | 1 MB | up to ~2048 |
| 4 GB | 2 MB | ~2048 |
| 8 GB | 4 MB | ~2048 |
| 16 GB | 8 MB | ~2048 |
| 32 GB | 16 MB | ~2048 |
| 64 GB+ | 32 MB | ~2048 |

Region size is a power of two between 1 MB and 32 MB, chosen ergonomically to land near 2048 regions, and can be pinned with `-XX:G1HeapRegionSize=4m`. Each region is in exactly one state at a time: **eden**, **survivor**, **old**, **humongous**, or **free**. There is no fixed "young generation" address range — the young generation is just the current set of eden and survivor regions, which changes size at every collection.

### Humongous objects

An object whose size exceeds **50% of a region** is *humongous* and is allocated in one or more contiguous regions, starting at a region boundary. Two consequences matter:

- Its address is region-aligned and therefore highly predictable.
- G1 does not evacuate humongous objects during young collections; a humongous object keeps its address until it becomes unreachable and is reclaimed in a concurrent-mark or full collection.

`-XX:G1HeapRegionSize` therefore also sets the humongous threshold: 4 MB regions make a 2 MB array humongous, while 32 MB regions do not.

### Write barriers and the card table

Every reference store in compiled code goes through a barrier. G1 needs two:

- a **pre-write (SATB) barrier** on `putfield`/`aastore`, which records the *previous* value in a thread-local SATB queue, so concurrent marking can treat the heap as a snapshot taken at the start of the cycle;
- a **post-write barrier**, which marks the **card** containing the written field as dirty. A card covers 512 bytes of heap, and the card table is one byte per card.

Dirtying a card is only a coarse "something changed here" signal. Finding the reference is the job of **refinement**: dirty cards are queued, and concurrent refinement threads scan them and add entries to the remembered set of the region that the *referenced* object lives in.

### Remembered sets

A remembered set is a **points-into** structure: for each region, the cards or regions elsewhere that may contain a reference into it. This is what makes region-based collection tractable — to evacuate a region you need its incoming references, and without a remembered set you would have to scan the entire heap to find them.

G1 keeps remembered sets in progressively coarser forms:

| Form | Content | Cost |
|---|---|---|
| Sparse | a small per-region table of card indexes | cheap, exact |
| Fine | a bitmap of cards within one source region | more memory, still card-precise |
| Coarse | "somewhere in this whole source region" | one bit per source region, loses precision |

Coarse mode is the escape hatch for a region that accumulates references from too many places: memory stops growing, but every evacuation has to scan those source regions in full. Remembered-set memory and coarse transitions are why a long-lived, heavily-referenced old region makes mixed collections expensive. The internal representation was reworked in recent JDKs; the sparse/fine/coarse semantics are unchanged.

### The marking cycle and mixed collections

G1 collects young regions on every pause. Old regions are collected only after a **concurrent marking cycle** establishes which of them are mostly garbage:

1. **Initial mark** (stop-the-world, piggybacked on a young GC) — mark the roots and enable the SATB barrier.
2. **Concurrent root region scan** — scan the survivor regions the young pause just produced.
3. **Concurrent mark** — trace the object graph while mutators keep running.
4. **Remark** (stop-the-world) — drain SATB queues, finish marking, process weak references, unload classes.
5. **Cleanup** (stop-the-world) — account live bytes per region, free completely empty regions, and choose the old regions the following mixed collections will evacuate.

A **mixed collection** is a young collection whose collection set also contains some of those old regions. It is mixed because it evacuates young and old regions together, usually spread over several pauses rather than one.

The cycle begins when old-generation occupancy crosses **`-XX:InitiatingHeapOccupancyPercent`** (45% by default, adaptive in modern releases). Too late and the first mixed collection has more to do than the pause budget allows; too early and you mark more often than necessary.

### Evacuation failure

Evacuation needs somewhere to put survivors. When there is not enough room — an allocation surge, or a mixed collection that picked too many live regions — G1 reports **to-space exhausted** and falls back to a full GC. `-XX:G1ReservePercent` (10% by default) keeps headroom reserved to make that rarer, and it is the first flag to check when a service with a healthy average heap still sees occasional multi-second pauses.

### TLABs

A TLAB is a slice of an eden region reserved for one thread. Allocation is a three-instruction bump: compare the requested size against the buffer's remaining space, add to the top pointer, return the old top. There is no lock and no shared state on that path — which is the entire reason TLABs exist.

- `-XX:+UseTLAB` is on by default; `-XX:-UseTLAB` forces every allocation through the shared eden top pointer (`Thread::allocate` slow path with a lock).
- `-XX:TLABSize` sets a fixed size (0 means "choose ergonomically"), `-XX:+ResizeTLAB` (default) lets the JVM adapt it per thread based on allocation rate.
- `-XX:TLABWasteTargetPercent=1` aims to keep wasted space at about 1% of eden; `-XX:TLABRefillWasteFraction=64` retires a TLAB once its waste exceeds 1/64 of its size. Exact defaults vary by release; check `-XX:+PrintFlagsFinal`.
- Objects are 8-byte aligned by default (`-XX:ObjectAlignmentInBytes=8`), which sets the minimum granularity of any layout reasoning.

### Heap grooming

Heap grooming is the deliberate control of allocation order, size and thread so that a target object lands at a known offset from a corrupted object. It is not a JVM feature — it is a technique that exploits the determinism the allocator *does* provide.

## Code Example – Region sizing and how to read it

The ergonomic rule is easy to reproduce, and the running JVM will tell you what it actually chose:

```java
public final class RegionMath {
    public static void main(String[] args) {
        long heap = Runtime.getRuntime().maxMemory();
        long target = heap / 2048;                 // aim for ~2048 regions
        int size = 1;
        while (size < target && size < 32 << 20) size <<= 1;   // power of two, 1M..32M
        size = Math.max(size, 1 << 20);

        System.out.printf("maxHeap=%dMB region=%dMB regions=%d humongousThreshold=%dKB%n",
                heap >> 20, size >> 20, heap / size, size / 2 >> 10);
    }
}
```

```bash
# Verify what the JVM chose for a given heap, without starting an application
java -Xms8g -Xmx8g -Xlog:gc+heap=info -version 2>&1 | grep -i 'region size'

# For a live process: region size, young/survivor/humongous region counts
jcmd <PID> GC.heap_info
```

`GC.heap_info` on G1 prints a line like `garbage-first heap total 8388608K, used 131072K [0x..., 0x...) region size 4096K, 12 young (49152K), 2 survivors (8192K), 1 humongous`. That single line tells you the region size, how many regions are currently young, and whether anything humongous exists.

## Code Example – Forcing a humongous allocation

```java
public final class Humongous {
    public static void main(String[] args) {
        int regionSize = 4 << 20;                    // must match -XX:G1HeapRegionSize
        byte[] justUnder = new byte[regionSize / 2 - 16];  // region-local, movable
        byte[] humongous = new byte[regionSize / 2 + 1];   // >50% -> dedicated regions
        System.out.println(justUnder.length + " " + humongous.length + " " + humongous[0]);
    }
}
```

```bash
java -Xms2g -Xmx2g -XX:G1HeapRegionSize=4m -Xlog:gc+heap=info Humongous.java
jcmd <PID> GC.heap_info      # look for "1 humongous"
```

Because a humongous array occupies whole regions and is not moved by young GCs, it is the most reliable way to obtain a stable address without pinning anything. It also explains a common production symptom: a service that allocates many 2–8 MB buffers sees "humongous allocation" pauses and heap fragmentation even though total live data is small.

## Code Example – A grooming harness, and the flags that make it deterministic

```java
public final class Grooming {
    static final int N = 1 << 16;

    public static void main(String[] args) {
        Object[] keep = new Object[N];               // one array, allocated first
        for (int i = 0; i < N; i++) {
            keep[i] = new byte[48];                  // uniform size -> uniform slots
        }
        System.out.println("allocated " + N + " uniform objects, live=" + keep.length);
    }
}
```

```bash
# Deterministic ordering: one thread, no TLAB, same size class, heap pre-touched
java -Xms2g -Xmx2g -XX:+UseG1GC -XX:-UseTLAB -XX:+AlwaysPreTouch Grooming.java
```

- `-XX:-UseTLAB` removes per-thread buffers, so allocation order equals program order. It is slow and only appropriate for experiments or security tests.
- `-XX:+AlwaysPreTouch` faults in every page at startup, removing page-fault jitter that would otherwise shuffle timing.
- Uniform sizes keep objects in the same alignment slots; mixed sizes produce gaps and TLAB waste that make adjacency approximate.

## Code Example – Reading a mixed collection

Mixed collections are invisible unless you turn on the right log tags:

```bash
java -Xms4g -Xmx4g -XX:+UseG1GC \
     -Xlog:gc,gc+phases=debug,gc+marking=debug,gc+ergo=debug:file=gc.log:time,uptime,level,tags \
     -jar app.jar
```

```text
[10.101s][info][gc,start   ] GC(12) Pause Young (Normal) (G1 Evacuation Pause)
[10.106s][info][gc,phases  ] GC(12)   Evacuate Collection Set: 4.1ms
[10.107s][info][gc,ergo    ] GC(12)   Collection set: 40 young (160M)
[10.107s][info][gc        ] GC(12) Pause Young (Normal) (G1 Evacuation Pause) 1024M->512M(4096M) 6.2ms

[11.020s][info][gc,marking ] GC(13) Concurrent Mark
[11.450s][info][gc,marking ] GC(13) Concurrent Mark 430.1ms
[11.451s][info][gc,phases  ] GC(13)   Remark: 2.8ms
[11.454s][info][gc,phases  ] GC(13)   Cleanup: 1.1ms

[11.902s][info][gc,start   ] GC(14) Pause Young (Mixed) (G1 Evacuation Pause)
[11.909s][info][gc,ergo    ] GC(14)   Collection set: 30 young (120M), 6 old (24M)
[11.910s][info][gc        ] GC(14) Pause Young (Mixed) (G1 Evacuation Pause) 768M->496M(4096M) 9.4ms
```

Abridged and reflowed; tag names and wording vary slightly by release. What to look for:

- **`(Mixed)` in the pause name** — the marker that old regions are being evacuated, not just young ones.
- **`6 old (24M)`** — the number and size of old regions in the collection set. This is the number to shrink when mixed pauses overshoot the target.
- **The gap between the marking cycle and the first `(Mixed)` pause** — a long gap means cleanup selected few candidates, usually because most old regions are above the live threshold.
- **No `(Mixed)` at all while the heap climbs** — marking is not starting (IHOP too high, or the cycle never finishes) and the next stop is a full GC.

### Flags that shape mixed collections

| Flag | Default | Effect |
|---|---|---|
| `-XX:InitiatingHeapOccupancyPercent` | 45 | Old-gen occupancy that starts a marking cycle |
| `-XX:G1MixedGCLiveThresholdPercent` | 85 | Skip old regions whose live data exceeds this share |
| `-XX:G1OldCSetRegionThresholdPercent` | 10 | Cap on old regions added per mixed collection |
| `-XX:G1MixedGCCountTarget` | 8 | Spread the mixed work over about this many pauses |
| `-XX:G1HeapWastePercent` | 5 | Stop mixed collections once reclaimable space falls below this |
| `-XX:G1ReservePercent` | 10 | Headroom reserved against to-space exhaustion |
| `-XX:G1ConcRefinementThreads` | derived | Threads that scan dirty cards concurrently |
| `-XX:G1RSetUpdatingPauseTimePercent` | 10 | Cap on remembered-set updating inside a pause |

Defaults can drift between updates; confirm with `-XX:+PrintFlagsFinal -version | grep G1`.

## Explanation

### The allocation fast path

C2 compiles `new` into roughly this, inlined at the call site:

```cpp
// Pseudocode of the inlined TLAB bump
top  = thread->tlab_top();
size = align_up(instance_size, 8);
if (top + size <= thread->tlab_end()) {     // fast path, no lock
    thread->set_tlab_top(top + size);
    result = top;
} else {
    result = Thread::allocate(size, ...);    // refill TLAB or slow-path lock
}
```

Everything after the branch is bookkeeping: initialize the mark word and klass pointer, run the constructor, zero the fields. The fast path never touches a global structure, so two threads allocating simultaneously cannot see each other's objects — they are bumping *different* buffers, possibly in different eden regions.

### Why naive adjacency reasoning fails

"Allocate A then B and they will be neighbours" holds only if A and B are allocated by the same thread, in the same TLAB, with nothing else interleaved. In a real service:

- other request threads refill their own TLABs from the same eden regions, so regions interleave;
- a TLAB is retired when its waste crosses the refill-waste fraction, leaving unusable gaps;
- a refill may land in a *new* region, so a neighbour can be megabytes away in address order even though it was allocated microseconds later;
- during GC, survivors are copied into per-worker **PLABs** (promotion-local allocation buffers), which reintroduces per-thread ordering in the survivor and old regions.

This is why groomed layouts are built single-threaded where possible, or with many attempts where not.

### What moves, and what does not

| Event | Effect on object addresses |
|---|---|
| Young GC | Eden and survivor objects that survive are copied to survivor/old regions — addresses change |
| Mixed GC | Selected old regions plus all young regions are evacuated — surviving objects move |
| Full GC | Everything can move, with region compaction |
| Humongous object, young GC | Stays put until unreachable; reclaimed wholesale |
| TLAB refill | No movement; the object simply lands in a different buffer |

A grooming attempt that spans a collection must account for movement: either keep the corrupted objects in eden and avoid GC (short window, many retries), or use humongous regions whose addresses survive young collections.

### How a mixed collection is assembled

At cleanup G1 has a live-byte estimate for every old region, and it ranks candidates **garbage-first**: the region with the best reclaimed-bytes-per-cost ratio goes first. That ranking is constrained by four independent limits at once — the pause-time model (`-XX:MaxGCPauseMillis`, 200 ms by default), `G1MixedGCLiveThresholdPercent` (do not bother with regions that are mostly live), `G1OldCSetRegionThresholdPercent` and `G1MixedGCCountTarget` (how many old regions per pause and how many pauses to spread the work over).

The cycle ends when the remaining reclaimable space is smaller than `G1HeapWastePercent` of the heap. Below that threshold G1 stops evacuating old regions and waits for the next marking cycle rather than paying evacuation cost for little gain.

### Why remembered sets decide the cost of a mixed collection

The cost of evacuating a region is not just copying its live objects. For every region in the collection set, G1 must scan the remembered-set sources that point into it, and that work is charged to the same pause. A region with a large remembered set — especially one that has gone **coarse** — can be expensive to evacuate even when it holds little live data, so G1's garbage-first ranking is really a cost model over both dimensions.

Two consequences follow:

- **RS updating inside a pause is capped** by `G1RSetUpdatingPauseTimePercent` (10%). Whatever does not fit is deferred to the refinement threads, which means a burst of reference stores can leave dirty cards queued and make the *next* pause do more work than expected.
- **Coarse RS is sticky.** Once a region's remembered set loses card precision, evacuating that region requires scanning whole source regions, which is why a hot, long-lived region can dominate mixed-GC time even after its contents become garbage.

### When mixed collections go wrong

| Symptom | Likely cause | Lever |
|---|---|---|
| Heap climbs to a full GC, no `(Mixed)` pauses | IHOP too high, or marking cannot finish before the heap fills | Lower `InitiatingHeapOccupancyPercent`, more concurrent marking threads, larger heap |
| Mixed pauses overshoot `MaxGCPauseMillis` | Too many old regions selected, or expensive remembered sets | Lower `G1OldCSetRegionThresholdPercent`, raise `G1MixedGCCountTarget` |
| `To-space exhausted` during a mixed pause | Reserve too small for the selected live set | Raise `G1ReservePercent` |
| Heap stays high after a traffic spike | Mixed collections stopped at the waste threshold, or humongous regions were not reclaimed | Lower `G1HeapWastePercent`; check for humongous allocation |
| Long remark pauses | SATB queues overflowed because mutators changed references faster than marking progressed | Reduce allocation rate, add heap, check marking thread count |

### Grooming levers

| Lever | Effect | Cost |
|---|---|---|
| `-XX:G1HeapRegionSize` | Changes region size and the humongous threshold | Coarse; fixed at startup |
| `-XX:-UseTLAB` | Deterministic global allocation order | Contended slow path, throughput drop |
| Uniform object sizes | Predictable slot spacing and less waste | Application-specific |
| Humongous allocations | Region-aligned, young-GC-stable addresses | Wasteful; fragmentation |
| `-XX:+AlwaysPreTouch` | Removes page-fault timing noise | Longer startup, committed memory |
| Single-threaded warm-up | No interleaving from other mutators | Unrealistic for servers |
| `-XX:MaxGCPauseMillis` | Influences young sizing, not "no GC" | Does not prevent movement |
| `-XX:G1MixedGCLiveThresholdPercent` | Dense old regions are skipped, so their objects stay put | Leaves garbage uncollected |
| `-XX:InitiatingHeapOccupancyPercent` | Higher value delays old-region evacuation | More full-GC risk |

### Why this matters beyond performance tuning

Heap grooming is what converts a *bounded* memory-safety bug into a reliable primitive. A 62-byte overflow whose contents are mostly fixed is only dangerous if the 62 bytes land on something useful — a neighbouring array's length field, a mark word, a klass pointer. The attacker cannot choose the bytes, so they must choose the **neighbour**, and choosing the neighbour is entirely an exercise in understanding regions, TLABs and generational movement.

The defensive consequence is uncomfortable but simple: there is no configuration that makes grooming impossible, only configurations that make it less reliable. The only real fix is removing the out-of-bounds write — see `jvm-c2-intrinsics-and-java4shell.md` for the bug and `jvm-java4shell-exploitation-chain.md` for how the ladder uses these mechanics.

## Related Tips

- **Interview framing**: "Why does G1 allocate so fast?" — per-thread TLAB plus a bump pointer, no locks on the fast path. "Why can objects allocated together end up far apart?" — different TLABs, TLAB retirement and GC evacuation.
- **Humongous is a threshold, not a type**: it is strictly `size > regionSize / 2`, so changing `-XX:G1HeapRegionSize` changes which of your buffers are humongous and therefore how your heap fragments.
- **`GC.heap_info` before and after**: region size, young/survivor counts and humongous counts answer most "why is my heap shaped like this" questions without a profiler.
- **`-XX:-UseTLAB` is a diagnostic, not a tuning knob**: it makes allocation ordering deterministic at a real throughput cost, and it changes GC behaviour enough that benchmark results from it do not generalise.
- **Don't confuse grooming with a GC bug**: G1 is doing exactly what it promises. The determinism it provides is the same determinism that makes fast allocation possible; exploitation is a consequence of a write that should never have happened.
- **Points-into, in one sentence**: "Why doesn't G1 scan the whole heap to collect a region?" — because each region carries a points-into remembered set, maintained by write barriers and refinement threads, so evacuation only visits the sources that might reference it.
- **Mixed is a mode, not a collector**: `Pause Young (Mixed)` means the collection set included old regions chosen by the last marking cycle; if you never see it while the heap grows, the problem is marking (IHOP), not evacuation.
- **Read the collection-set line, not just the pause time**: `30 young (120M), 6 old (24M)` tells you whether a slow pause was young-heavy or old-heavy, which points at entirely different fixes.

---
*File: `jvm-g1-heap-layout-tlabs-and-grooming.md`*
