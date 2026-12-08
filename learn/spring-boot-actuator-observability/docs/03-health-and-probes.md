# Module 3 — Health, probes, and the lifecycle

Level: L1 Foundation · ~2 hours · Prerequisites: Module 2

## What you will be able to do

- Wire liveness and readiness to different questions, and justify both.
- Predict the HTTP status a given health state produces.
- Explain what happens to both probes during startup and graceful shutdown.

## Why this exists

Liveness answers "should this process be restarted?"; readiness answers "should traffic reach
it?". Spring Boot models both as health groups backed by state indicators — `LivenessState` and
`ReadinessState` [S1]. The documentation is unusually blunt about the consequence: liveness must
not depend on external systems, because a failed liveness probe causes a restart [S1].

> **Why this exists.** A database check copied into liveness turns a 30-second dependency blip
> into a cluster-wide restart loop (analysis). Readiness is where dependency checks belong, and
> even there the docs leave the choice to you: Spring Boot ships readiness with no additional
> health checks [S1].

## Worked example

```yaml
management:
  endpoint:
    health:
      probes:
        enabled: true
        add-additional-paths: true
      show-details: when-authorized
```

```bash
curl -s localhost:8080/actuator/health/liveness
# {"status":"UP"}
curl -s localhost:8080/actuator/health/readiness
# {"status":"UP"}
curl -s -o /dev/null -w '%{http_code}\n' localhost:8080/actuator/health
# 200
```

Status mapping is defined: `DOWN` and `OUT_OF_SERVICE` map to 503, while `UP` and `UNKNOWN`
map to 200 by default [S1]. That mapping is what your probe configuration actually reacts to.

The lifecycle table is the part senior engineers are expected to know [S1]:

| Phase | Liveness | Readiness | HTTP server |
|---|---|---|---|
| Starting | `BROKEN` | `REFUSING_TRAFFIC` | not started |
| Started (context refreshed) | `CORRECT` | `REFUSING_TRAFFIC` | refuses requests |
| Ready | `CORRECT` | `ACCEPTING_TRAFFIC` | accepts requests |
| Graceful shutdown | `CORRECT` | `REFUSING_TRAFFIC` | in-flight requests finish |

`add-additional-paths=true` also publishes the groups as `/livez` and `/readyz` on the main
server port, which is what the docs recommend when the management context is separate [S1].

## Trade-offs

| Approach | Use when | Pros | Cons | Cost |
|---|---|---|---|---|
| `/actuator/health` only | Simple monolith | One endpoint | One signal for two questions | crude |
| Probes on management port | Large estate | Isolation | Blind to app-port breakage [S1] | config |
| `add-additional-paths` | Probes on main port | Exercises the real server [S1] | Needs path allow-listing | config |
| Dependency checks in readiness | Payment/critical paths | Traffic sheds early | Can flap under partial failure (analysis) | tuning |

## Common mistakes

1. Checking the database in the liveness group — the documented anti-pattern that produces
   restart storms [S1].
2. Setting `show-details: always` on a public health endpoint; details are exactly what
   `show-details` gates [S8].
3. Referencing a non-existent indicator in a group and being surprised at startup: groups are
   validated unless `management.endpoint.health.validate-group-membership=false` [S1].

## Focus points

- Liveness: process health only. Readiness: traffic worthiness [S1].
- `DOWN`/`OUT_OF_SERVICE` → 503; `UP`/`UNKNOWN` → 200 [S1].
- During graceful shutdown readiness flips to `REFUSING_TRAFFIC` while in-flight work finishes [S1].

## References

- [S1] Endpoints (health, groups, probes) — https://docs.spring.io/spring-boot/reference/actuator/endpoints.html
- [S8] Health REST API — https://docs.spring.io/spring-boot/api/rest/actuator/health.html
