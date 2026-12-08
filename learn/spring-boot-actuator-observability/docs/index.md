# Spring Boot Actuator + observability — course index

For senior engineers and architects. Eight modules, each with a runnable example, a trade-off
table and references. Version researched: Spring Boot 4.2.x, with 3.5 migration notes.

## Reading order

| # | Page | Level | Time | What it settles |
|---|---|---|---|---|
| 1 | [The three signals](01-three-signals.md) | L0 Orientation | 1-2h | Actuator vs Micrometer vs OTLP; what you get by default |
| 2 | [The Actuator surface](02-actuator-surface.md) | L1 Foundation | 2h | Exposure vs access; opt-in policy; management port |
| 3 | [Health and probes](03-health-and-probes.md) | L1 Foundation | 2h | Liveness vs readiness; status mapping; lifecycle |
| 4 | [Metrics](04-metrics.md) | L2 Practitioner | 3h | Registries, tags, histograms; pull vs push |
| 5 | [Observation](05-observation.md) | L2 Practitioner | 3h | One instrumentation, two signals; cardinality |
| 6 | [Tracing](06-tracing.md) | L3 Advanced | 3h | Sampling, propagation, lost context, log correlation |
| 7 | [Security and operations](07-security-and-operations.md) | L3 Advanced | 3h | Locking down; CSRF; runtime log levels |
| 8 | [Architecture](08-architecture.md) | L4 Mastery | 3h | Export topology; 3.5 → 4.x migration |

Supporting material: [learning path](../LEARNING-PATH.md), [focus points](../FOCUS.md),
[interview bank](../INTERVIEW.md), [glossary](glossary.md), [sources](../SOURCES.md).

## How to use this course

1. Read a module, then run its worked example against a scratch app — the commands are the
   lesson, not decoration.
2. Before moving on, answer the module's "Check yourself" questions without looking.
3. Use the trade-off tables in design reviews: they are the part that transfers to a new
   codebase (analysis).

## Focus points

- The three layers — instrumentation, registry, export — are decoupled; defaults decide more
  than most teams realise [S2][S3].
- Security is a separate decision from observability: metrics keep flowing when `/actuator` is
  locked down (analysis, consistent with [S1]).
- Version migration is a property exercise, not a class exercise [S13][S4].

## References

- [S1] Endpoints — https://docs.spring.io/spring-boot/reference/actuator/endpoints.html
- [S2] Observability — https://docs.spring.io/spring-boot/reference/actuator/observability.html
- [S3] Metrics — https://docs.spring.io/spring-boot/reference/actuator/metrics.html
- [S4] Tracing — https://docs.spring.io/spring-boot/reference/actuator/tracing.html
- [S13] Tracing — Spring Boot 3.5 — https://docs.spring.io/spring-boot/3.5/reference/actuator/tracing.html
