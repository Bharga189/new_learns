# Refresh without redeploy

A central repository changes nothing until running processes read the new value. Refresh is
the bridge: `/actuator/refresh` on one instance, `/monitor` plus Bus for the fleet [S12][S9].

## What you will be able to do

- Expose and call the refresh endpoint, and explain what actually gets rebound.
- Wire a Git webhook to `/monitor` and choose between Bus and the HTTP notifier.
- Recognise the classes of configuration that refresh cannot touch.

> **Why this exists** — Teams adopt a config server expecting "change a value, it applies".
> The documentation is clear that only certain beans and properties can be updated, and that
> a notification path must exist to reach each instance [S12][S9].

## What refresh does

`POST /actuator/refresh` re-fetches configuration, rebinds `@ConfigurationProperties` beans
and clears the refresh-scope cache [S12]. It must be exposed:

```properties
management.endpoints.web.exposure.include=refresh
```

`@RefreshScope` beans are lazy proxies; they are re-created on next use, not at refresh
time [S12]. Two documented exceptions matter:

- Constructor-bound `@ConfigurationProperties`, including Java records, cannot be refreshed
  [S12].
- `HikariDataSource` is in `spring.cloud.refresh.never-refreshable` by default [S12].

For fan-out, a Git webhook reaches `/monitor`, which sends a `RefreshRemoteApplicationEvent`
over Spring Cloud Bus; without Bus, the HTTP notifier posts to each instance's refresh
endpoint through a `DiscoveryClient` [S9].

## Worked example

```bash
# after changing feature.flag in the repository and committing
curl -s -X POST localhost:8081/actuator/refresh
curl -s localhost:8081/flags | jq -r '.flag'
```

Expected: the refresh call returns the changed key name, and the endpoint returns the new
value. No restart, no new image.

For the webhook path, the server needs a provider secret before it will accept anything,
because with no secrets configured every webhook request is rejected [S9]:

```yaml
spring:
  cloud:
    config:
      server:
        monitor:
          github:
            webhook-secret: ${GITHUB_WEBHOOK_SECRET}
```

## Trade-offs

| Mechanism | Scale | Requirement |
|---|---|---|
| Manual refresh per instance | Small | Caller with network access [S12] |
| `/monitor` + Bus | Fleet | Broker on server and clients [S9][S13] |
| `/monitor` + HTTP notifier | Fleet, no broker | Discovery client; endpoint exposed [S9] |
| Restart pods on config change | Any | Downtime or rollout orchestration (analysis) |

## Common mistakes

1. **Deploying record-based config and expecting refresh.** Records are constructor-bound and
   cannot be refreshed [S12].
2. **Enabling `/monitor` without secrets.** With no webhook secrets configured, every webhook
   request is rejected [S9].
3. **Removing a property and refreshing.** Removal does not propagate; only present keys are
   rebound [S12].

## Focus points

- Refresh rebinds `@ConfigurationProperties`; refresh scope re-creates lazy beans [S12].
- Bus is required on both ends for `RefreshRemoteApplicationEvent` delivery [S9].
- The monitor expires a matched repository's refresh interval before notifying [S9].
- Native images cannot use refresh scope; disable it there [S2][S12].

## References

- [S9] Push Notifications and Spring Cloud Bus — https://docs.spring.io/spring-cloud-config/reference/server/push-notifications-and-bus.html
- [S12] Spring Cloud Context: Application Context Services — https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html
- [S13] Spring Cloud Bus introduction — https://docs.spring.io/spring-cloud-bus/reference/
- [S2] Spring Cloud Config Client — https://docs.spring.io/spring-cloud-config/reference/client.html
