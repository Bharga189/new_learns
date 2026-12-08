# Module 5 — Observation: instrument once, pay once

Level: L2 Practitioner · ~3 hours · Prerequisites: Module 4

## What you will be able to do

- Instrument a business operation once and get both a metric and a span.
- Keep metric tags low-cardinality by design, using the API's own split.
- Decide between manual observations, annotations and auto-configuration for a given path.

## Why this exists

Before the Observation API, the same operation was instrumented twice: a timer for metrics and
a span for tracing. Two annotations, two naming choices, two ways to drift [S9]. The
Observation API makes one call the source of both, and handlers decide what gets produced [S2].

> **Why this exists.** `lowCardinalityKeyValue` becomes a metric tag; `highCardinalityKeyValue`
> becomes a span attribute only [S2]. The API encodes the cardinality decision, which is the
> single most expensive mistake in metrics (analysis).

## Worked example

```java
@Component
class OrderService {

    private final ObservationRegistry registry;

    OrderService(ObservationRegistry registry) { this.registry = registry; }

    void place(String channel) {
        Observation.createNotStarted("orders.place", registry)
                .lowCardinalityKeyValue("channel", channel)
                .highCardinalityKeyValue("orderId", "A-1024")
                .observe(this::doPlace);
    }

    private void doPlace() { /* business logic */ }
}
```

```bash
curl -s localhost:8080/actuator/metrics/orders.place
# {"name":"orders.place",
#  "measurements":[{"statistic":"COUNT","value":1.0},{"statistic":"TOTAL_TIME","value":0.0042}],
#  "availableTags":[{"tag":"channel","values":["web"]}]}
```

Annotations are available but opt-in: set `management.observations.annotations.enabled=true`
and have `aspectjweaver` on the classpath (it is part of `spring-boot-starter-aspectj`) [S2].

```java
@Observed(name = "orders.cancel")
void cancel(String id) { /* ... */ }
```

Suppress noise without deleting code:

```properties
management.observations.enable.denied.prefix=false
management.observations.conventions=open-telemetry
```

The second property switches to OpenTelemetry's stable semantic conventions — and, the docs
warn, some meter-name customisation properties stop taking effect [S2].

## Trade-offs

| Approach | Use when | Pros | Cons | Cost |
|---|---|---|---|---|
| Manual `Observation` | Critical business paths | Explicit, testable, cardinality visible [S2] | Boilerplate | code |
| `@Observed` | Many similar methods | One line each | Needs AspectJ; duplicates on instrumented code [S2] | dependency |
| Auto-configuration only | HTTP/JDBC/Redis | Free coverage | Blind to your domain vocabulary | none |

## Common mistakes

1. Putting user or order identifiers in `lowCardinalityKeyValue`, which sends them to the
   metric registry (analysis of the documented split [S2]).
2. Annotating controllers that Spring MVC already observes, producing duplicate observations;
   the fix is an `ObservationPredicate` or removing the annotation [S2].
3. Switching to OTel conventions and assuming existing metric-name overrides still apply [S2].

## Focus points

- One observation, two signals; handlers do the translation [S2].
- `lowCardinalityKeyValue` → tags; `highCardinalityKeyValue` → span attributes [S2].
- Annotations need the property plus AspectJ, and duplicate if the target is already observed [S2].

## References

- [S2] Observability — https://docs.spring.io/spring-boot/reference/actuator/observability.html
- [S4] Tracing (handler registration) — https://docs.spring.io/spring-boot/reference/actuator/tracing.html
- [S9] Observability with Spring Boot 3 — https://spring.io/blog/2022/10/12/observability-with-spring-boot-3/
