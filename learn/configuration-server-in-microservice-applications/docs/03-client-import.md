# Binding a client: `spring.config.import`

The client side is one line of configuration and one architectural decision: does the
service fail when configuration is unavailable, or start without it? [S2]

## What you will be able to do

- Bind a Spring Boot service to a config server with `spring.config.import`.
- Choose between `optional:` and fail-fast, and configure retry deliberately.
- Explain why startup makes several requests, and read the resulting log lines.

> **Why this exists** — Before Spring Boot 2.4 the client used a separate `bootstrap`
> context. The config-data API replaced it, and with it the failure semantics changed:
> whether the server is on the critical path is now expressed in the import prefix [S2].

## The two modes

```properties
# degrade: start with local defaults if the server is down
spring.config.import=optional:configserver:
```

```properties
# fail: startup stops when configuration cannot be fetched
spring.config.import=configserver:http://config.example.com:8888
spring.cloud.config.retry.enabled=true
```

The location inside the import wins over `spring.cloud.config.uri`, and no
`bootstrap.properties` is needed on this path [S2]. Startup resolves the `default` profile
first, then the profiles that this may have activated, which is why several HTTP requests
appear at boot [S2].

## Worked example

```properties
spring.application.name=orders
spring.config.import=configserver:http://localhost:8888
spring.cloud.config.retry.enabled=true
spring.cloud.config.retry.max-attempts=4
```

```bash
# with the server stopped
java -jar orders.jar; echo "exit=$?"
```

```text
exit=1   # IllegalStateException: Could not resolve placeholder / config import failed
```

With the server running, `/actuator/health` includes a config component whose result is
cached for five minutes by default, and can be disabled with
`management.health.config.enabled=false` [S2].

## Trade-offs

| Mode | Use when | Consequence |
|---|---|---|
| `optional:configserver:` | Developer machines, non-critical jobs | Wrong config is possible and silent [S2] |
| `configserver:` | Production services that must not run with defaults | Config outage becomes a startup outage [S2] |
| Legacy bootstrap | Existing pre-2.4 estate | Extra starter, older model, not required with config-data [S2] |
| Discovery-first | Many services, server instances move | Adds discovery as a second dependency [S2] |

## Common mistakes

1. **Enabling retry without fail-fast.** In the bootstrap model retry only engages when
   `spring.cloud.config.fail-fast=true`; on the config-data path omitting `optional:` is the
   equivalent [S2].
2. **Expecting one request at startup.** The two-step load is normal and by design [S2].
3. **Reading a 401 or 500 as "server down".** With multiple URIs, a 401/500 is treated as a
   configuration problem, not an availability problem, and the next URL is not tried [S2].

## Focus points

- The import prefix is the availability contract; choose it per service [S2].
- Retry defaults are six attempts, 1000 ms initial backoff, multiplier 1.1 [S2].
- Config 5.1 replaces Spring Retry with `spring.cloud.config.retry.enabled` [S2].
- Client health is cached five minutes; that cache can hide a recovery [S2].

## References

- [S2] Spring Cloud Config Client — https://docs.spring.io/spring-cloud-config/reference/client.html
- [S12] Spring Cloud Context: Application Context Services — https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html
