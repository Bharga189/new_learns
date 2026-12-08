# Module 7 — Securing and operating the surface

Level: L3 Advanced · ~3 hours · Prerequisites: Modules 2 and 6

## What you will be able to do

- Lock the actuator surface down while keeping probes anonymous.
- Explain why a POST to `loggers` returns 403 under default security.
- Run a 3am level change through `loggers` deliberately, and undo it.

## Why this exists

The actuator surface includes configuration values, bean graphs, thread dumps and log level
control. It is a control plane wearing a JSON content type (analysis). Spring Boot mitigates the
obvious case: with Spring Security on the classpath and no other `SecurityFilterChain`, all
actuators except `/health` are secured by auto-configuration [S1].

> **Why this exists.** Matching helpers exist because hand-written path matchers drift.
> `EndpointRequest.to("endpoint")` matches the endpoint root and all subpaths, effectively
> `/actuator/endpoint/**` [S1].

## Worked example

```java
@Bean
SecurityFilterChain actuatorSecurity(HttpSecurity http) throws Exception {
    return http
        .authorizeHttpRequests(auth -> auth
            .requestMatchers(EndpointRequest.to("health")).permitAll()
            .requestMatchers(EndpointRequest.toAnyEndpoint()).hasRole("ACTUATOR"))
        .build();
}
```

```bash
curl -s -o /dev/null -w '%{http_code}\n' localhost:8080/actuator/health
# 200

curl -s -o /dev/null -w '%{http_code}\n' localhost:8080/actuator/env
# 403

curl -s -o /dev/null -w '%{http_code}\n' -X POST localhost:8080/actuator/loggers/com.acme \
  -H 'Content-Type: application/json' -d '{"configuredLevel":"DEBUG"}'
# 403      <- CSRF is enabled by default [S1]
```

The 403 on the POST is documented: CSRF protection is on by default, so actuator endpoints that
require `POST` — `shutdown` and `loggers` — fail under the default security configuration
unless you handle CSRF for them [S1].

Health details need their own gate:

```yaml
management:
  endpoint:
    health:
      show-details: when-authorized
      group:
        readiness:
          show-details: when-authorized
          roles: ACTUATOR
```

Group-level roles and `show-details` are documented alongside per-group status ordering and
HTTP mappings [S1].

## Trade-offs

| Approach | Use when | Pros | Cons | Cost |
|---|---|---|---|---|
| Network isolation only | Private cluster | No code | Trusts the network as an authorisation model (analysis) | risk |
| Security chain + role | Most services | Explicit, testable [S1] | Needs an ops identity | setup |
| Separate port + mTLS | Regulated | Strong isolation [S1] | More components | infra |
| `show-details: always` | Local dev only | Fast debugging | Leaks component details [S8] | risk |

## Common mistakes

1. Leaving `shutdown` enabled because "we might need it" — by default it is the one endpoint
   whose access is *not* unrestricted, and enabling it re-opens a remote stop button [S1].
2. Treating a 404 as proof of security. It proves the endpoint is absent, not that access is
   controlled (analysis).
3. Turning on `show-details: always` on a public health endpoint and exposing downstream
   component details [S8].

## Focus points

- Boot secures everything but `/health` when Spring Security is present and unconfigured [S1].
- CSRF makes POST endpoints (`loggers`, `shutdown`) return 403 by default [S1].
- `EndpointRequest` matches subpaths, not just exact URLs [S1].

## References

- [S1] Endpoints (security, health details, groups) — https://docs.spring.io/spring-boot/reference/actuator/endpoints.html
- [S8] Health REST API — https://docs.spring.io/spring-boot/api/rest/actuator/health.html
