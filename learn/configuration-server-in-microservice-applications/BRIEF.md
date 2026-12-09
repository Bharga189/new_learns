# Brief — configuration server in microservice applications

Version researched: Spring Cloud Config 5.1.0 (in Spring Cloud 2026.0.0) | Retrieved: 2026-12-08
Audience: senior engineer / architect

## Scope

"Configuration server" is read as **Spring Cloud Config Server**: a Spring Boot application
that serves external configuration to other services over HTTP. The course covers the
server, its backends (Git, JDBC, Vault, composite), the client contract, refresh, security
and operations, and compares it with not running a config server at all.

Out of scope: a general tour of Spring Cloud (discovery, gateway, circuit breakers), a
deep course on HashiCorp Vault itself, and vendor-specific managed configuration services
beyond the comparison table in the last module.

Assumption stated up front: the estate is Java/Spring Boot. The protocol is plain HTTP and
JSON, so a non-Spring client can consume it, but the client-side features described here
(`spring.config.import`, refresh scope) are Spring-specific [S11].

## What it is

Spring Cloud Config provides server- and client-side support for externalized
configuration in a distributed system, giving one place to manage external properties for
applications across all environments [S11]. The server exposes an HTTP, resource-based API
that returns name-value pairs or equivalent YAML [S1]. It is embeddable in any Spring Boot
application through `@EnableConfigServer`, and like any Boot application it listens on 8080
by default — the project conventionally runs it on 8888, which
`spring.config.name=configserver` sets for you along with a default repository [S1].

The server's default storage backend is Git, chosen because it supports labelled versions
of configuration and is accessible to ordinary tooling [S4]. Alternative
`EnvironmentRepository` implementations (JDBC, Vault, file system, Redis, AWS Parameter
Store, composite) can be plugged in [S3][S6][S5].

## Mental model

A useful analogy (analysis, not a product claim) is a **read-only configuration CDN**: every
service asks with the same three coordinates — application, profile, label — and gets back an
ordered list of property sources. Nothing is pushed into the service's filesystem; the client
merges the returned sources into its `Environment` at startup, and asks again only when a
refresh is triggered [S2][S12].

The analogy has limits. A CDN is stateless and edge-cached; a config server owns a working
copy of a Git repository on disk and keeps serving from that copy when the remote Git host
is down [S4]. And a CDN serves bytes; this server performs decryption and profile
precedence before answering [S3][S8], so "just cache the response" can quietly change what
a client sees.

## Core concepts

| Concept | Plain-English meaning | Where you meet it | [S#] |
|---|---|---|---|
| Environment repository | The backend that knows how to turn application/profile/label into property sources; Git is the default | Server configuration | [S3][S4] |
| `{application}` | Client's `spring.application.name`; selects which files apply | `GET /orders/prod` | [S3] |
| `{profile}` | Active Spring profiles, comma-separated; later profiles win | `GET /orders/prod,eu` | [S3] |
| `{label}` | Version selector for the backend — Git branch, tag or commit | `GET /orders/prod/v2.1.0` | [S2][S4] |
| Property source | One named block of key-values in the returned environment, ordered by precedence | Server JSON response | [S3] |
| `spring.config.import` | Boot mechanism that pulls the Config Server into startup, replacing `bootstrap.yml` | Client `application.properties` | [S2] |
| Bootstrap (legacy) | Older two-context startup path that loads remote config before the app context | `spring-cloud-starter-bootstrap` | [S2] |
| Refresh scope | Lazy-proxy scope whose beans re-initialise on `/actuator/refresh` | `@RefreshScope` beans | [S12] |
| `/monitor` | Webhook receiver that turns a Git push into targeted refresh events | Server + Bus or HTTP notifier | [S9] |
| `{cipher}` | Prefix marking a value the server decrypts before sending | Encrypted values in the repo | [S8] |
| Composite repository | Several backends consulted in one server, in order | `spring.cloud.config.server.composite` | [S5] |

## How it works

1. The server starts with an `EnvironmentRepository` — Git by default — and clones the
   configured repository lazily on the first request unless `cloneOnStart` is set [S4].
2. A client starts and, if the import is present, asks the server for configuration using
   `spring.config.import=optional:configserver:` (default `http://localhost:8888`) [S2].
3. The client asks twice: once for the `default` profile, then again for the profiles that
   the first response activated — so several requests at startup are normal [S2].
4. The server resolves `{application}`, `{profile}` and `{label}` into matching files from
   the repository, builds an ordered list of property sources, and applies profile
   precedence (active profiles beat defaults; the last profile wins) [S3].
5. Any value starting with `{cipher}` is decrypted before the response leaves the server;
   values that fail to decrypt are removed and replaced by an `invalid.<key>` marker [S8].
6. The client merges the returned sources into its `Environment`, where remote sources take
   precedence over local files by default [S12].
7. At runtime, `POST /actuator/refresh` re-fetches configuration and rebinds
   `@ConfigurationProperties`; `@RefreshScope` beans are re-created on next use [S12].
8. To avoid touching every instance, a Git webhook hits `/monitor`, which sends a
   `RefreshRemoteApplicationEvent` over Spring Cloud Bus (or POSTs `/actuator/refresh`
   directly when Bus is absent) [S9].

## Ecosystem & alternatives

- **No config server:** Kubernetes ConfigMaps/Secrets mounted as volumes or injected as
  environment variables. Volume-mounted ConfigMaps are updated eventually; environment
  variables are not updated without a pod restart, and a ConfigMap cannot exceed 1 MiB
  [S15]. This is the strongest alternative for a pure-Kubernetes estate.
- **Consul KV:** Spring Cloud Consul reads configuration from Consul's key/value store
  (`/config` keys) through `spring.config.import=optional:consul:`, with a Config Watch
  that reloads on change [S17]. Comparable when discovery is already Consul; not covered in
  depth here (analysis: adopting it in a Spring estate usually means adopting the Consul
  stack as well).
- **Vault as the backend rather than a separate system:** Spring Cloud Config Server can
  serve from Vault by activating the `vault` profile, with KV v2 support and multiple
  property sources [S5].
- **Managed parameter stores:** AWS Parameter Store is another supported backend family
  alongside the ones documented for the server [S3]. The trade-off is the same as Vault:
  less control over how values reach clients (analysis).
- **JDBC:** config in a relational table when Git review discipline is not available and an
  existing database is the system of record [S6].

## Real-world usage

The pattern that shows up in production estates: one Git repository per platform or per
team, `application.yml` for cross-cutting values and `<service>.yml` per service, profiles
for environment differences, and a label pinned per release for rollback [S3][S4]. Clients
either use discovery-first lookup or a list of server URLs for availability [S2]. Refresh is
wired through a webhook → `/monitor` → Bus path so that a Git merge actually reaches running
pods [S9].

Two operational realities are easy to miss. First, a config server keeps serving from its
local Git working copy when the remote is unreachable, so an outage of the Git host is not
immediately an outage of configuration delivery [S4]. Second, a config server is a startup
dependency: whether a service fails, retries or starts with defaults is a client-side
decision made by the import prefix, `fail-fast` and retry settings [S2].

## Strengths & limits

| Strengths | Limits |
|---|---|
| One protocol for every language; JSON over HTTP [S1] | Client conveniences are Spring-specific [S11] |
| Git backend gives history, review and labels for free [S4] | A Git host outage still degrades the ability to pick up *new* config; only the local copy keeps serving [S4] |
| Encryption at rest with `{cipher}`; plaintext never committed [S8] | The server decrypts, so it holds the key and is a high-value target [S8][S7] |
| Pluggable backends: Git, JDBC, Vault, composite [S4][S6][S5] | Each backend adds its own failure mode and auth story (analysis) |
| Client fail-fast/retry is explicit and configurable [S2] | Default is to start without remote config if `optional:` is used [S2] |
| Refresh without redeploy via refresh scope and Bus [S12][S9] | Many things cannot refresh: constructor-bound properties, records, HikariDataSource [S12] |
| Health endpoints for both server and client [S10][S2] | Authenticated clients can read *any* application's config unless you add per-app authorization [S7] |

## Versions & changes

- Spring Cloud 2026.0.0 (Paddington) is based on Spring Boot 4.2.0 and ships Spring Cloud
  Config 5.1.0 [S16]. The Config project page still advertises 5.0.6, a lag worth knowing
  when you copy version numbers [S11].
- Train-to-Boot mapping for neighbours: 2025.1 (Oakwood) targets Boot 4.0.x and 2025.0
  (Northfields) targets Boot 3.5.x [S18][S14].
- OSS support: 2026.0 to 2027-12-31, 2025.1 to 2027-07-31, and 2025.0 ended 2026-06-30
  (community support tracking; commercial support to 2032-06-30) [S14].
- Retry is the 5.1 behaviour now: turn it on with `spring.cloud.config.retry.enabled=true`;
  Spring Retry is no longer used on the classpath [S2].
- 5.1 also fixes CVE-2026-59435, where the server leaked backend Git and SVN credentials
  through property source names [S16].
- `spring.config.import` has been the default client binding since Spring Boot 2.4; the
  bootstrap path now requires `spring-cloud-starter-bootstrap` [S2].
- The client supports AOT and GraalVM native images since 4.0.0, but refresh scope is not
  supported there — `spring.cloud.refresh.enabled=false` is required [S2][S12].

## Prerequisites

- Java and Spring Boot fundamentals: `Environment`, property source precedence,
  `@ConfigurationProperties`, profiles.
- Ability to run a Spring Boot app and a local Git repository.
- For the Vault module: a running Vault dev server.
- For the Bus module: a broker (Kafka or RabbitMQ) or the HTTP-notifier alternative.

## Open questions

- Actual production latency of a cold clone against a large repository. The documentation
  warns that binary files make the initial clone slow but gives no figures [S1], and no
  official benchmark was found.
- The default-label mismatch between client (`master`) and Git backend (`main` with
  `master` fallback) is documented but unexplained; whether it is intentional compatibility
  or drift is not stated [S2][S4].
- The Config project page and the release announcement disagree on the current version
  (5.0.6 vs 5.1.0) [S11][S16]; the course follows the release train, but a reader comparing
  documentation pages will see both numbers.
