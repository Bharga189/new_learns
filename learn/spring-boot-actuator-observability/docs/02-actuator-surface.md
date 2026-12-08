# Module 2 — The Actuator surface: exposure, access, and a separate port

Level: L1 Foundation · ~2 hours · Prerequisites: Module 1

## What you will be able to do

- Distinguish **exposure** (reachable) from **access** (permitted operations).
- Design an opt-in endpoint policy instead of an opt-out one.
- Decide when a separate management port helps and when it lies to your probes.

## Why this exists

Two independent controls are easy to confuse, and confusing them is how an admin surface ends
up public. Exposure decides whether an endpoint is reachable over HTTP or JMX; access decides
what an available endpoint allows [S1]. Boot's defaults are asymmetric: exposure is narrow
(`health` only) while access is broad (everything except `shutdown` and `heapdump` is
`unrestricted`) [S1].

> **Why this exists.** A shortest-path deploy exposes `*` so a dashboard works, and never
> revisits it (analysis). The documented opt-in model —
> `management.endpoints.access.default=none` plus per-endpoint `access` — gives least
> privilege by construction [S1].

## Worked example

```properties
management.endpoints.web.exposure.include=health,info,metrics,prometheus
management.endpoints.access.default=none
management.endpoint.health.access=read-only
management.endpoint.metrics.access=read-only
management.endpoint.prometheus.access=read-only
```

```bash
curl -s localhost:8080/actuator/prometheus | head -3
# # HELP jvm_memory_used_bytes The amount of used memory
# # TYPE jvm_memory_used_bytes gauge
# jvm_memory_used_bytes{area="heap",id="G1 Eden Space",} 1.23E8

curl -s -o /dev/null -w '%{http_code}\n' localhost:8080/actuator/env
# 404
```

The `prometheus` endpoint is not available by default and must be exposed [S3]; `env` returns
404 because it is neither exposed nor permitted [S1].

For a public service, isolate the surface entirely:

```properties
management.server.port=9090
```

The docs are explicit about the consequence: with a separate management context the endpoints
do not share the application's web infrastructure, so a probe can succeed even when the main
application cannot accept connections — which is why they recommend making the probe groups
available on the main server port too [S1].

## Trade-offs

| Approach | Use when | Pros | Cons | Cost |
|---|---|---|---|---|
| Default port | Internal-only service | Simplest | Admin and app traffic share auth and network | blur |
| `management.server.port` | Internet-facing | Isolation, network policy per port [S1] | Probes may pass while app is broken [S1] | ops |
| Opt-in access model | Regulated estate | Least privilege by default [S1] | Every new endpoint needs an allow entry | toil |
| Exposure only, no access policy | Prototype | Fast | Broad implied permission [S1] | risk |

## Common mistakes

1. Reading `management.endpoints.web.exposure.include` as a security control. It controls
   reachability, not permission [S1].
2. Exposing `*` and relying on the firewall. Network position is not authorisation (analysis).
3. Moving endpoints to a separate port and believing probes now test the app. They test the
   management context [S1].

## Focus points

- Exposure ≠ access; both are one property away [S1].
- `shutdown` and `heapdump` are the only endpoints not unrestricted by default [S1].
- A separate management port isolates traffic but can mask application failure [S1].

## References

- [S1] Endpoints — Spring Boot Reference — https://docs.spring.io/spring-boot/reference/actuator/endpoints.html
- [S3] Metrics — Spring Boot Reference — https://docs.spring.io/spring-boot/reference/actuator/metrics.html
- [S12] Monitoring and Management over HTTP — https://docs.spring.io/spring-boot/reference/actuator/monitoring.html
