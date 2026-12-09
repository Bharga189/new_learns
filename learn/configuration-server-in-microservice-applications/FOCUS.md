# Focus points — configuration server in microservice applications

## The 12 things that actually matter

1. Every request is `{application}/{profile}/{label}`; precedence follows Spring Boot's own
   rules, with the last profile winning [S3].
2. Git is the default backend because it gives labelled versions and a review trail [S4].
3. The client binding is `spring.config.import`, and the `optional:` prefix is the
   availability decision [S2].
4. Startup issues more than one request: default profile first, activated profiles second
   [S2].
5. A failed configuration fetch fails startup only if you omitted `optional:` (config-data)
   or set `fail-fast` (bootstrap) [S2].
6. The server keeps a local Git working copy and serves from it when the remote is down
   [S4].
7. Lazy cloning means a bad repository URI may not fail startup unless `cloneOnStart` is set
   [S4].
8. `refreshRate` is in seconds; `0` fetches on every request and a negative value disables
   fetching [S4].
9. `/actuator/refresh` rebinds `@ConfigurationProperties` and re-creates `@RefreshScope`
   beans; records and HikariDataSource do not refresh [S12].
10. `/monitor` needs a provider webhook secret — with none configured it rejects all
    webhook requests [S9].
11. Any authenticated caller can read any application's configuration unless you add a
    per-application authorization policy [S7].
12. `{cipher}` values are decrypted by the server; failures appear as `invalid.<key>` with
    `<n/a>` rather than an error status [S8].

## The 5 traps

| Symptom | Cause | Fix |
|---|---|---|
| Service starts with defaults in production | `optional:` left in the import | Remove the prefix, add retry with fail-fast semantics [S2] |
| Property change never reaches pods | No refresh path, or classes that cannot refresh | Expose refresh, use `@RefreshScope`/mutable properties, wire `/monitor` [S12][S9] |
| Wrong profile's value wins | Comma-separated profile order misunderstood | Put the highest-precedence profile last [S3] |
| Webhook returns 403 | No webhook secret configured for that provider | Set `spring.cloud.config.server.monitor.<provider>.webhook-secret` [S9] |
| One service reads another's secrets | Default authorization allows any application | Add a policy comparing `{application}` to the principal [S7] |

## If you remember only one thing

The config server is an HTTP view over a backend, and the client decides how hard it depends
on it. Everything operational — startup failure, retries, refresh, authorization — follows
from those two sentences, not from the server's feature list [S1][S2].

## 30-second mental model

A configuration CDN with a local copy (analysis): clients ask by application, profile and
label, and get an ordered list of property sources [S3]; the server reads from a Git clone on
disk, so it keeps answering when Git is unreachable [S4]. The analogy breaks on two points: the server decrypts
`{cipher}` values [S8], and the client decides whether a failed fetch is fatal [S2].

## Cheat sheet

| Thing | Value |
|---|---|
| Server port convention | 8888 via `spring.config.name=configserver` [S1] |
| Enable the server | `@EnableConfigServer` + `spring-cloud-config-server` [S1] |
| Client import | `spring.config.import=optional:configserver:` [S2] |
| Fail startup on missing config | omit `optional:` (config-data) or `spring.cloud.config.fail-fast=true` (bootstrap) [S2] |
| Retry | `spring.cloud.config.retry.enabled=true`; defaults 6 attempts, 1000 ms, ×1.1 [S2] |
| Git fetch cadence | `spring.cloud.config.server.git.refreshRate` seconds [S4] |
| Clone at startup | `spring.cloud.config.server.git.cloneOnStart=true` [S4] |
| Git default label | `main`, falling back to `master` [S4] |
| JDBC default label | `master` [S6] |
| Refresh endpoint | `POST /actuator/refresh`, exposure required [S12] |
| Webhook endpoint | `POST /monitor`, needs a provider secret [S9] |
| Server health | `/actuator/health`, probes the repository for app `app` [S10] |
| Client health | `management.health.config.enabled=false` to disable [S2] |
| Encrypt/decrypt | `POST /encrypt`, `POST /decrypt`; store as `{cipher}...` [S8] |
| Vault profile | `spring.profiles.active=vault`, default `127.0.0.1:8200` [S5] |
| KV v2 | `spring.cloud.config.server.vault.kv-version=2` [S5] |
| ConfigMap limit | 1 MiB; env-var values need a pod restart [S15] |
