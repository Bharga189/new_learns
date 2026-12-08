# Sources — Spring Boot Actuator + observability

Version researched: Spring Boot 4.2.x (current reference docs), with 3.5 migration notes
Retrieved: 2026-12-08 | Audience: senior engineer / architect

| id | Title | URL | Tier (1-6) | Why it matters | Retrieved |
|---|---|---|---|---|---|
| S1 | Endpoints — Spring Boot Reference | https://docs.spring.io/spring-boot/reference/actuator/endpoints.html | 1 | Exposure and access defaults, health groups, Kubernetes probes, probe lifecycle table, security notes | 2026-12-08 |
| S2 | Observability — Spring Boot Reference | https://docs.spring.io/spring-boot/reference/actuator/observability.html | 1 | Observation API, annotation support, semantic conventions, what OTel support does and does not do | 2026-12-08 |
| S3 | Metrics — Spring Boot Reference | https://docs.spring.io/spring-boot/reference/actuator/metrics.html | 1 | MeterRegistry, common tags, MeterFilter, distribution/SLO properties, Prometheus and OTLP export | 2026-12-08 |
| S4 | Tracing — Spring Boot Reference | https://docs.spring.io/spring-boot/reference/actuator/tracing.html | 1 | Sampling and samplers, propagation, log correlation, baggage, span limits, tracer starters | 2026-12-08 |
| S5 | OpenTelemetry with Spring Boot — Spring blog | https://spring.io/blog/2025/11/18/opentelemetry-with-spring-boot | 3 | The three integration paths, the 4.0 OTel starter, context-loss pitfalls, OTLP log appender, Dev Services | 2026-12-08 |
| S6 | Spring Boot 3.5.0 available now — Spring blog | https://spring.io/blog/2025/05/22/spring-boot-3-5-0-available-now | 3 | 3.5 release highlights, including structured logging improvements | 2026-12-08 |
| S7 | Spring Boot support timeline — endoflife.date | https://endoflife.date/spring-boot | 6 | OSS vs commercial support dates per line (community-maintained; verify against spring.io before relying on it) | 2026-12-08 |
| S8 | Health (health) — Actuator REST API | https://docs.spring.io/spring-boot/api/rest/actuator/health.html | 2 | Health response structure (V3 API) and `show-details` gating | 2026-12-08 |
| S9 | Observability with Spring Boot 3 — Spring blog | https://spring.io/blog/2022/10/12/observability-with-spring-boot-3/ | 3 | Why the Observation API exists: instrument once, observe as metrics and traces | 2026-12-08 |
| S10 | Spring Boot 3.5 Release Notes — project wiki | https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-3.5-Release-Notes | 4 | Maintainer notes on structured logging and stack-trace controls | 2026-12-08 |
| S11 | Micrometer OTLP registry — Micrometer Reference | https://docs.micrometer.io/micrometer/reference/implementations/otlp.html | 2 | OTLP meter registry configuration keys, temporality, headers, resource attributes | 2026-12-08 |
| S12 | Monitoring and Management over HTTP — Spring Boot Reference | https://docs.spring.io/spring-boot/reference/actuator/monitoring.html | 1 | How endpoints are exposed over HTTP and which web stacks are supported | 2026-12-08 |
| S13 | Tracing — Spring Boot 3.5 Reference | https://docs.spring.io/spring-boot/3.5/reference/actuator/tracing.html | 1 | The pre-4.0 tracing property names; needed for migration work | 2026-12-08 |
| S14 | OpenTelemetry Spring Boot starter (community) | https://opentelemetry.io/docs/zero-code/java/spring-boot-starter/declarative-configuration | 5 | The OTel-community starter path and its Spring Boot 3.5+ BOM caveat | 2026-12-08 |

## Trust notes

- Official sources (tiers 1-3): 9 — S1, S2, S3, S4, S5, S6, S8, S9, S12, S13
- Tier 4 (maintainer): 1 — S10
- Community sources (tiers 5-6): 2 — S7, S14
- Conflicts found: none material. S7's dates are community-maintained and disagree slightly
  with S5 on the exact 4.0 GA day (Nov 20 vs Nov 19); the lesson does not depend on that day.
- Could not verify: the exact default cardinality of the `uri` tag on `http.server.requests`
  is not stated in the pages read; it is treated as an open question below and never
  asserted as fact.
- Deliberately not cited as fact: advice about collector sizing, backend cost, or
  organisational rollout. Those appear in the course marked `(analysis)`.
