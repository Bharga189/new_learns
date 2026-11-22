# JVM Internals: Choosing and Tuning a Collector for Spring Boot in Containers

## Overview
Container tuning fails in two opposite ways: the JVM is given too little heap and spends its life collecting, or it is given too much and the kernel kills the pod while the Java heap still looks healthy. Both come from treating `-Xmx` as the only number that matters. In a container the budget is the **cgroup limit**, and the heap is only one of several consumers inside it.

This page covers what the JVM actually reads inside a container, how to size heap and non-heap together, how to pick a collector for a Spring Boot service, and how to read G1's unified log well enough to tell "the heap is too small" from "the collector is the wrong choice".

It assumes Java 17–25 and a Kubernetes-style deployment; the numbers are for G1, which remains the default in 25.

## Key Concepts

### What the JVM sees in a container

- **Memory limit**: since Java 10 (and 8u191) the JVM reads the cgroup limit and treats it as the machine's memory. `-XX:+UseContainerSupport` is on by default; `-XX:-UseContainerSupport` makes the JVM see the host's memory instead — a classic cause of pods being killed.
- **CPU limit**: CPU *quota* (not shares) is read and used to size GC and JIT threads. With no quota, the JVM sees all host CPUs, which is why "no CPU limit" is sometimes preferred for latency-sensitive services.
- **Percentages**: `-XX:MaxRAMPercentage` (default **25**) and `-XX:InitialRAMPercentage` (default **1.5625**) are fractions of the limit, not of the host.

### The budget inside the limit

| Consumer | Controlled by | Typical size |
|---|---|---|
| Java heap | `-Xmx` or `MaxRAMPercentage` | The number everyone tunes |
| Metaspace | `-XX:MaxMetaspaceSize` (unbounded by default) | 80–250 MB for a Spring Boot app |
| Code cache | `-XX:ReservedCodeCacheSize` (240 MB default) | 40–120 MB used |
| Thread stacks | `-Xss` (1 MB default) × live threads | 100–300 MB at 100–300 threads |
| Direct buffers | `-XX:MaxDirectMemorySize` (defaults to max heap) | 0–200 MB (Netty, NIO, gRPC) |
| GC structures | card table, remembered sets, marking | ~2–10% of heap for G1 |
| JIT/compiler, symbols, malloc | not directly tunable | 50–150 MB |

The consequence: **heap + non-heap must fit under the limit, with headroom**. A 25% margin is a reasonable starting point for G1, and more for ZGC.

### Collector choice for a Spring Boot service

| Situation | Choice |
|---|---|
| Default REST/service workload | G1 — no flag needed |
| p99 pause SLO below ~10 ms, heap above ~8–16 GB | ZGC (`-XX:+UseZGC`) |
| Batch, ETL, CPU-bound jobs with no latency goal | Parallel (`-XX:+UseParallelGC`) |
| Sidecar or tiny service, 1–2 CPUs, ≤512 MB | Serial (`-XX:+UseSerialGC`) |
| Need to prove allocation cost with no GC | Epsilon in tests only |

Spring Boot's own behaviour — short-lived request allocations, a long-lived cache or two, Jackson buffers, connection pools — suits G1's generational, region-based design. ZGC becomes interesting when the pause distribution, not the average, is the SLO.

## Code Example – A container deployment with a coherent memory budget

```yaml
spec:
  containers:
    - name: app
      image: registry.example.com/app:2026.11
      resources:
        requests: { cpu: "500m", memory: "1Gi" }
        limits:   { memory: "2Gi" }          # CPU intentionally unlimited
      env:
        - name: JAVA_TOOL_OPTIONS
          value: >-
            -XX:MaxRAMPercentage=70
            -XX:InitialRAMPercentage=70
            -XX:MaxMetaspaceSize=256m
            -XX:MaxDirectMemorySize=128m
            -XX:+ExitOnOutOfMemoryError
            -Xlog:gc*:file=/var/log/app/gc.log:time,uptime,level,tags:filecount=5,filesize=20m
```

Why each line:

- **70% of 2 GiB = ~1.4 GB heap**, leaving ~600 MB for metaspace, code cache, stacks, direct buffers and the kernel's own accounting.
- **`InitialRAMPercentage=70`** starts the heap at its final size, which removes early-growth collections. Pair it with `-XX:+AlwaysPreTouch` only if you accept the startup cost.
- **`MaxMetaspaceSize`** turns a classloader leak into a fast `OutOfMemoryError: Metaspace` instead of a pod that grows until it is killed.
- **`MaxDirectMemorySize`** caps Netty/NIO buffers, which are invisible to heap metrics. Without it the default is the max heap, i.e. another 1.4 GB of potential native allocation.
- **`ExitOnOutOfMemoryError`** makes the JVM exit so the orchestrator restarts it; otherwise a wedged process keeps failing readiness probes.
- **The log line** belongs in the container, not on a host path, and must be rotated (`filecount`, `filesize`) or it will fill the ephemeral filesystem.

Verify rather than assume:

```bash
jcmd <PID> VM.flags -all | grep -E 'MaxHeapSize|MaxRAMPercentage|MaxMetaspaceSize|MaxDirectMemorySize'
jcmd <PID> GC.heap_info
jcmd <PID> VM.info | grep -E 'container|memory limit|cpu'
```

## Code Example – Reading a G1 log

```bash
-Xlog:gc*,gc+phases=debug,gc+ergo=debug:file=/var/log/app/gc.log:time,uptime,level,tags
```

```text
[0.512s][info][gc,heap    ] Heap region size: 4M
[12.345s][info][gc,start   ] GC(42) Pause Young (Normal) (G1 Evacuation Pause)
[12.351s][info][gc,phases  ] GC(42)   Evacuate Collection Set: 4.8ms
[12.351s][info][gc,ergo    ] GC(42)   Collection set: 38 young (152M), 4 old (16M)
[12.352s][info][gc         ] GC(42) Pause Young (Mixed) (G1 Evacuation Pause) 1024M->480M(2048M) 7.1ms
[30.002s][info][gc,start   ] GC(57) Pause Full (G1 Compaction Pause)
[30.540s][info][gc         ] GC(57) Pause Full (G1 Compaction Pause) 1900M->900M(2048M) 538.2ms
[31.001s][warning][gc      ] GC(58) To-space exhausted
```

Abridged; wording varies by release. How to read it:

- **`1024M->480M(2048M) 7.1ms`** — used before, used after, committed capacity, pause duration. The gap between before and after is what this pause reclaimed.
- **`38 young (152M), 4 old (16M)`** — the collection set. Young-heavy pauses are allocation-driven; old-heavy pauses mean the mixed cycle is doing its job.
- **`Pause Full`** — the failure case. Any full GC in steady state means G1 could not keep up: heap too small, IHOP too high, or humongous fragmentation.
- **`To-space exhausted`** — survivors did not fit. It immediately precedes a full GC and usually points at `G1ReservePercent` or a sudden allocation spike.
- **`Heap region size: 4M`** — sets the humongous threshold at 2 MB. A service allocating 2–8 MB buffers will create humongous regions and fragmentation.

The four numbers worth extracting over a window are: pause **p99** (not average), **allocation rate** (MB/s), **promotion rate** (how fast the old generation fills), and **full-GC count** (should be zero in steady state).

## Code Example – Summarising pauses and allocation from logs

```bash
# Pause distribution from a unified GC log (ms)
grep 'Pause' /var/log/app/gc.log \
  | sed -E 's/.*[[:space:]]([0-9.]+)ms$/\1/' \
  | grep -E '^[0-9.]+$' \
  | sort -n \
  | awk '{ t[NR]=$1; s+=$1 }
         END {
           if (NR == 0) { print "no pauses found"; exit }
           p50 = int(NR * 0.50) + 1; if (p50 > NR) p50 = NR;
           p99 = int(NR * 0.99) + 1; if (p99 > NR) p99 = NR;
           printf "pauses=%d avg=%.1fms p50=%.1fms p99=%.1fms max=%.1fms\n",
                  NR, s/NR, t[p50], t[p99], t[NR];
         }'
```

```bash
# Live allocation and promotion pressure, one line per second
jstat -gc <PID> 1000 10
# S0C S1C S0U S1U EC EU OC OU MC MU CCSC CCSU YGC YGCT FGC FGCT GCT
# Allocation rate ~= Δ(EU + OU) per second; promotion ~= ΔOU per second
```

`EU` (eden used) collapsing and `OU` (old used) climbing across samples is the signature of high promotion: short-lived objects are surviving young collections, so young sizing or allocation rate needs attention before tuning the old generation.

## Explanation

### The 25% default is usually wrong in a container

`MaxRAMPercentage=25` was chosen to be safe on a shared host: an unbounded JVM should not claim the whole machine. In a pod with a dedicated limit, 25% leaves three quarters of the budget unused, and the JVM compensates by collecting constantly. Raising it to 65–75% is the single highest-value change for most Spring Boot services moving into containers.

The counter-example is just as common: 90% leaves no room for metaspace, code cache, thread stacks and direct buffers, and the pod is killed with exit code **137** while heap metrics show free space. OOM-killed is not the same as `OutOfMemoryError` — the first is the kernel enforcing the cgroup limit, the second is the JVM refusing an allocation. `-XX:+ExitOnOutOfMemoryError` only helps with the second.

A worked budget for a 2 GiB pod:

| Item | Size |
|---|---|
| Heap at 70% | 1434 MB |
| Metaspace | ~180 MB |
| Code cache + JIT | ~120 MB |
| 200 threads × 1 MB stacks | ~200 MB |
| Direct buffers | ~64 MB |
| G1 structures + misc | ~60 MB |
| **Total** | **~2058 MB** — over the limit |

That last row is why 70% plus explicit caps is safer than 75–80% with defaults: the non-heap numbers are estimates, and the kernel does not care about estimates.

### Why CPU limits change GC behaviour

GC thread counts are derived from the number of CPUs the JVM believes it has. With a 2-CPU quota, G1 will start roughly two parallel workers; without any limit, it sees every core on the node and may start dozens — which is fine until the node is busy and the pod is throttled anyway. Two practical rules:

- If you set a CPU limit, keep it whole-ish (1, 2, 4). A 0.1-CPU quota makes the JVM size its threads for one CPU and then be throttled below that.
- If you see throttling but the JVM reports many CPUs, set `-XX:ActiveProcessorCount=N` to match the effective allocation, and remember it affects GC, JIT and fork-join sizing.

### Tuning G1 for latency without breaking it

Order matters; each step changes what the next one means:

1. **Size the heap first.** Pause time is roughly proportional to the live set. No flag fixes an undersized heap.
2. **Set a realistic pause goal** with `-XX:MaxGCPauseMillis` (200 ms default). Lowering it to 20 ms makes G1 collect smaller young generations more often — it does not make a 3 GB live set evacuate faster.
3. **Give the young generation room** with `-XX:G1NewSizePercent` / `-XX:G1MaxNewSizePercent` if allocation is high; more eden means fewer, longer young pauses.
4. **Only then touch the mixed cycle**: `-XX:InitiatingHeapOccupancyPercent` (start marking earlier if full GCs appear), `-XX:G1MixedGCLiveThresholdPercent`, `-XX:G1OldCSetRegionThresholdPercent`.
5. **Watch humongous allocation** (buffers above half a region). Either shrink the buffers or grow `-XX:G1HeapRegionSize` so they stop being humongous.
6. **Treat `-XX:+UseStringDeduplication` as a trade**: it saves heap on duplicate strings and costs CPU and a young-collection pass.

### Reading the log for decisions, not decoration

A single log line tells you what happened in one pause; the useful conclusions come from distributions and rates:

- **High p99, low average** — a few expensive pauses (mixed collections, humongous reclamation, to-space exhaustion) rather than a general problem.
- **High allocation rate** — young pauses are frequent and cheap; the fix is fewer allocations or a larger young generation, not a different collector.
- **High promotion rate** — objects survive young collections; look at caches, session objects and batch sizes before touching tenuring thresholds.
- **Full GCs in steady state** — a correctness failure of the sizing, not a tuning detail. Check heap size, IHOP, and humongous fragmentation in that order.
- **Long concurrent cycles** — marking is not finishing between cycles: more heap, earlier start, or fewer old objects being retained.

### When to change collector rather than tune

Move from G1 to ZGC when pause **p99** violates the SLO at a heap size where G1's evacuation cannot meet it — typically tens of gigabytes of live data, or a hard single-digit-millisecond requirement. Move to Parallel when nobody waits on a response and throughput is the only metric. Both are decisions made from measurements, not preferences; a service that has never had its pause distribution plotted does not need a different collector, it needs the log enabled.

## Related Tips

- **Interview framing**: "How do you size a JVM in a container?" — from the cgroup limit, not the host: a heap percentage plus explicit caps for metaspace and direct memory, with headroom for stacks and code cache, verified with `jcmd VM.flags -all`.
- **Exit code 137 is not `OutOfMemoryError`**: 137 means the kernel killed the container for exceeding its memory limit; a heap dump will not exist. Check total RSS against the limit before blaming the collector.
- **`-Xmx` and `MaxRAMPercentage` together is a bug**: whichever wins will surprise you on a different pod size. Pick one and assert it at runtime.
- **Full GCs are never normal in steady state** — treat any `Pause Full` in a production log as an incident, not a data point.
- **Cross-reference**: `jvm-gc-evolution-java-8-to-25.md` for which collector exists in which release, and `jvm-g1-heap-layout-tlabs-and-grooming.md` for regions, humongous objects and mixed collections.

---
*File: `jvm-gc-tuning-spring-boot-containers.md`*
