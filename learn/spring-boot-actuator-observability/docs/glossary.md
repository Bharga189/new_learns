# Glossary

One sentence per term, alphabetised. Terms define usage in this course, not the whole industry.

- **Access (endpoint)** — What an available endpoint permits: `none`, `read-only` or
  `unrestricted`, set per endpoint or by default [S1].
- **Actuator** — Spring Boot's production-features module that exposes application internals
  over HTTP or JMX [S1].
- **Baggage** — Key/value data carried alongside a trace; W3C propagation sends it
  automatically, B3 does not [S4].
- **Brave** — OpenZipkin's tracer library, one of the two bridges Micrometer Tracing supports [S4].
- **Collector** — An optional OTLP receiver that aggregates, filters and forwards telemetry;
  not required to use OTLP [S5].
- **Composite MeterRegistry** — The Spring-managed registry that holds one member per
  `micrometer-registry-{system}` on the classpath [S3].
- **Correlation ID** — The `traceId-spanId` pair placed in log lines via the MDC [S4].
- **Endpoint** — A named administrative view such as `health`, `metrics` or `loggers` [S1].
- **Exposure** — Whether an endpoint is reachable over HTTP or JMX; defaults to `health` only [S1].
- **Exemplar** — A sampled trace reference attached to a metric bucket so a metric can lead to
  a trace; auto-configured with Micrometer Tracing [S3].
- **Health group** — A named subset of health indicators addressed as
  `/actuator/health/{group}` [S1].
- **Liveness** — The health group that answers "should this process be restarted?"; must not
  check external systems [S1].
- **MeterFilter** — A Micrometer hook to deny, rename or transform meters before registration;
  beans are auto-bound [S3].
- **Micrometer** — The instrumentation library Spring Boot uses for metrics and, via
  Observation, for traces [S2][S3].
- **Observation** — One instrumentation point that handlers translate into metrics and traces [S2][S9].
- **ObservationRegistry** — The object observations are created against; handlers are
  registered on it [S2].
- **OTLP** — The OpenTelemetry protocol used to push metrics, traces and logs to a backend [S5].
- **Percentiles-histogram** — A property that publishes an aggregable histogram suitable for
  cross-instance percentile estimates [S3].
- **Prometheus endpoint** — `/actuator/prometheus`, a pull-style scrape target that is not
  exposed by default [S3].
- **Readiness** — The health group that answers "should traffic reach this instance?" [S1].
- **Sampler** — The component deciding which traces are recorded; Spring Boot samples 10% by
  default [S4].
- **Semantic conventions (semconv)** — Naming rules for meters, tags and span attributes;
  switchable to OpenTelemetry's stable set [S2].
- **Span** — One timed operation inside a trace; created for completed observations when
  Micrometer Tracing is present [S4].
- **StatusAggregator** — The component deriving overall health from individual indicator
  statuses [S1].
- **W3C trace context** — The `traceparent` header standard used to propagate a trace across
  services [S5].

## Focus points

- Endpoint terms (exposure, access, endpoint) are three different things [S1].
- Signal terms (meter, observation, span, trace) describe one pipeline at different stages [S2].
- Transport terms (OTLP, collector, scrape) describe how data leaves the process [S3][S5].

## References

- [S1] Endpoints — https://docs.spring.io/spring-boot/reference/actuator/endpoints.html
- [S2] Observability — https://docs.spring.io/spring-boot/reference/actuator/observability.html
- [S3] Metrics — https://docs.spring.io/spring-boot/reference/actuator/metrics.html
- [S4] Tracing — https://docs.spring.io/spring-boot/reference/actuator/tracing.html
- [S5] OpenTelemetry with Spring Boot — https://spring.io/blog/2025/11/18/opentelemetry-with-spring-boot
- [S9] Observability with Spring Boot 3 — https://spring.io/blog/2022/10/12/observability-with-spring-boot-3/
