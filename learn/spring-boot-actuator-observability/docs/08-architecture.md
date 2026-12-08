# Module 8 — Architecture: what to adopt, and how to migrate

Level: L4 Mastery · ~3 hours · Prerequisites: Modules 1-7

## What you will be able to do

- Choose between direct export, a collector, and a zero-code agent with stated trade-offs.
- Produce a 3.5 → 4.x migration diff for properties and dependencies.
- State a sampling and export policy you can defend on cost and support grounds.

## Why this exists

The library decision is reversible in an afternoon; the property migration and the support
window are not. Spring Boot 4.0 introduced `spring-boot-starter-opentelemetry`, and 4.x
configures OTLP trace export under `management.opentelemetry.tracing.export.otlp.*` [S5][S4].
3.5 documents its tracing configuration separately, so migration work means diffing two pages,
not guessing [S13].

> **Why this exists.** Signals are only useful if they arrive together. The Spring post makes
> the case that the protocol — OTLP — is the contract, not the library, which is what allows
> Micrometer-based applications to feed OTel-native backends [S5].

## Worked example

Local end-to-end stack, from the Spring post's own walkthrough [S5]:

```yaml
# compose.yaml
services:
  otel-lgtm:
    image: grafana/otel-lgtm:latest
    ports:
      - "4318:4318"   # OTLP HTTP
      - "3000:3000"   # Grafana
```

```properties
management.tracing.sampling.probability=1.0
management.opentelemetry.tracing.export.otlp.endpoint=http://localhost:4318/v1/traces
management.otlp.metrics.export.url=http://localhost:4318/v1/metrics
```

```bash
docker compose up -d
curl -s localhost:8080/api/1 | head -1
# {"greeting":"Hello Moritz"}   (illustrative)
# Grafana at localhost:3000: search the trace id from X-Trace-Id
```

Logs are the exception that surprises people: Boot configures the OpenTelemetry SDK for OTLP
logs but does **not** install a Logback or Log4j2 appender, so nothing is exported until you add
one and wire it to the `OpenTelemetry` bean [S5].

A migration checklist for a 3.5 service:

```text
1. Dependency: micrometer-tracing-bridge-otel + otel exporter  ->  spring-boot-starter-opentelemetry
2. Properties: management.otlp.tracing.*                        ->  management.opentelemetry.tracing.export.otlp.*
3. Verify sampling: management.tracing.sampling.probability unchanged
4. Logs: add appender + OpenTelemetry bean if OTLP logs are required [S5]
5. Rollback: revert dependency, keep old property block commented
```

Item 2 is the one to verify line by line against the 3.5 and 4.x tracing pages [S13][S4].

## Trade-offs

| Approach | Use when | Pros | Cons | Cost |
|---|---|---|---|---|
| Starter → direct OTLP | Small estate | Fewest moving parts [S5] | No central sampling or filtering | backend load |
| Starter → collector | Many services | Central control; backend swap without app changes (analysis) | One more component to run | ops |
| Brave/Zipkin | Existing Zipkin | No migration [S4] | Diverges from OTel conventions | drift |
| OTel agent | No build access | Zero-code [S5] | Version coupling; native/AOT friction [S5] | risk |

## Common mistakes

1. Migrating dependency and properties in one change, so a failure has two possible causes
   (analysis).
2. Assuming OTLP logs will start flowing because the SDK is configured; the appender is a
   separate step [S5].
3. Planning a 3.5 estate as if it were current: community tracking shows 3.5 out of OSS
   support while commercial support continues — verify against spring.io before committing
   dates [S7].

## Focus points

- 4.x: `spring-boot-starter-opentelemetry` and `management.opentelemetry.tracing.export.otlp.*` [S5][S4].
- OTLP logs need an appender; the SDK alone exports nothing [S5].
- Treat support windows as a decision input, and verify community dates [S7].

## References

- [S4] Tracing — https://docs.spring.io/spring-boot/reference/actuator/tracing.html
- [S5] OpenTelemetry with Spring Boot — https://spring.io/blog/2025/11/18/opentelemetry-with-spring-boot
- [S7] Spring Boot support timeline — https://endoflife.date/spring-boot
- [S13] Tracing — Spring Boot 3.5 — https://docs.spring.io/spring-boot/3.5/reference/actuator/tracing.html
- [S14] OpenTelemetry Spring Boot starter — https://opentelemetry.io/docs/zero-code/java/spring-boot-starter/declarative-configuration
