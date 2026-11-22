# JVM Internals: Garbage Collection from Java 8 to Java 25

## Overview
Between Java 8 (2014) and Java 25 (2025), the JVM's default collector changed once and its optional collectors changed completely. Java 8 shipped Parallel GC as the server-class default, with CMS still in wide production use. Java 9 made **G1 the default**, Java 14 **deleted CMS**, and 11 through 25 turned ZGC and Shenandoah from experiments into production collectors — with ZGC losing its non-generational mode entirely in 24.

The through-line is a shift in what "good GC" means: in Java 8 it was throughput on a dedicated host, and by Java 25 it is bounded pause time inside a container with a memory limit. This page tracks that shift release by release, then covers the flags and logging changes that break upgrades.

## Key Concepts

### Release timeline

| Release | GC changes |
|---|---|
| **8** (2014) | Default: Parallel on server-class machines, Serial on client (JEP 122 also replaced PermGen with **Metaspace**). G1 available and supported, not default. CMS still common. G1 string dedup arrives in 8u20. |
| **9** (2017) | **G1 becomes the default** (JEP 248). CMS deprecated (JEP 291). Unified logging: `-Xlog:gc*` replaces `-XX:+PrintGCDetails` and `-Xloggc` (JEP 158). |
| **10** (2018) | **G1 parallel full GC** (JEP 307) — worst-case full collections are no longer single-threaded. Container memory limits honoured (`-XX:+UseContainerSupport`, also backported to 8u191), `-XX:MaxRAMPercentage` available. |
| **11** (2018, LTS) | **Epsilon** no-op GC (JEP 318) and **ZGC** (JEP 333), both experimental; ZGC is Linux/x64 only and needs `-XX:+UnlockExperimentalVMOptions`. |
| **12** (2019) | **Shenandoah** experimental (JEP 189). G1 **abortable mixed collections** (JEP 344) and **return of unused committed memory** to the OS (JEP 346). |
| **13** (2019) | ZGC **uncommits unused memory** (JEP 351); heap ceiling raised to 16 TB. |
| **14** (2020) | **CMS removed** (JEP 363). G1 **NUMA-aware allocation** (JEP 345). ZGC on **macOS** (JEP 364) and **Windows** (JEP 365). |
| **15** (2020) | **ZGC and Shenandoah become production** (JEP 377, JEP 379) — no experimental unlock needed. |
| **16** (2021) | ZGC **concurrent thread-stack scanning** (JEP 376), removing the last significant pause. **Elastic Metaspace** (JEP 387) returns unused class metadata to the OS. |
| **17** (2021, LTS) | No headline GC JEP. G1 default; ZGC and Shenandoah production. |
| **18–20** | No GC JEPs. Java 18 deprecated finalization (JEP 421), which changes what finalizer-dependent code does under memory pressure. |
| **21** (2023, LTS) | **Generational ZGC** (JEP 439), opt-in via `-XX:+ZGenerational`. |
| **22** (2024) | G1 **region pinning** (JEP 423): JNI critical sections pin only the regions holding pinned objects instead of blocking collection. |
| **23** (2024) | **Generational ZGC becomes the default ZGC mode** (JEP 474); non-generational deprecated. |
| **24** (2025) | **Non-generational ZGC removed** (JEP 490). **Late barrier expansion for G1** (JEP 475). Compact object headers **experimental** (JEP 450). |
| **25** (2025, LTS) | Compact object headers **product** (JEP 519) via `-XX:+UseCompactObjectHeaders`. **Generational Shenandoah** (JEP 521). 32-bit x86 port removed (JEP 503). |

### Defaults across the LTS releases

| LTS | Default GC | ZGC status | Shenandoah | CMS |
|---|---|---|---|---|
| 8 | Parallel (server) / Serial (client) | — | — | available |
| 11 | G1 | experimental, Linux/x64 | — | deprecated |
| 17 | G1 | production | production | removed in 14 |
| 21 | G1 | production, generational opt-in | production | removed |
| 25 | G1 | production, generational only | production, generational | removed |

### Collectors available in Java 25

| Collector | Flag | Pause profile | Use when |
|---|---|---|---|
| **G1** | `-XX:+UseG1GC` (default) | Soft target via `-XX:MaxGCPauseMillis=200`; incremental, region-based | General purpose — the safe default |
| **Parallel** | `-XX:+UseParallelGC` | Stop-the-world, parallel, throughput-first | Batch jobs and CPU-bound pipelines with no latency goal |
| **Serial** | `-XX:+UseSerialGC` | Stop-the-world, single thread | Tiny heaps, 1–2 CPU containers |
| **ZGC** | `-XX:+UseZGC` | Sub-millisecond concurrent mark and relocate | Very large heaps (up to 16 TB), strict latency SLOs |
| **Shenandoah** | `-XX:+UseShenandoahGC` | Low pause, concurrent compaction, generational since 25 | Latency-sensitive services on smaller heaps; non-Oracle builds |
| **Epsilon** | `-XX:+UseEpsilonGC` | None — never collects | Benchmarks, allocation-rate tests, short-lived jobs |

CMS is absent because it was removed in 14; `-XX:+UseConcMarkSweepGC` now prevents the JVM from starting.

## Code Example – Selecting a collector and proving which one runs

Flags are easy to copy into a systemd unit and then never verify. Ask the running process:

```bash
# Pick a collector at startup
java -XX:+UseZGC -Xms16g -Xmx16g -jar app.jar

# Then confirm what the process actually selected
jcmd <PID> VM.flags -all | grep -E 'Use(G1GC|ZGC|ShenandoahGC|ParallelGC|SerialGC|EpsilonGC)'

# Before starting anything, on the exact build you will deploy
java -XX:+PrintFlagsFinal -version 2>/dev/null | grep -E 'Use(G1GC|ZGC|ShenandoahGC|ParallelGC|SerialGC)'
```

On a build where ZGC exists, `jcmd ... VM.flags -all` shows `UseZGC = true` and G1 false; on a build where the flag is unknown, the JVM refuses to start rather than silently falling back. That startup failure is a feature — but it is also why a collector flag copied from a newer release into an older base image breaks a rollout.

## Code Example – Migrating GC logging from 8 to 9+

This is the change that breaks the most upgrade scripts, because the old flags are not equivalent and the new syntax is not a rename:

```bash
# Java 8 style (ignored or rejected on 9+)
-XX:+PrintGCDetails -XX:+PrintGCDateStamps -Xloggc:/var/log/app/gc.log

# Java 9+ unified logging: same intent, tags and decorators
-Xlog:gc*:file=/var/log/app/gc.log:time,uptime,level,tags:filecount=5,filesize=20m
```

The new form is worth learning because it is selective: `-Xlog:gc` gives one line per pause, `gc+phases=debug` adds per-phase timings, `gc+ergo=debug` explains collection-set sizing decisions, and `gc+heap=info` prints region size and heap shape at startup. The granularity that used to require a different `PrintGC*` flag per detail is now just another tag.

For a containerised Spring Boot service:

```bash
java -XX:MaxRAMPercentage=75 -XX:+UseG1GC -XX:+ExitOnOutOfMemoryError \
     -Xlog:gc*:file=/var/log/app/gc.log:time,uptime,level,tags:filecount=5,filesize=20m \
     -jar app.jar
```

## Explanation

### Why the default moved in 9, and what it cost

Parallel GC maximises throughput by stopping the world and using every core to compact. That is the right trade on a dedicated 2014 server running one application. In a container with a memory limit and a latency SLO, "stop everything and compact 4 GB" is a multi-second outage.

G1's promise was a soft pause target instead of heap size: split the heap into regions, collect the regions with the most garbage first, and keep pauses near `-XX:MaxGCPauseMillis` (200 ms by default). It does not guarantee that target — it is a goal, and G1 will miss it when there is not enough reclaimable garbage or when the remembered-set work is large.

The cost of the change was ergonomic: G1's defaults became everyone's defaults, including region sizing (~2048 regions), the humongous threshold (objects above half a region), and the adaptive young generation. Services tuned for Parallel in Java 8 (`-XX:NewRatio`, `-XX:SurvivorRatio`, `-XX:PretenureSizeThreshold`) discovered those flags were ignored or counterproductive under G1.

### G1: latency work, not a redesign

G1 in 25 is the same design as G1 in 8 — regions, SATB marking, remembered sets — with a decade of edge cases removed:

- **10** — parallel full GC, so the fallback path is no longer single-threaded.
- **12** — abortable mixed collections bound the worst-case mixed pause; unused committed memory is returned to the OS, which matters when several JVMs share a node.
- **14** — NUMA-aware allocation on large machines.
- **22** — region pinning, so a JNI critical section no longer stalls a whole collection.
- **24** — late barrier expansion, which moves G1's barrier expansion later in C2's pipeline. This simplifies the compiler; it is not a throughput feature.

None of these changed how you tune G1, which is why the classic knobs (`MaxGCPauseMillis`, `G1HeapRegionSize`, `InitiatingHeapOccupancyPercent`, `G1NewSizePercent`) survive intact from 9 to 25.

### ZGC: experimental to generational-only

ZGC's design — coloured pointers, load barriers, concurrent relocation — never changed. Its scope did:

- **11** experimental, Linux/x64, one generation, 4 TB heap.
- **13** uncommits memory and reaches 16 TB.
- **14** macOS and Windows ports.
- **15** production-ready.
- **16** concurrent thread-stack scanning, removing the last multi-millisecond pause.
- **21** generational mode, opt-in: young and old generations, which fixes ZGC's weakness on allocation-heavy services.
- **23** generational becomes the default mode.
- **24** non-generational code deleted; `-XX:+ZGenerational` is obsolete and will expire.

Two practical consequences: tuning advice written for non-generational ZGC no longer applies on 24+, and memory-pool names reported through JMX and JFR changed when generational became the only mode. Dashboards keyed on `ZGC Pools` break even though the collector is "the same".

### Shenandoah, Epsilon, and the collectors that are not default

**Shenandoah** (Red Hat, 12 experimental, 15 production) takes a different route to low pause: concurrent compaction with load-reference barriers, so heap size does not dictate pause time the way it does for G1. It stayed opt-in because G1 is good enough for most workloads and Shenandoah's barrier cost is real. **Generational Shenandoah** (JEP 521, 25) adds generations, which is where the collector's future lies.

**Epsilon** exists to *not* collect. It is ideal for measuring allocation rates, for short-lived jobs where GC work is pure overhead, and for tests that must fail on the first allocation beyond `-Xmx` instead of surviving via collection. It is not a production collector: the heap fills and the JVM exits.

**CMS** was removed for structural reasons, not just age: it did not compact, so it fragmented the old generation, and when fragmentation prevented promotion it fell back to a serial full GC — the multi-second pause operators feared. G1 replaced it with a compacting, region-based design that could actually honour a pause goal.

### Object headers: the 2024–2025 change people miss

Compact object headers (JEP 450 experimental in 24, JEP 519 product in 25) shrink the header from 96 or 128 bits to 64 bits on 64-bit platforms. Enabling `-XX:+UseCompactObjectHeaders` reduces object size by 4–8 bytes each, which is 10–20% of heap on object-dense workloads, and specjbb-style measurements show meaningful heap and CPU savings.

It is opt-in in 25 — not the default layout — because it changes object layout, which affects JNI code, instrumentation agents, and anything that walks the heap. It becomes the default in a later release (JEP 534 targets 27), so the time to test it is now, not when it appears unannounced.

### Upgrade checklist

1. **Logging**: rewrite `-Xloggc`/`PrintGC*` as `-Xlog:gc*` before moving to 9+. Old flags are ignored or rejected depending on release.
2. **CMS**: delete `-XX:+UseConcMarkSweepGC`, `-XX:+UseParNewGC` and `CMS*` options before 14. Leaving them in a shared `JAVA_TOOL_OPTIONS` prevents startup.
3. **Tuning flags**: audit `NewRatio`, `SurvivorRatio`, `PretenureSizeThreshold` — they are Parallel-era knobs and are ignored or misleading under G1.
4. **Metaspace**: unbounded by default since 8. A classloader leak appears as native memory growth with a healthy Java heap; set `-XX:MaxMetaspaceSize` if you want a fail-fast signal.
5. **ZGC flags**: remove `-XX:+ZGenerational` on 24+; re-baseline because you are now running generational ZGC whether or not you asked.
6. **Compressed oops**: ZGC does not use compressed ordinary object pointers, so heap-sizing calculations from G1 do not transfer directly.
7. **Compact headers**: test with `-XX:+UseCompactObjectHeaders` on 25 before it becomes the default.

### Choosing in Java 25

- **Default to G1.** It is the best-understood option and the one every tuning guide assumes.
- **ZGC for pause SLOs on large heaps.** Below roughly 8–16 GB, the barrier and memory overhead usually outweigh the pause benefit.
- **Parallel for batch.** If nobody is waiting on a response, throughput wins.
- **Serial for tiny heaps.** A 256 MB sidecar with one CPU does not benefit from G1's machinery.
- **Never Epsilon in production.** It is a measurement tool.

## Related Tips

- **Interview framing**: "What is the default GC?" — Parallel in 8 (server-class), G1 from 9 onward, unchanged through 25. "What happened to CMS?" — deprecated in 9, removed in 14, because it did not compact and fell back to serial full GCs.
- **The three dates worth remembering**: G1 default in **9**, CMS removed in **14**, generational ZGC default in **23** and the only ZGC mode in **24**.
- **A pause target is a goal, not a guarantee**: `MaxGCPauseMillis` shapes G1's collection-set sizing; it cannot make an unreclaimable heap collect faster. The same is true of ZGC's sub-millisecond claims under allocation pressure.
- **Defaults drift between updates**: verify on the build you deploy with `-XX:+PrintFlagsFinal -version`, and verify the running process with `jcmd <PID> VM.flags -all`. Container base images often lag the host JDK.
- **Cross-reference**: `jvm-g1-heap-layout-tlabs-and-grooming.md` for G1's regions, remembered sets and mixed collections; `jvm-internals-index.md` for the rest of the JVM internals set.

---
*File: `jvm-gc-evolution-java-8-to-25.md`*
