# Learning path — Spring Boot Actuator + observability

Audience: senior engineer / architect. Assumes production experience with Spring Boot; the
path spends its time on decisions, failure modes and migration, not on "what is a bean".

## Prerequisites

- Java 17+ and Spring Boot fundamentals: starters, auto-configuration, property binding.
- You have operated a service in production (deploys, restarts, alerts, on-call).
- HTTP fundamentals: which status code a probe should return, and why it matters [S1].
- Docker for the local OTLP backend in Modules 6 and 8 (optional but recommended).

## Module 1 — The three signals, and where Spring fits [S9]

**Why it matters** — Most teams buy a backend before deciding what they will emit, then
discover the library they chose does not produce what the backend prices. [S9]
**Prerequisites** — none.
**Learn**
- Actuator is the exposure surface; Micrometer is the instrumentation; OTLP is the wire
  protocol — three separable decisions [S1][S3][S5].
- An *observation* is one instrumentation point that yields both a metric and a trace [S2][S9].
- Defaults you inherit silently: only `health` is exposed over HTTP [S1]; trace sampling is
  10% [S4].
**Real-time example** — add the starter and look at what you get for free:

```bash
# start any Spring Boot app with spring-boot-starter-actuator, then:
curl -s localhost:8080/actuator/health
# expected:
# {"status":"UP"}
curl -s -o /dev/null -w '%{http_code}\n' localhost:8080/actuator/metrics
# expected:
# 404      <- not exposed by default [S1]
```

**Approach options**

| Approach | Use when | Pros | Cons | Cost |
|---|---|---|---|---|
| Micrometer API (Spring default) | Always, in Spring | One API, both signals, semconv configurable [S2] | Signals are not OTel-native | none |
| OTel API directly | A library insists | OTel-native | Spring does not export OTel metrics [S2] | rewiring |
| OTel Java agent | Cannot change code | Zero-code | Version coupling, native/AOT pain [S5] | ops risk |

**Build** — Run one app with the actuator starter; record which endpoints are reachable and
which return 404. Acceptance: you can name the property that changed the answer.
**Check yourself**
1. Which of Actuator/Micrometer/OTLP decides where data lands?
2. Why does annotating an already-instrumented controller duplicate observations? [S2]
3. What fraction of requests are traced by default? [S4]
<details><summary>Answers</summary>1. The registry/exporter. 2. Because auto-configuration
already observes it; use an ObservationPredicate or drop the annotation [S2]. 3. 10% [S4].</details>

**Pitfalls** — Assuming "we added Actuator" means "we have observability": the actuator
starter alone exports nothing anywhere (analysis). Assuming OTel starter means OTel metrics:
Spring does not use `SdkMeterProvider` for metrics [S2].

## Module 2 — The Actuator surface: exposure, access, and a separate port [S1]

**Why it matters** — Exposure and access are different controls, and confusing them is how
`env` ends up public. [S1]
**Prerequisites** — Module 1.
**Learn**
- Default exposure over HTTP/JMX is `health` only [S1].
- Access is separate: by default all endpoints except `shutdown` and `heapdump` are
  `unrestricted`; `management.endpoints.access.default=none` flips to opt-in [S1].
- `management.endpoint.<id>.access` takes `none`, `read-only` or `unrestricted` [S1].
- A separate management port isolates the surface from application traffic [S1].
**Real-time example** — expose a small, read-only set and prove the rest is gone:

```properties
management.endpoints.web.exposure.include=health,info,metrics,prometheus
management.endpoints.access.default=none
management.endpoint.health.access=read-only
management.endpoint.metrics.access=read-only
management.endpoint.prometheus.access=read-only
```

```bash
curl -s localhost:8080/actuator/prometheus | head -3
# expected (abridged, illustrative):
# # HELP jvm_memory_used_bytes The amount of used memory
# # TYPE jvm_memory_used_bytes gauge
# jvm_memory_used_bytes{area="heap",...} 1.23E8
curl -s -o /dev/null -w '%{http_code}\n' localhost:8080/actuator/env
# expected: 404   <- not exposed [S1]
```

**Approach options**

| Approach | Use when | Pros | Cons | Cost |
|---|---|---|---|---|
| Default port | Internal-only app | Simplest | Admin surface shares app auth/network | blur |
| `management.server.port` | Anything internet-facing | Isolate, restrict by network policy [S1] | Probes may pass while app is broken [S1] | ops |
| Opt-in (`access.default=none`) | Regulated estates | Least privilege by construction [S1] | Every new endpoint needs an allow entry | toil |

**Build** — Given a public service, write the smallest property set that exposes probes and
metrics only, and justify each line. Acceptance: `env`, `beans`, `configprops` return 404.
**Check yourself**
1. What does `access=read-only` change versus `exposure.include`? [S1]
2. Which two endpoints are *not* unrestricted by default? [S1]
3. Why can a separate management port hide an unhealthy app from a probe? [S1]
<details><summary>Answers</summary>1. Access controls what an available endpoint permits;
exposure controls reachability [S1]. 2. `shutdown` and `heapdump` [S1]. 3. The management
context has its own web infrastructure, so a probe can succeed while the app cannot serve [S1].</details>

**Pitfalls** — Exposing `*` to make a dashboard work (analysis). Forgetting that a separate
port still needs network policy, not just a property (analysis).

## Module 3 — Health, probes, and the lifecycle [S1]

**Why it matters** — Liveness and readiness answer different questions; wiring them wrong
turns a slow dependency into a restart loop. [S1]
**Prerequisites** — Module 2.
**Learn**
- `liveness` and `readiness` are health groups backed by `LivenessStateHealthIndicator` and
  `ReadinessStateHealthIndicator` [S1].
- The docs are explicit: liveness must not depend on external systems, because a failed
  liveness probe triggers a restart [S1].
- Readiness deliberately ships with no extra checks; adding them is your decision [S1].
- `DOWN` and `OUT_OF_SERVICE` map to 503; `UP` and `UNKNOWN` map to 200 by default [S1].
- Startup phase: liveness `BROKEN` → `CORRECT`; readiness `REFUSING_TRAFFIC` →
  `ACCEPTING_TRAFFIC` [S1].
**Real-time example**:

```bash
curl -s localhost:8080/actuator/health/readiness
# expected:
# {"status":"UP"}
curl -s localhost:8080/actuator/health/liveness
# expected:
# {"status":"UP"}
```

```yaml
management:
  endpoint:
    health:
      probes:
        enabled: true
        add-additional-paths: true   # /livez and /readyz on the main port [S1]
      show-details: when-authorized
```

**Approach options**

| Approach | Use when | Pros | Cons | Cost |
|---|---|---|---|---|
| `/actuator/health` only | Simple monolith | One endpoint | One signal for both questions | crude |
| Probes on management port | Large estates | Isolation | Probe blind to app-port breakage [S1] | config |
| `add-additional-paths` | Probes on the main port | Tests the real server [S1] | Needs path allow-listing | config |

**Build** — Add a custom readiness indicator that fails when a downstream is unreachable, and
prove liveness stays `UP`. Acceptance: with the dependency down, readiness returns 503 and
liveness still 200 [S1].
**Check yourself**
1. Which statuses map to 503 by default? [S1]
2. Why must liveness not check the database? [S1]
3. What does `add-additional-paths` give you? [S1]
<details><summary>Answers</summary>1. `DOWN` and `OUT_OF_SERVICE` [S1]. 2. A failed liveness
probe restarts the pod [S1]. 3. `livez`/`readyz` on the main server port [S1].</details>

**Pitfalls** — Putting a database check in liveness (restart storm) [S1]. Turning on
`show-details: always` on a public endpoint: details are what `show-details` gates [S8].

## Module 4 — Metrics that survive a dashboard review [S3]

**Why it matters** — Metrics are cheap to emit and expensive to keep: cardinality is the bill. [S3]
**Prerequisites** — Modules 1-3.
**Learn**
- One composite `MeterRegistry`; one member per `micrometer-registry-{system}` on the
  classpath [S3].
- `MeterRegistryCustomizer` applies common tags before meters register; `management.metrics.tags.*`
  does the same declaratively [S3].
- `MeterFilter` beans are auto-bound; use them to deny or rename meters [S3].
- Histograms are opt-in per meter: `management.metrics.distribution.percentiles-histogram`,
  `...percentiles`, `...slo` [S3].
- Prometheus is pull: `/actuator/prometheus` must be exposed, and is not by default [S3].
**Real-time example**:

```bash
curl -s 'localhost:8080/actuator/metrics/http.server.requests?tag=outcome:SUCCESS' | head -20
# expected (abridged, illustrative):
# {"name":"http.server.requests","measurements":[{"statistic":"COUNT","value":42.0}, ...],
#  "availableTags":[{"tag":"uri","values":["/api/orders"]}, ...]}
```

```properties
# SLO buckets instead of unbounded percentiles [S3]
management.metrics.distribution.slo.http.server.requests=50ms,200ms,500ms,1s
management.metrics.tags.application=${spring.application.name}
```

**Approach options**

| Approach | Use when | Pros | Cons | Cost |
|---|---|---|---|---|
| Prometheus pull | Existing Prometheus estate | Cheap, standard [S3] | Needs scrape config + exposure [S3] | ops |
| OTLP push | One pipeline for 3 signals | Uniform transport [S3][S5] | Backend must accept OTLP metrics | infra |
| Client-side percentiles | Single instance debugging | Simple | Not aggregable across instances [S3] | wrong SLOs |
| Histogram / SLO buckets | Cross-instance SLOs | Aggregable [S3] | Cardinality per bucket | storage |

**Build** — Add one business meter with two low-cardinality tags, then prove its label set
with `/actuator/metrics/{name}`. Acceptance: no tag value comes from user input.
**Check yourself**
1. Which property publishes aggregable percentile approximations? [S3]
2. Where do common tags belong, and why before registration? [S3]
3. Why is Prometheus called pull? [S3]
<details><summary>Answers</summary>1. `percentiles-histogram` [S3]. 2. In a
`MeterRegistryCustomizer`/`MeterFilter` so every meter carries them [S3]. 3. Prometheus
scrapes an endpoint [S3].</details>

**Pitfalls** — User IDs, raw paths or exception messages as tags (cardinality explosion;
analysis). Enabling percentiles and histograms together without understanding the cost [S3].

## Module 5 — Observation: instrument once, pay once [S2][S9]

**Why it matters** — Two instrumentation paths (metrics + tracing) drift; one observation
cannot. [S9]
**Prerequisites** — Module 4.
**Learn**
- Inject `ObservationRegistry`; `Observation.createNotStarted(name, registry).observe(...)` [S2].
- `lowCardinalityKeyValue` is for metric tags; `highCardinalityKeyValue` is for span
  attributes only — the API tells you which is which [S2].
- Annotation support needs `management.observations.annotations.enabled=true` plus
  `aspectjweaver` [S2].
- `management.observations.enable.<prefix>=false` suppresses noisy observations [S2].
- `management.observations.conventions=open-telemetry` switches naming; some meter-name
  customisations stop applying [S2].
**Real-time example**:

```java
@Component
class OrderService {
    private final ObservationRegistry registry;

    OrderService(ObservationRegistry registry) { this.registry = registry; }

    void place(String channel) {
        Observation.createNotStarted("orders.place", registry)
                .lowCardinalityKeyValue("channel", channel)   // -> metric tag [S2]
                .observe(() -> doPlace());
    }
    void doPlace() { /* ... */ }
}
```

```bash
curl -s localhost:8080/actuator/metrics/orders.place
# expected (abridged):
# {"name":"orders.place","measurements":[{"statistic":"COUNT","value":1.0},{"statistic":"TOTAL_TIME","value":0.0042}],
#  "availableTags":[{"tag":"channel","values":["web"]}]}
```

**Approach options**

| Approach | Use when | Pros | Cons | Cost |
|---|---|---|---|---|
| Manual `Observation` | Business-critical paths | Explicit, testable [S2] | Boilerplate | code |
| `@Observed` annotation | Cross-cutting, many methods | One line | Needs AspectJ; duplicates if already instrumented [S2] | dep |
| Rely on auto-configuration | HTTP/JDBC/Redis | Free | Blind to your domain | none |

**Build** — Instrument one use case, then verify it appears as a metric **and** as a span in
the same request. Acceptance: same name in `/actuator/metrics` and in the trace.
**Check yourself**
1. Which key/value method affects metric tags? [S2]
2. What enables `@Observed`? [S2]
3. What breaks when you switch to OTel conventions? [S2]
<details><summary>Answers</summary>1. `lowCardinalityKeyValue` [S2]. 2. The annotations
property plus `aspectjweaver` [S2]. 3. Some meter-name customisation properties [S2].</details>

**Pitfalls** — High-cardinality values in `lowCardinalityKeyValue`, which lands them on
metrics (analysis). Annotating controllers already observed by Spring MVC [S2].

## Module 6 — Tracing: sampling, propagation, and lost context [S4][S5]

**Why it matters** — A trace that stops at a thread boundary looks like a healthy system with
missing work. [S5]
**Prerequisites** — Module 5.
**Learn**
- Default sampling is 10%; `management.tracing.sampling.probability` sets it [S4].
- The OTel sampler is configurable (`always-on`, `trace-id-ratio`, `parent-based-*`), with
  `parent-based-trace-id-ratio` as default [S4].
- Use the auto-configured `RestClient.Builder`/`WebClient.Builder`; a `new` client does not
  propagate [S4][S5].
- `@Async` loses the `ThreadLocal` context; register a `ContextPropagatingTaskDecorator` bean
  and Boot installs it into the `AsyncTaskExecutor` [S5].
- Log correlation comes from MDC `traceId`/`spanId`, overridable via
  `logging.pattern.correlation` [S4].
**Real-time example**:

```properties
management.tracing.sampling.probability=1.0
management.opentelemetry.tracing.export.otlp.endpoint=http://localhost:4318/v1/traces
logging.pattern.correlation=[${spring.application.name:},%X{traceId:-},%X{spanId:-}]
logging.include-application-name=false
```

```bash
curl -s localhost:8080/api/1
# with a trace filter, the response carries the id:
# X-Trace-Id: 0dbe0809731e35081d6db16c2ca0ef91
# and the log line for that request shows:
# 2026-12-08T10:00:00Z INFO [orders,0dbe0809731e35081d6db16c2ca0ef91,8f2a1c3d4e5f] ...
```

**Approach options**

| Approach | Use when | Pros | Cons | Cost |
|---|---|---|---|---|
| Spring OTel starter | New builds on 4.x | First-class, OTLP out [S4][S5] | 4.x only | upgrade |
| Brave + Zipkin starter | Zipkin estate | Stable, simple [S4] | Zipkin-specific | backend |
| OTel agent | Cannot change build | Zero code [S5] | Version coupling, native/AOT issues [S5] | risk |
| OTel community starter | OTel-native org | Broad instrumentation [S14] | Alpha deps; BOM needed on 3.5+ [S14] | care |

**Build** — Make a two-service call and show one trace spanning both, then break it
deliberately by using `new RestClient()` and confirm propagation stops. Acceptance: you can
explain the difference from the trace.
**Check yourself**
1. What is the default sampling probability, and the default OTel sampler? [S4]
2. Why does `@Async` lose the trace id? [S5]
3. Which MDC keys drive the correlation id? [S4]
<details><summary>Answers</summary>1. 10%; `parent-based-trace-id-ratio` [S4]. 2. The context
is in a `ThreadLocal` that does not cross threads [S5]. 3. `traceId` and `spanId` [S4].</details>

**Pitfalls** — Forgetting that disabling baggage removes Brave's MDC ids and kills log
correlation [S4]. Turning sampling to 1.0 in production without a plan (analysis).

## Module 7 — Securing and operating the surface [S1][S5]

**Why it matters** — `/actuator/env` is a credential leak with a nice JSON shape. [S1]
**Prerequisites** — Modules 2 and 6.
**Learn**
- With Spring Security on the classpath and no other `SecurityFilterChain`, Boot secures all
  actuators except `/health` [S1].
- `EndpointRequest.to("endpoint")` matches `/actuator/endpoint/**` [S1].
- CSRF is on by default, so POST endpoints such as `loggers` and `shutdown` return 403 under
  the default security configuration [S1].
- `management.endpoint.health.show-details` gates component details; `when-authorized` plus
  group roles is the production default [S1].
- `loggers` is a runtime control plane: changing a level at 3am is a real capability [S1].
**Real-time example**:

```java
@Bean
SecurityFilterChain actuatorSecurity(HttpSecurity http) throws Exception {
    return http
        .authorizeHttpRequests(auth -> auth
            .requestMatchers(EndpointRequest.to("health")).permitAll()      // probes [S1]
            .requestMatchers(EndpointRequest.toAnyEndpoint()).hasRole("ACTUATOR"))
        .build();
}
```

```bash
curl -s -o /dev/null -w '%{http_code}\n' localhost:8080/actuator/env
# expected: 401 or 403 (secured)   [S1]
curl -s -o /dev/null -w '%{http_code}\n' -X POST localhost:8080/actuator/loggers/com.acme
# expected: 403   <- CSRF is on by default [S1]
```

**Approach options**

| Approach | Use when | Pros | Cons | Cost |
|---|---|---|---|---|
| Network isolation only | Private clusters | No code | Trusts the network too much (analysis) | risk |
| Security chain + role | Most services | Explicit, testable [S1] | Needs an identity for ops | setup |
| Separate port + mTLS | Regulated | Strong isolation [S1] | More moving parts | infra |

**Build** — Lock the surface down, then prove `/actuator/health` still answers without a
token while `/actuator/metrics` does not. Acceptance: both curls in one script.
**Check yourself**
1. Which endpoint is exempt from Boot's default actuator security? [S1]
2. Why does a POST to `loggers` return 403 by default? [S1]
3. What does `show-details: when-authorized` require to be useful? [S1]
<details><summary>Answers</summary>1. `/health` [S1]. 2. CSRF protection is on by default
[S1]. 3. Roles on the health group [S1].</details>

**Pitfalls** — Leaving `shutdown` enabled "for convenience" [S1]. Assuming 404 means secure:
it means absent, which is different from authorised (analysis).

## Module 8 — Architecture: what to adopt, and how to migrate [S5][S7][S13]

**Why it matters** — The library decision is reversible; the property migration and the
support window are not. [S13][S7]
**Prerequisites** — Modules 1-7.
**Learn**
- Three integration paths exist, with different maintenance profiles [S5].
- 4.0 added `spring-boot-starter-opentelemetry`; OTLP trace properties moved to
  `management.opentelemetry.tracing.export.otlp.*` [S4][S5].
- 3.5 documents its own tracing configuration; diff it against 4.x before migrating [S13].
- Logs over OTLP require an appender (`OpenTelemetryAppender` for Logback) plus the SDK
  configured; Boot does not install appenders [S5].
- 3.5.x is out of OSS support per community tracking; commercial support continues [S7].
**Real-time example** — the full local stack, then one command per signal:

```yaml
# compose.yaml
services:
  otel-lgtm:
    image: grafana/otel-lgtm:latest
    ports: ["4318:4318", "3000:3000"]
```

```bash
docker compose up -d
mvn spring-boot:run
curl -s localhost:8080/api/1 | head -1
# in Grafana (localhost:3000): traces, metrics and logs for that request [S5]
```

**Approach options**

| Approach | Use when | Pros | Cons | Cost |
|---|---|---|---|---|
| Starter + direct OTLP | Small estate | Fewest moving parts [S5] | No central sampling/filtering | backend load |
| Starter + Collector | Many services | Central control, vendor switch (analysis) | One more component | ops |
| Stay on Brave/Zipkin | Zipkin estate | No migration [S4] | Diverges from OTel conventions | drift |
| Agent | No build changes | Zero code [S5] | Version coupling [S5] | risk |

**Build** — Write a migration note for a 3.5 service: which properties change, which
dependencies swap, and what the rollback is. Acceptance: another engineer can execute it.
**Check yourself**
1. Which starter do you add on 4.x for Micrometer→OTLP? [S5]
2. What must you install for OTLP logs? [S5]
3. Why diff the 3.5 and 4.x tracing pages? [S13][S4]
<details><summary>Answers</summary>1. `spring-boot-starter-opentelemetry` [S5]. 2. A Logback
(or Log4j2) appender that sends to the OTel API [S5]. 3. Property names moved between the
lines [S13][S4].</details>

**Pitfalls** — Migrating dependencies and properties in the same change (analysis). Treating
community support dates as authoritative without checking spring.io [S7].

## Time budget

| Level | Modules | Hours | Outcome |
|---|---|---|---|
| L0 Orientation | 1 | 1-2 | You can name the three layers and their defaults |
| L1 Foundation | 2-3 | 3-4 | A secured, probe-ready surface |
| L2 Practitioner | 4-5 | 4-6 | Metrics and observations you would defend in review |
| L3 Advanced | 6-7 | 4-6 | Traces that survive threads and services; a locked-down surface |
| L4 Mastery | 8 | 3-4 | A migration and export decision with a rollback |

## Approach chooser

| Approach | Use when | Pros | Cons | Cost |
|---|---|---|---|---|
| Prometheus pull | Prometheus/Grafana already running | Standard, cheap [S3] | Scrape config per target [S3] | low |
| OTLP push | One pipeline for metrics+traces+logs | Uniform, vendor-neutral [S5] | Collector/backend must be sized (analysis) | medium |
| Brave + Zipkin | Zipkin is the backend | Supported, simple [S4] | Not OTel conventions | low |
| Spring OTel starter | Greenfield on 4.x | First-class support [S5] | Requires 4.x | upgrade |
| OTel agent | No code changes allowed | Zero-code [S5] | Version coupling [S5] | high |

## What NOT to learn yet

- Tail sampling, collector pipelines and processor chains — decide *whether* you need a
  collector first (analysis).
- Building custom `MeterRegistry` implementations.
- Dashboard/alert design before you have settled metric names and tags.
- Kubernetes operator internals for the backend.

## Level projects

1. **L1 — Secured surface.** Ship a service whose only reachable endpoints are probes and
   metrics. Definition of done: an `env` request returns 404, probes return 200/503 correctly,
   and a README states why each property is set.
2. **L2 — Business meter.** Instrument one order flow with an observation, add a
   low-cardinality tag, and attach an SLO bucket. Done: metric visible in `/actuator/metrics`
   and `/actuator/prometheus`.
3. **L3 — Cross-service trace.** Two services, one trace, correlated logs, and a deliberate
   `new RestClient()` counter-example documented. Done: trace id appears in both services' logs.
4. **L4 — Migration dossier.** For a 3.5 service: property diff, dependency diff, sampling
   policy, export topology, cost estimate and rollback. Done: reviewed by a second engineer.

## Progress tracker

- [ ] Module 1 — The three signals
- [ ] Module 2 — Exposure and access
- [ ] Module 3 — Health and probes
- [ ] Module 4 — Metrics
- [ ] Module 5 — Observation
- [ ] Module 6 — Tracing
- [ ] Module 7 — Security and operations
- [ ] Module 8 — Architecture and migration

## Gaps

- Default cardinality of the `uri` tag on `http.server.requests` is not documented in the
  pages read (see `SOURCES.md` § Could not verify). Verify against Micrometer conventions
  before designing per-path dashboards.
- No official guidance was found on choosing direct-to-backend versus via-collector; that
  remains an `(analysis)` decision in Module 8.
