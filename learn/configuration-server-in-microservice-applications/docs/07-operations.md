# Failure modes, health and running it

The config server sits on the startup path of every service that depends on it, so its
failure behaviour is part of the availability model. Most of that behaviour is documented
and counter-intuitive [S4][S10].

## What you will be able to do

- Read the server health endpoint and know what it actually probes.
- Predict client behaviour when the Git host is unreachable.
- Design for availability with multiple server URLs and the right strategy.

> **Why this exists** — Two defaults surprise teams: a bad Git URI may not stop the server
> from starting, and a successful clone means the server keeps serving from disk when Git is
> down. Both are deliberate, and both change what monitoring should alert on [S4].

## The failure model

| Event | Server behaviour | Client sees |
|---|---|---|
| Bad Git URI, lazy clone | Starts; fails on first request [S4] | 500 on first fetch, then failed startup if fail-fast [S2] |
| Bad Git URI, `cloneOnStart` | Fails at startup [S4] | No server at all |
| Git host down after clone | Serves from local working copy [S4] | Valid (possibly stale) config |
| Git host back | Next fetch updates the copy [S4] | Fresh config |
| One of several server URLs down | Other URLs answer [S2] | Failover, subject to strategy [S2] |

The server health indicator queries the `EnvironmentRepository` for application `app` on
the `default` profile unless configured otherwise, and can be disabled with
`spring.cloud.config.server.health.enabled=false` [S10].

## Worked example

```bash
curl -s localhost:8888/actuator/health | jq -r '.status'
# UP

java -jar config-server.jar \
  --spring.cloud.config.server.git.uri=https://git.invalid/config.git \
  --spring.cloud.config.server.git.clone-on-start=true
# startup fails: cannot clone the repository

curl -s localhost:8888/orders/prod -o /dev/null -w '%{http_code}\n'
# 500 when the clone is lazy and the URI is wrong
```

For a client with two URLs:

```properties
spring.cloud.config.uri=http://config-a:8888,http://config-b:8888
spring.cloud.config.multiple-uri-strategy=connection-timeout-only
```

With `connection-timeout-only`, a 401 or 500 from the first server is not retried against
the second — a deliberate distinction between unavailability and misconfiguration [S2].

## Trade-offs

| Availability approach | Strength | Weakness |
|---|---|---|
| Multiple server URLs | Client-side failover without extra infrastructure [S2] | Requires every client to list them |
| `cloneOnStart` | Catches bad URIs immediately [S4] | Startup depends on the Git host |
| `refreshRate` tuned higher | Fewer fetches under load [S4] | Staler answers between fetches |
| Monitor + Bus | Targeted refresh after a merge [S9] | Broker becomes another dependency |

## Common mistakes

1. **Alerting on `/actuator/health` after disabling the indicator.** A disabled check looks
   healthy while the backend is broken [S10].
2. **Using `always` URI strategy in production and calling it failover.** It also retries on
   4xx/5xx, which can mask a permissions problem as an availability problem [S2].
3. **Assuming a restart is needed to pick up a new commit after an outage.** With a positive
   `refreshRate`, the next fetch updates the local copy [S4].

## Focus points

- Lazy cloning means an unreachable Git host is not necessarily a startup failure [S4].
- The local working copy is the server's cache during a Git outage [S4].
- Health probes the repository, not the HTTP surface alone [S10].
- `multiple-uri-strategy` chooses between "try anything" and "only on connection failure" [S2].

## References

- [S2] Spring Cloud Config Client — https://docs.spring.io/spring-cloud-config/reference/client.html
- [S4] Git Backend — https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/git-backend.html
- [S9] Push Notifications and Spring Cloud Bus — https://docs.spring.io/spring-cloud-config/reference/server/push-notifications-and-bus.html
- [S10] Health Indicator — https://docs.spring.io/spring-cloud-config/reference/server/health-indicator.html
