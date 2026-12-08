# Module 4 — Metrics that survive a dashboard review

Level: L2 Practitioner · ~3 hours · Prerequisites: Modules 1-3

## What you will be able to do

- Choose between pull (Prometheus) and push (OTLP) without changing instrumentation.
- Add common tags and filters that apply to every meter.
- Publish aggregable histograms instead of per-instance percentiles.

## Why this exists

Metrics are cheap to emit and expensive to keep: every distinct tag combination is a series
someone pays to store and query (analysis). Spring Boot gives you the levers — a composite
`MeterRegistry`, `MeterRegistryCustomizer`, `MeterFilter`, and per-meter distribution
properties — and leaves the cardinality decision to you [S3].

> **Why this exists.** A registry is not a chart. The composite `MeterRegistry` holds one member
> per `micrometer-registry-{system}` on the classpath; what leaves the process is decided by
> those members and their exporters [S3].

## Worked example

Inspect a meter and its tag space:

```bash
curl -s 'localhost:8080/actuator/metrics/http.server.requests?tag=outcome:SUCCESS'
# {"name":"http.server.requests",
#  "measurements":[{"statistic":"COUNT","value":42.0},{"statistic":"TOTAL_TIME","value":1.83}],
#  "availableTags":[{"tag":"uri","values":["/api/orders"]},{"tag":"status","values":["200"]}]}
```

Apply tags and SLO buckets declaratively:

```properties
management.metrics.tags.application=${spring.application.name}
management.metrics.distribution.slo.http.server.requests=50ms,200ms,500ms,1s
management.metrics.distribution.percentiles-histogram.jvm.gc.pause=true
```

`percentiles-histogram` publishes a histogram suitable for aggregable percentile
approximations, `percentiles` publishes values computed in-process, and `slo` publishes a
cumulative histogram with buckets you define [S3].

Pull with Prometheus — remember the endpoint is not exposed by default [S3]:

```yaml
# prometheus.yml
scrape_configs:
  - job_name: spring
    metrics_path: /actuator/prometheus
    static_configs: [{targets: ["app:8080"]}]
```

Push with OTLP:

```properties
management.otlp.metrics.export.url=http://collector:4318/v1/metrics
```

Exemplars are supported, and with Micrometer Tracing on the classpath the context provider is
auto-configured; by default only sampled traces are attached, controlled by
`management.tracing.exemplars.include` [S3].

## Trade-offs

| Approach | Use when | Pros | Cons | Cost |
|---|---|---|---|---|
| Prometheus pull | Prometheus/Grafana estate | Standard, cheap [S3] | Scrape config per target [S3] | low |
| OTLP push | One pipeline for all signals | Uniform transport [S3][S5] | Backend must accept OTLP metrics | infra |
| Client percentiles | Single-instance debugging | No backend buckets | Not aggregable across instances [S3] | wrong SLOs |
| SLO buckets / histogram | Cross-instance SLOs | Aggregable [S3] | Bucket count multiplies series | storage |

## Common mistakes

1. Using user input, raw request paths or exception messages as tag values. Each unique value
   is a new series (analysis; the mechanism is dimensional tags [S3]).
2. Publishing both client-side percentiles and histograms "just in case", then wondering why
   the scrape is large [S3].
3. Forgetting that the Prometheus endpoint must be exposed and enabled — scraping a 404 is the
   usual first symptom [S3].

## Focus points

- One composite registry; one member per registry on the classpath [S3].
- `percentiles-histogram` for aggregable SLOs, `percentiles` for in-process values [S3].
- Prometheus is pull and needs `/actuator/prometheus` exposed [S3].

## References

- [S3] Metrics — Spring Boot Reference — https://docs.spring.io/spring-boot/reference/actuator/metrics.html
- [S5] OpenTelemetry with Spring Boot — https://spring.io/blog/2025/11/18/opentelemetry-with-spring-boot
- [S11] Micrometer OTLP registry — https://docs.micrometer.io/micrometer/reference/implementations/otlp.html
