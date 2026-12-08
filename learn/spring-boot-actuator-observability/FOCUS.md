# Focus points — Spring Boot Actuator + observability

## The 12 things that actually matter

1. Actuator exposes; Micrometer records; OTLP ships. Three separable decisions [S1][S3][S5].
2. Only `health` is exposed over HTTP by default [S1].
3. Exposure (reachable) and access (permitted) are different properties [S1].
4. All endpoints except `shutdown` and `heapdump` are `unrestricted` by default [S1].
5. One observation yields both a metric and a span [S2][S9].
6. `lowCardinalityKeyValue` becomes a metric tag; `highCardinalityKeyValue` becomes a span
   attribute [S2].
7. Liveness must not check external systems; readiness is where dependency checks belong [S1].
8. `DOWN`/`OUT_OF_SERVICE` map to 503; `UP`/`UNKNOWN` map to 200 [S1].
9. Trace sampling defaults to 10%; the OTel sampler is parent-based by default [S4].
10. Trace context lives in a `ThreadLocal`; `ContextPropagatingTaskDecorator` fixes async loss
    [S5].
11. OTLP logs need an appender; Spring Boot configures the SDK but installs nothing [S5].
12. 4.x configures OTLP traces under `management.opentelemetry.tracing.export.otlp.*`, which
    is not the 3.5 shape [S4][S13].

## The 5 traps

| Symptom | Cause | Fix |
|---|---|---|
| Dashboard is empty after adding the actuator starter | Actuator exposes endpoints; nothing exports without a registry/exporter [S3] | add `micrometer-registry-*` or the OTel starter and set an endpoint |
| Pods restart in a loop when the database blips | dependency check placed in the liveness group [S1] | move the check to readiness |
| Metric storage bill spikes after a release | unbounded tag values (user ids, raw paths, exception messages) [S3] | constrain tags; use `MeterFilter` to deny meters |
| Logs have no trace id inside `@Async` work | context is thread-local and not propagated [S5] | register `ContextPropagatingTaskDecorator` |
| Traces stop at a service boundary | client built with `new` instead of the auto-configured builder [S4][S5] | inject `RestClient.Builder`/`WebClient.Builder` |

## If you remember only one thing

The *one* thing is the layering: the observation is the fact, the meter and the span are two
views of it, and the exporter is a separate decision from both. Every confusion in this topic —
empty dashboards, duplicate metrics, missing traces, surprise bills — resolves by asking
"which layer am I actually looking at?" (analysis built on [S2][S3][S5]).

## 30-second mental model

One call site (observation) feeds two consumers (meter registry, tracer bridge), which push or
are scraped by a backend. Actuator is a window, not the machinery [S1][S2].

Its limits: this model says nothing about *what* to measure. A perfectly wired pipeline full of
low-value metrics is still unobservable (analysis).

## Cheat sheet

| Need | Property or command |
|---|---|
| Expose endpoints | `management.endpoints.web.exposure.include=health,metrics,prometheus` [S1] |
| Opt-in access model | `management.endpoints.access.default=none` [S1] |
| Separate port | `management.server.port=9090` [S1] |
| Probes on main port | `management.endpoint.health.probes.add-additional-paths=true` [S1] |
| Health details | `management.endpoint.health.show-details=when-authorized` [S1] |
| Common metric tag | `management.metrics.tags.application=${spring.application.name}` [S3] |
| SLO buckets | `management.metrics.distribution.slo.http.server.requests=50ms,200ms,500ms,1s` [S3] |
| Prometheus scrape path | `/actuator/prometheus`, not exposed by default [S3] |
| OTLP metrics | `management.otlp.metrics.export.url=http://collector:4318/v1/metrics` [S3] |
| Sampling | `management.tracing.sampling.probability=0.1` (default) [S4] |
| OTLP traces (4.x) | `management.opentelemetry.tracing.export.otlp.endpoint=...` [S4] |
| Log correlation | `logging.pattern.correlation=[${spring.application.name:},%X{traceId:-},%X{spanId:-}]` [S4] |
| Annotation support | `management.observations.annotations.enabled=true` + `aspectjweaver` [S2] |
| OTel naming | `management.observations.conventions=open-telemetry` [S2] |
| Turn off a noisy observation | `management.observations.enable.<prefix>=false` [S2] |
