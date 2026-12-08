# Module 1 — The three signals, and where Spring fits

Level: L0 Orientation · ~1-2 hours · Prerequisites: none

## What you will be able to do

- Separate the three decisions: what to instrument, where meters live, and where data lands.
- Explain why one observation produces both a metric and a trace.
- Predict what a fresh Spring Boot app emits and exports before looking.

## Why this exists

Most observability projects start with a backend purchase and work backwards. The Spring
stack makes the three layers separable, so the order can be: instrument with Micrometer,
register in a `MeterRegistry`, export over OTLP or scrape [S2][S3][S5]. Getting that order
right is what makes a later backend swap cheap (analysis).

The architectural idea that makes it work is Micrometer's Observation API: one instrumentation
point, consumed by multiple handlers, producing metrics and traces from the same call [S9].
Before it, a codebase typically carried two sets of annotations that drifted apart [S9].

> **Why this exists.** Actuator is not the observability system. It is the HTTP window onto it
> [S1]. Treating the window as the system is why teams can have a dashboard and no data
> (analysis).

## Worked example

Add `spring-boot-starter-actuator`, start the app, and look at the default surface:

```bash
curl -s localhost:8080/actuator/health
# {"status":"UP"}

curl -s -o /dev/null -w '%{http_code}\n' localhost:8080/actuator/metrics
# 404
```

The 404 is the documented default: only `health` is exposed over HTTP [S1]. Nothing is broken;
the metrics endpoint exists but is not exposed.

Now add a registry and an exporter and the same application starts pushing metrics over OTLP
to a consumer on the local machine by default [S3]. The instrumentation did not change.

## Trade-offs

| Approach | Use when | Pros | Cons | Cost |
|---|---|---|---|---|
| Micrometer + Observation | Any Spring Boot service | One API, two signals [S9] | Signals are Micrometer-named, not OTel-native | none |
| OpenTelemetry API directly | A library already uses it | OTel-native | Spring does not export OTel metrics [S2] | rewiring |
| OTel Java agent | Cannot change code | Zero-code instrumentation [S5] | Must match library versions; hurts native/AOT [S5] | ops risk |

## Common mistakes

1. Assuming the actuator starter exports anything. It exposes endpoints; export needs a
   registry plus an exporter [S3].
2. Assuming the OpenTelemetry starter means OTel metrics. Spring Boot does not collect metrics
   through OpenTelemetry's `SdkMeterProvider` [S2].
3. Leaving the default 10% trace sampling in place for a new production service and calling
   it "tracing" — most requests will have no trace [S4].

## Focus points

- The three layers are independent: instrumentation (Micrometer/Observation), registry, export [S2][S3].
- One observation yields a metric and a span [S9].
- What a fresh app exposes is one endpoint: `health` [S1].

## References

- [S1] Endpoints — Spring Boot Reference — https://docs.spring.io/spring-boot/reference/actuator/endpoints.html
- [S2] Observability — Spring Boot Reference — https://docs.spring.io/spring-boot/reference/actuator/observability.html
- [S3] Metrics — Spring Boot Reference — https://docs.spring.io/spring-boot/reference/actuator/metrics.html
- [S4] Tracing — Spring Boot Reference — https://docs.spring.io/spring-boot/reference/actuator/tracing.html
- [S5] OpenTelemetry with Spring Boot — https://spring.io/blog/2025/11/18/opentelemetry-with-spring-boot
- [S9] Observability with Spring Boot 3 — https://spring.io/blog/2022/10/12/observability-with-spring-boot-3/
