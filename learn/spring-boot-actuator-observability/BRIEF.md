# Brief — Spring Boot Actuator + observability

## Scope

Spring Boot 4.2.x observability as documented by the Spring team: the Actuator HTTP surface,
Micrometer metrics, Micrometer Observation, Micrometer Tracing with the OTel or Brave
bridge, and export over OTLP, Prometheus scrape, or Zipkin [S1][S2][S3][S4].

Version: 4.2.x reference docs (current at retrieval). Where 3.5.x differs — chiefly the
tracing property names — the difference is called out, because much of the installed base
runs 3.5 or earlier [S13][S7].

Audience: senior engineers and architects who have run Spring Boot in production and are
deciding what to instrument, what to export, and what to secure.

Non-goals: Kubernetes platform configuration, specific commercial backends (Datadog,
Dynatrace, New Relic…), and dashboard design. Those appear only as decision inputs.

Assumption stated because the topic is ambiguous: "observability" here means the three
signals Spring Boot actually emits — metrics, traces, logs — not a full SRE programme.

## What it is

Spring Boot Actuator is the production-features module that exposes an application's internals
over HTTP or JMX: health, metrics, configuration, log levels, thread dumps [S1]. It is the
*exposure* surface, not the instrumentation itself.

The instrumentation is Micrometer. Spring Boot auto-configures a composite `MeterRegistry`
and adds a registry for every `micrometer-registry-{system}` on the classpath [S3].

Above both sits **Micrometer Observation**: a single API that produces a *metric* and a
*trace* from one instrumentation point [S2][S9]. That single-instrumentation idea is the
architectural core of the whole story [S9].

## Mental model

Think of the application as a building with one wiring closet (Observation), a set of meters
on the wall (Micrometer registries), a ship-to address (exporter/OTLP or Prometheus scrape),
and a lobby directory (Actuator endpoints).

- The **wiring** happens once, in code or via auto-configuration [S2].
- The **meters** are language-level instruments: timers, counters, gauges [S3].
- The **shipping** is a registry plus an exporter; the registry decides push or pull [S3].
- The **lobby** — Actuator — is only a view onto all of it, and by default shows one page:
  `/actuator/health` [S1].

Limits of the analogy: the building's meters keep working when the lobby is closed. Here too,
metrics and traces keep being recorded and exported even if `/actuator` is locked down — a
distinction that matters in security reviews (analysis).

## Core concepts

| Concept | Plain-English meaning | Where you meet it | Source |
|---|---|---|---|
| Endpoint | A named administrative view (`health`, `metrics`, `loggers`…) | `/actuator/{id}` | [S1] |
| Exposure | Whether an endpoint is reachable over HTTP or JMX | `management.endpoints.web.exposure.include` | [S1] |
| Access | What an available endpoint allows: `none`, `read-only`, `unrestricted` | `management.endpoint.<id>.access` | [S1] |
| Health group | A named subset of health indicators | `/actuator/health/{group}` | [S1] |
| Liveness / readiness | Two standard groups with lifecycle-linked states | Kubernetes probes | [S1] |
| MeterRegistry | The composite object meters are registered on | `MeterRegistry` bean | [S3] |
| Observation | One instrumentation that yields metric + trace | `ObservationRegistry` | [S2] |
| Tracer bridge | Adapter from Micrometer Tracing to Brave or OpenTelemetry | `micrometer-tracing-bridge-otel` | [S4][S5] |
| Sampler | Decides which traces are recorded | `management.tracing.sampling.probability` | [S4] |
| Propagation | Carrying trace context across process boundaries | W3C `traceparent`, auto-configured builders | [S4][S5] |
| Baggage | Key/value carried alongside a trace | `Tracer.createBaggageInScope` | [S4] |
| Semconv | Naming rules for meters/tags/attributes | `management.observations.conventions` | [S2] |

## How it works

1. A request arrives. Spring MVC, WebFlux, or a client wraps the handling in an observation
   created by auto-configuration [S3][S4].
2. Observation handlers react to the lifecycle. With Micrometer Tracing on the classpath, a
   `TracingAwareMeterObservationHandler` is registered and creates spans for completed
   observations [S4].
3. Metrics land in the composite `MeterRegistry`, one member per registry on the classpath
   [S3]. `MeterFilter` beans and `MeterRegistryCustomizer` beans modify meters before
   registration [S3].
4. Depending on configuration, metrics are **pulled** (Prometheus scrapes
   `/actuator/prometheus`, which must be exposed) [S3] or **pushed** over OTLP to
   `management.otlp.metrics.export.url` [S3][S11].
5. Traces are sampled by the configured sampler. By default Spring Boot samples only 10% of
   requests, and with OpenTelemetry the default sampler is `parent-based-trace-id-ratio` [S4].
6. Finished spans are exported over OTLP when
   `management.opentelemetry.tracing.export.otlp.endpoint` is set [S4][S5].
7. Logs pick up `traceId`/`spanId` from the MDC and render them through the correlation
   pattern, so a log line can be tied to a trace [S4].

## Ecosystem & alternatives

- **Spring's OTel starter** (`spring-boot-starter-opentelemetry`, introduced with 4.0):
  Micrometer API in, OTLP out, including `micrometer-registry-otlp` and the OTel tracing
  bridge [S5][S4].
- **OTel community starter**: instruments some technologies itself; stable as a project but
  pulls alpha-suffixed dependencies [S5], and on Spring Boot 3.5+ it needs the OTel BOM
  imported [S14].
- **OTel Java agent**: zero code change, bytecode instrumentation, but it must match library
  versions and complicates native images and AOT caches [S5].
- **Brave + Zipkin**: `spring-boot-starter-zipkin` remains a supported first-class path
  [S4]. Choose it when the backend is Zipkin or the estate is already Brave-based (analysis).

## Real-world usage

- Kubernetes deployments wiring `/actuator/health/liveness` and `/actuator/health/readiness`
  to probes; the docs warn that liveness must not depend on external systems [S1].
- Prometheus pull-based estates exposing `/actuator/prometheus` and scraping it [S3].
- OTLP-push estates exporting metrics, traces, and — with an extra appender — logs to one
  collector, as the Spring post demonstrates end to end with the Grafana LGTM image [S5].
- Local development with `spring-boot-docker-compose` and a `compose.yaml` that starts an
  OTLP-capable backend; Boot then configures exporters automatically for the session [S5].

## Strengths & limits

Strengths:

- One instrumentation API for metrics and traces; you do not write the same logic twice [S9].
- Vendor neutrality through OTLP: the protocol, not the library, is the contract [S5].
- Sensible defaults: health only over HTTP, 10% trace sampling, a composite registry
  [S1][S3][S4].
- A deep, documented configuration surface for cardinality, histograms, and SLOs [S3].

Limits (each either sourced or marked analysis):

- Nothing leaves the process until a registry and an exporter are on the classpath; OTel-native
  meters are never bridged, and no log appender is installed for you [S2][S3]. Trace export is
  auto-configured only in combination with Micrometer Tracing [S2].
- Metrics are not collected through OTel's `SdkMeterProvider`; Micrometer is the metrics
  stack, and `MeterProvider` metrics from dependencies are not exported by Spring Boot [S2].
- Logs over OTLP need an appender installed by you; the SDK alone sends nothing [S5].
- Thread switching loses trace context unless a `ContextPropagatingTaskDecorator` is installed
  [S5].
- Creating `RestClient`/`WebClient`/`RestTemplate` with `new` breaks propagation [S4][S5].
- Annotating already-instrumented code produces duplicate observations [S2].
- Switching to OpenTelemetry semantic conventions disables some meter-name customisations [S2].
- 3.5.x is out of OSS support while commercial support continues; treating it as "current" is
  a support risk [S7] (community-maintained dates — verify before relying on them).

## Versions & changes

- 4.0 introduced `spring-boot-starter-opentelemetry` as a first-class starter [S5].
- In 4.x, OTLP trace export is configured under
  `management.opentelemetry.tracing.export.otlp.*` [S4]. 3.5 documents its tracing
  configuration on a separate page, so migration work must diff the two [S13].
- Spring Boot 3.5 improved structured logging, including JSON/ECS nesting and
  `logging.structured.json.stacktrace.*` controls [S6][S10].
- Property renames, not class renames, are the migration hazard between 3.5 and 4.x
  (analysis, verifiable against S13 and S4).

## Prerequisites

- Java and Spring Boot basics: auto-configuration, starters, `application.properties`.
- Having operated a service: deploys, restarts, alerts, on-call.
- HTTP semantics: status codes and what they mean for probes (503 vs 200) [S1].

## Open questions

- The precise default cardinality of the `uri` tag on `http.server.requests` is not stated in
  the pages read; confirm against Micrometer's conventions before designing dashboards.
- Whether `spring-boot-starter-opentelemetry` should be preferred over the Brave/Zipkin path
  for an existing Zipkin estate is an organisational decision, not documented guidance
  [S4][S5].
- Cost implications of 100% sampling versus tail sampling are backend-specific and not
  documented by Spring; excluded from this course's factual claims (analysis).
