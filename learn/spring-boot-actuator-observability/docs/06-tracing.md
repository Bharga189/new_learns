# Module 6 — Tracing: sampling, propagation, and lost context

Level: L3 Advanced · ~3 hours · Prerequisites: Module 5

## What you will be able to do

- Set a sampling policy and explain the default sampler's parent-based behaviour.
- Keep trace context across threads and service boundaries.
- Diagnose "the trace stops here" in three steps.

## Why this exists

A distributed trace is only as good as its weakest propagation hop. Spring Boot configures W3C
propagation out of the box, but two common patterns silently break it: constructing HTTP
clients yourself, and switching threads without propagating context [S4][S5].

> **Why this exists.** Trace context lives in a `ThreadLocal`. `@Async` and executor handoffs
> do not carry it, so spans and log correlation disappear in exactly the code path that is
> hardest to debug [S5].

## Worked example

```properties
management.tracing.sampling.probability=1.0
management.opentelemetry.tracing.export.otlp.endpoint=http://localhost:4318/v1/traces
logging.pattern.correlation=[${spring.application.name:},%X{traceId:-},%X{spanId:-}]
logging.include-application-name=false
```

Spring Boot samples only 10% of requests by default [S4]. With OpenTelemetry the default sampler
is `parent-based-trace-id-ratio`: a child follows its parent's decision, and a root span is
sampled at the configured probability [S4]. The other documented samplers are `always-on`,
`always-off`, `trace-id-ratio`, `parent-based-always-on` and `parent-based-always-off` [S4].

Return the trace id to the caller so support tickets carry it [S5]:

```java
@Component
class TraceIdFilter extends OncePerRequestFilter {

    private final Tracer tracer;
    TraceIdFilter(Tracer tracer) { this.tracer = tracer; }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res,
                                    FilterChain chain) throws IOException, ServletException {
        TraceContext ctx = this.tracer.currentTraceContext().context();
        if (ctx != null) { res.setHeader("X-Trace-Id", ctx.traceId()); }
        chain.doFilter(req, res);
    }
}
```

```bash
curl -si localhost:8080/api/1 | head -3
# HTTP/1.1 200
# X-Trace-Id: 0dbe0809731e35081d6db16c2ca0ef91
# Content-Type: application/json
```

Fix the thread handoff:

```java
@Bean
TaskDecorator contextPropagatingTaskDecorator() {
    return new ContextPropagatingTaskDecorator();
}
```

Spring Boot's auto-configuration installs `TaskDecorator` beans into the `AsyncTaskExecutor`
used by `@Async`, which restores both spans and MDC log correlation [S5].

## Trade-offs

| Approach | Use when | Pros | Cons | Cost |
|---|---|---|---|---|
| Spring OTel starter | 4.x, OTLP backend | First-class support [S5] | 4.x only | upgrade |
| Brave + Zipkin starter | Zipkin estate | Stable, documented [S4] | Zipkin-specific | backend |
| OTel community starter | OTel-native org | Broad instrumentation [S14] | Alpha deps; BOM needed on 3.5+ [S14] | care |
| OTel agent | No build change | Zero-code [S5] | Version coupling; native/AOT friction [S5] | risk |

## Common mistakes

1. `new RestClient()` / `new WebClient()` instead of injecting the auto-configured builder —
   propagation silently stops [S4][S5].
2. Setting `management.tracing.baggage.enabled=false` with Brave; that also stops trace and
   span ids being written to the MDC, disabling log correlation [S4].
3. Raising sampling to 100% for a whole estate to "see everything", without a plan for the
   volume [S4] (cost is backend-specific, analysis).

## Focus points

- Default 10% sampling; default OTel sampler is parent-based [S4].
- Context is a `ThreadLocal`; fix async with `ContextPropagatingTaskDecorator` [S5].
- Correlation ids are MDC `traceId`/`spanId`, overridable with `logging.pattern.correlation` [S4].

## References

- [S4] Tracing — https://docs.spring.io/spring-boot/reference/actuator/tracing.html
- [S5] OpenTelemetry with Spring Boot — https://spring.io/blog/2025/11/18/opentelemetry-with-spring-boot
- [S13] Tracing (3.5 property names) — https://docs.spring.io/spring-boot/3.5/reference/actuator/tracing.html
- [S14] OpenTelemetry Spring Boot starter — https://opentelemetry.io/docs/zero-code/java/spring-boot-starter/declarative-configuration
