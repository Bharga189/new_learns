# Learning path — configuration server in microservice applications

Nine modules over five levels, from "why does this exist" to "should we keep it". Every
module ends with a command you can run and output you can check. Facts come from
`BRIEF.md`; `[S#]` resolves in `SOURCES.md`.

Audience: senior engineer / architect. Time estimates assume hands-on time, not reading.

## Module 1 — What a config server is and where it fits  (L0 Orientation, ~1-2h)

**Why it matters** — You are being asked to add a central configuration service, and the
first decision is whether the problem is configuration *distribution* or configuration
*ownership*; they have different answers. [S11]

**Prerequisites** — none.

**Learn**
- Spring Cloud Config gives server- and client-side support for externalized configuration
  in a distributed system, with one place to manage properties across environments [S11].
- The server is an HTTP API over an `EnvironmentRepository`; it is embeddable in Spring Boot
  with `@EnableConfigServer` and runs on 8888 by convention [S1].
- Default backend is Git, chosen for labellable versions and existing tooling [S4].
- Clients are plain HTTP consumers; the Spring client adds startup binding and refresh
  [S2][S11].
- The alternative in a Kubernetes estate — ConfigMaps — behaves differently on update
  [S15].

**Real-time example** — Start the smallest possible server against a local Git repository.

```bash
# a repository with one file
mkdir -p ~/config-repo && cd ~/config-repo && git init -q
printf 'feature.flag: off\n' > application.yml
git add -A && git commit -qm "initial config"

# server: add spring-cloud-config-server, then
java -jar config-server.jar \
  --spring.cloud.config.server.git.uri=file://$HOME/config-repo \
  --server.port=8888

# ask it for config the way a client would
curl -s localhost:8888/application/default
```

Expected shape of the response (trimmed):

```json
{"name":"application","profiles":["default"],"label":null,
 "propertySources":[{"name":"file:///home/me/config-repo/application.yml",
                     "source":{"feature.flag":"off"}}]}
```

**Approach options**
| Approach | Use when | Pros | Cons | Cost |
|---|---|---|---|---|
| Spring Cloud Config Server | Spring estate, config must be versioned and centralised | One HTTP contract, Git history, labels [S1][S4] | Another service to run and secure | one service + repo |
| Kubernetes ConfigMaps | Everything already runs in Kubernetes | No extra service; native to the platform [S15] | Env-var injection needs a restart; 1 MiB cap [S15] | manifests only |
| Vendor parameter store | Cloud-managed secrets/params are the system of record | Managed availability and audit | Vendor SDK, per-provider limits, lock-in (analysis) | SDK + IAM |

**Build** — Run the server above with a `file:` URI, then `curl -s localhost:8888/application/default | jq -r '.propertySources[0].source["feature.flag"]'`.
Acceptance: it prints `off`.

**Check yourself**
1. What does the server return if you ask for an application that has no files?
   <details>By default it returns an empty environment; `spring.cloud.config.server.accept-empty=false` turns that into a 404 [S3].</details>
2. Which backend does the server use if you configure nothing?
   <details>Git — the default `EnvironmentRepository` implementation [S4].</details>
3. Why does the project recommend 8888 rather than 8080?
   <details>8080 is the Boot default; `spring.config.name=configserver` runs on 8888 and serves a sample repository [S1].</details>

**Pitfalls**
- Using a local `file:` repository in production: the docs call it testing-only [S1].
- Putting binary files in the config repository: the initial clone slows and the server can
  run out of memory [S1].

## Module 2 — The three coordinates: application, profile, label  (L1 Foundation, ~2h)

**Why it matters** — Almost every "wrong value in production" incident in a Config Server
estate is a coordinate mistake, not a server bug. [S3]

**Prerequisites** — Module 1.

**Learn**
- Every request is `/{application}/{profile}/{label}`; the repository resolves files from
  those three values [S3].
- `{application}` maps to `spring.application.name`; `{profile}` maps to
  `spring.profiles.active`, comma-separated [S3].
- Profile precedence is Boot's own: active profiles beat defaults, and the last profile in
  a comma list wins [S3].
- `{label}` is a server-side version selector — for Git, a branch, tag or commit [S2][S4].
- The client's default label is documented as `master`, while the Git backend's default
  label is `main` with a `master` fallback [S2][S4].

**Real-time example** — Three files, one request, visible precedence.

```bash
cd ~/config-repo
printf 'greeting: hello everyone\n'        > application.yml
printf 'greeting: hello orders\n'          > orders.yml
printf 'greeting: hello orders in prod\n'  > orders-prod.yml
git add -A && git commit -qm "three layers"

curl -s localhost:8888/orders/prod | jq -r '.propertySources[].name'
```

Expected order (first wins):

```text
file:///home/me/config-repo/orders-prod.yml
file:///home/me/config-repo/orders.yml
file:///home/me/config-repo/application.yml
```

**Approach options**
| Approach | Use when | Pros | Cons | Cost |
|---|---|---|---|---|
| One file per service | Few services, clear ownership | Easy review, obvious blast radius | Duplication across services | low |
| Shared `application.yml` + overrides | Cross-cutting defaults | One place for common values [S3] | A bad default hits everyone at once | low |
| Comma-separated multi-profile | Region/tenant variations | No file explosion | Last-wins precedence surprises [S3] | low |

**Build** — Add an `orders-prod.yml` value and a `orders.yml` default with the same key;
request `/orders/prod` and `/orders/dev`.
Acceptance: `prod` returns the prod value, `dev` the default — proving per-profile
precedence without editing code.

**Check yourself**
1. Which profile wins in `/orders/dev,prod`?
   <details>`prod` — the last profile in the list wins, as in any Spring Boot app [S3].</details>
2. What is a label for on the client side?
   <details>A version selector; with Git it can be a branch, tag or commit id, useful for rollback [S2].</details>
3. Can you set `spring.main.banner-mode` in the remote repository?
   <details>No — `spring.main.*` is used during application initialisation and cannot come from a remote repository [S3].</details>

**Pitfalls**
- Naming a service `application-orders`: the prefix collides with the reserved shared name
  and resolution breaks [S2].
- Assuming the default label is the same on client and server: client docs say `master`,
  Git backend defaults to `main` and falls back [S2][S4].

## Module 3 — First server and first client import  (L1 Foundation, ~2h)

**Why it matters** — The import line decides whether a config outage is a startup failure
or a silent fallback to defaults, and that is an architecture decision, not a typo. [S2]

**Prerequisites** — Module 2.

**Learn**
- `spring.config.import=optional:configserver:` connects to `http://localhost:8888`;
  dropping `optional:` makes startup fail when the server is unreachable [S2].
- A `bootstrap.properties` is not needed for the config-data import path [S2].
- Startup makes more than one request: first with `default`, then with the activated
  profiles [S2].
- `spring.cloud.config.uri` sets the address; a URL inside the import statement wins over
  it [S2].
- The client contributes a health indicator and caches its result for five minutes by
  default [S2].

**Real-time example** — A client that fails loudly, then retries.

```properties
# application.properties (client)
spring.application.name=orders
spring.config.import=configserver:http://localhost:8888
spring.cloud.config.retry.enabled=true
spring.cloud.config.retry.max-attempts=4
```

```bash
# server stopped
java -jar orders.jar
```

Expected: the application exits with an `IllegalStateException` naming the import, rather
than starting with defaults. With the server running, startup logs show the environment
being located for `orders` and then for its active profiles.

**Approach options**
| Approach | Use when | Pros | Cons | Cost |
|---|---|---|---|---|
| `optional:configserver:` | Local development, graceful degradation acceptable | App starts without a server [S2] | Misconfiguration is silent | low |
| `configserver:` (no prefix) | Production services that must not run with wrong config | Fails fast, retries configurable [S2] | Config outage becomes a deploy outage | low |
| Legacy `bootstrap.yml` | Existing 2.3-era estate | Familiar; supports discovery-first lookup [S2] | Extra dependency, older model; not needed with config-data [S2] | migration |

**Build** — Run the client twice: server down, then server up. Then set
`spring.cloud.config.fail-fast` equivalent (omit `optional:`) and repeat.
Acceptance: with the server down the second run exits non-zero and names the config import;
with the server up it starts and `/actuator/health` reports the config component as UP.

**Check yourself**
1. Why are several requests made at startup?
   <details>Boot first resolves with the `default` profile, which may activate more profiles; those are then fetched in a second request [S2].</details>
2. How do you disable the client health indicator?
   <details>`management.health.config.enabled=false`; its cached result lives five minutes by default [S2].</details>
3. What does `fail-fast` do when using config-data imports?
   <details>The equivalent is simply omitting `optional:`; `spring.cloud.config.fail-fast` is the bootstrap-era flag [S2].</details>

**Pitfalls**
- Leaving `optional:` in production and discovering the missing property when a traffic path
  hits it [S2].
- Configuring retry without fail-fast, so nothing ever retries [S2].

## Module 4 — Repository layout and multiple repositories  (L1 Foundation, ~2h)

**Why it matters** — The layout you choose now determines whether a team can ship config
without touching another team's repository. [S4]

**Prerequisites** — Module 3.

**Learn**
- `search-paths` adds sub-directories; `{application}` and `{profile}` placeholders work in
  search paths and URIs [S4].
- `repos` maps pattern(s) to a different repository — the multi-repo approach [S4].
- Patterns without a profile matcher get `/*` appended automatically [S4].
- `cloneOnStart` turns a lazy failure into a startup failure for the repositories it covers
  [S4].
- A label containing `/` must be written as `(_)` in the URL [S4].

**Real-time example** — Two teams, two repositories, one server.

```yaml
spring:
  cloud:
    config:
      server:
        git:
          uri: https://git.example.com/platform/config-repo.git
          search-paths: '{application}'
          repos:
            billing:
              pattern: billing*
              uri: https://git.example.com/billing/config-repo.git
              clone-on-start: true
```

```bash
curl -s localhost:8888/billing-api/prod | jq -r '.propertySources[].name'
```

Expected: paths come from the billing repository, not the platform one — the pattern
matched before the default repository was consulted.

**Approach options**
| Approach | Use when | Pros | Cons | Cost |
|---|---|---|---|---|
| One repository | Small platform, one team | Simple, atomic changes | No team isolation | low |
| Repository per team via `repos` patterns | Multiple teams own config | Blast radius per team [S4] | Pattern collisions need care | medium |
| Repository per application | Strict isolation | Smallest blast radius | Many repos, duplicated defaults | high |

**Build** — Add a second local repo and route `billing*` to it with a pattern.
Acceptance: `/billing-api/prod` returns a key that exists only in the billing repo, while
`/orders/prod` still resolves from the default repo.

**Check yourself**
1. What does the server append to a pattern that has no profile matcher?
   <details>`/*`, so `local*` matches every profile [S4].</details>
2. Why enable `cloneOnStart` for only some repositories?
   <details>It surfaces a bad URI at startup, but adds startup latency and couples boot to the Git host [S4].</details>
3. How do you request branch `feature/payments`?
   <details>Use `feature(_)payments` in the label position, because `/` would be read as a path separator [S4].</details>

**Pitfalls**
- Overlapping patterns silently sending an application to the wrong repository [S4].
- Assuming a per-repository `cloneOnStart` applies to other repositories; it is per
  definition [S4].

## Module 5 — Refresh without redeploy  (L2 Practitioner, ~3h)

**Why it matters** — A central repository is only useful if a merge reaches running pods
without a rebuild; that gap is where most "we have a config server" estates actually fail.
[S12][S9]

**Prerequisites** — Modules 2-4.

**Learn**
- `POST /actuator/refresh` re-fetches config, rebinds `@ConfigurationProperties` beans and
  clears the refresh-scope cache [S12].
- The endpoint must be exposed via `management.endpoints.web.exposure.include` [S12].
- `@RefreshScope` beans are lazy proxies re-created on next use; data sources such as
  `HikariDataSource` are never refreshed by default [S12].
- Constructor-bound properties and records cannot be refreshed at all [S12].
- `/monitor` plus Spring Cloud Bus fans a Git webhook out to many instances; without Bus the
  HTTP notifier posts to each instance's refresh endpoint via discovery [S9].

**Real-time example** — Change a property, refresh, observe.

```bash
# config repo: change feature.flag, commit
curl -s -X POST localhost:8081/actuator/refresh | jq -r '.[]'
curl -s localhost:8081/flags | jq -r '.flag'
```

Expected: the refresh call returns the changed key (for example `feature.flag`), and the
application endpoint returns the new value without a restart.

**Approach options**
| Approach | Use when | Pros | Cons | Cost |
|---|---|---|---|---|
| Manual `/actuator/refresh` per instance | Few instances, deliberate changes | No broker, easy to audit | Does not scale; needs a caller | low |
| Webhook → `/monitor` → Bus | Many instances, frequent changes | Targeted fan-out [S9] | Broker required; secrets must be configured [S9][S13] | medium |
| Webhook → HTTP notifier | No broker but a discovery client exists | No new infrastructure [S9] | Each instance must expose the endpoint; discovery required [S9] | medium |

**Build** — Add a `@RefreshScope` bean reading `feature.flag`, change the Git value, POST
refresh, and read the value back through an endpoint.
Acceptance: the value changes with no restart, and a *record*-based config object visibly
does **not** change (that is the documented limitation) [S12].

**Check yourself**
1. What must be configured before `/monitor` accepts a GitHub webhook?
   <details>A webhook secret for that provider (`spring.cloud.config.server.monitor.github.webhook-secret`); with no secrets configured, all webhook requests are rejected [S9].</details>
2. Which beans cannot be refreshed?
   <details>Constructor-bound `@ConfigurationProperties`, Java records, and HikariDataSource (never-refreshable by default) [S12].</details>
3. What does the server do to a Bus notification?
   <details>Sends a `RefreshRemoteApplicationEvent` to applications inferred from changed file names, e.g. `foo.properties` targets `foo` [S9].</details>

**Pitfalls**
- Enabling Bus on the server but not on clients: the event has no subscribers [S9].
- Expecting a removed property to disappear after refresh; only existing keys are rebound
  [S12].

## Module 6 — Secrets and access control  (L2 Practitioner, ~2-3h)

**Why it matters** — A config server aggregates every service's configuration, which makes
it the single best target in the estate if authorization is left at the default. [S7]

**Prerequisites** — Module 5.

**Learn**
- Values prefixed `{cipher}` are decrypted server-side before clients receive them [S8].
- `/encrypt` and `/decrypt` are server endpoints intended to be secured and used only by
  authorised operators [S8].
- A value that fails to decrypt is removed and replaced with `invalid.<key> = <n/a>` [S8].
- Basic auth with `spring-boot-starter-security` defaults to user `user` and a random
  password, which the docs explicitly call impractical [S7].
- By default any authenticated caller may read any application's configuration; per-app
  authorization needs a custom policy [S7].
- OAuth2 resource-server support validates JWTs; the client does not obtain tokens
  automatically [S7].

**Real-time example** — Encrypt once, store cipher text, read plaintext through a client.

```bash
# server started with an encryption key
curl -s localhost:8888/encrypt -d 'correct-horse-battery'
# -> 682bc...  (cipher text; yours will differ)

# commit it with the prefix
printf 'db.password: {cipher}682bc...\n' >> ~/config-repo/orders-prod.yml
git -C ~/config-repo commit -qam "encrypted password"

# a client asking through the server gets plaintext
curl -s localhost:8888/orders-prod/default | jq -r '.propertySources[0].source["db.password"]'
```

Expected: the last command prints `correct-horse-battery`; the repository only ever held
cipher text.

**Approach options**
| Approach | Use when | Pros | Cons | Cost |
|---|---|---|---|---|
| `{cipher}` in the config repo | Secrets must live beside config | No extra system; history stays encrypted [S8] | Server holds the key; rotation is manual [S8] | low |
| Vault backend | Existing Vault, dynamic credentials needed | Central secret lifecycle [S5] | Vault becomes a hard dependency | high |
| External secret injection (platform) | Kubernetes-native secrets | No secret in the config server | Two config planes to reason about (analysis) | medium |

**Build** — Encrypt a value, store it as `{cipher}`, fetch through the server, then start a
second server instance with a *different* key.
Acceptance: the second instance returns `invalid.db.password` instead of the plaintext,
demonstrating the failure semantics.

**Check yourself**
1. Where does decryption happen?
   <details>In the server, before the response is sent; the client receives plaintext [S8].</details>
2. What is required to give each application a different encryption key?
   <details>A custom `TextEncryptorLocator`; the default uses one key for everything [S8].</details>
3. Which role can read another service's configuration by default?
   <details>Any authenticated caller — the docs show a custom `SecurityFilterChain` to restrict `{application}` to the principal [S7].</details>

**Pitfalls**
- Quoting `{cipher}` values in `.properties`; quotes prevent decryption [S8].
- Deploying `/encrypt` and `/decrypt` reachable from the same network path as clients [S8].

## Module 7 — Failure modes, health and running it  (L3 Advanced, ~3h)

**Why it matters** — The config server is on the startup path of every service, so its
failure behaviour is your availability model. [S2][S4]

**Prerequisites** — Modules 3-6.

**Learn**
- The server health indicator queries a repository for app `app` on the `default` profile
  and can be extended or disabled [S10].
- Git is cloned lazily; a bad URI can let the server start and only fail on first request
  [S4].
- After a successful clone the local working copy keeps serving while the remote is down
  [S4].
- `refreshRate` is in seconds: `0` fetches on every request, a negative value disables
  fetching [S4].
- Clients can list several server URLs; `multiple-uri-strategy` decides whether the next URL
  is tried on any failure or only on connection failure [S2].

**Real-time example** — Break the Git remote and watch what still works.

```bash
# 1. healthy
curl -s localhost:8888/actuator/health | jq -r '.status'

# 2. point the server at an unreachable repository and restart
java -jar config-server.jar \
  --spring.cloud.config.server.git.uri=https://git.invalid/config.git \
  --spring.cloud.config.server.git.clone-on-start=true
# startup fails fast instead of serving nothing

# 3. without clone-on-start the server starts, then:
curl -s localhost:8888/orders/prod -o /dev/null -w '%{http_code}\n'
# 500
```

Expected: `UP` in step 1; a startup failure in step 2; a 500 on the first request in step 3.

**Approach options**
| Approach | Use when | Pros | Cons | Cost |
|---|---|---|---|---|
| Single server + local cache | Small estate | Simple | One process on the critical path | low |
| Several servers, clients list URLs | Any production estate | Client-side failover [S2] | Stale answers possible across instances (analysis) | medium |
| Server + Git mirror/cache | Git host is remote or rate-limited | Copy survives outages [S4] | Mirror operations | medium |

**Build** — With two server instances on 8888 and 8889, configure a client with both URIs
and stop 8888 before startup; then set `multiple-uri-strategy=connection-timeout-only` and
return a 500 from the first server.
Acceptance: in the first case the client starts using 8889; in the second it fails rather
than silently switching, matching the documented strategy [S2].

**Check yourself**
1. What does the health check actually probe?
   <details>The `EnvironmentRepository`, by default for application `app` on the `default` profile [S10].</details>
2. What does a negative `refreshRate` mean?
   <details>Never fetch updates from the Git remote; the local copy stays as-is [S4].</details>
3. Why is `cloneOnStart` a trade-off rather than a default?
   <details>It catches bad URIs early but couples startup to the Git host's availability and adds latency [S4].</details>

**Pitfalls**
- Monitoring only `/actuator/health` with the indicator disabled: an empty check looks green
  [S10].
- Setting `refreshRate` to a large value and then wondering why a webhook-triggered deploy
  still serves the old commit — though note the monitor expires the repository's refresh
  interval for matched repositories [S4][S9].

## Module 8 — Backends beyond Git: JDBC, Vault, composite  (L3 Advanced, ~3h)

**Why it matters** — Backend choice changes the security model and the failure model more
than it changes the client contract, so it is an architecture decision. [S5][S6]

**Prerequisites** — Module 7.

**Learn**
- JDBC needs `spring-boot-starter-data-jdbc` plus the `jdbc` profile (or a
  `JdbcEnvironmentRepository` bean), and a `PROPERTIES` table with APPLICATION, PROFILE,
  LABEL, KEY, VALUE columns [S6].
- The JDBC default label is `master`, configurable via
  `spring.cloud.config.server.jdbc.defaultLabel` [S6].
- The Vault backend is enabled by the `vault` profile and defaults to `127.0.0.1:8200`,
  backend `secret`, key `application` [S5].
- Clients normally pass a Vault token in `X-Config-Token`; server-side auth needs
  `spring-vault-core` [S5].
- Vault KV v2 requires `spring.cloud.config.server.vault.kv-version=2` [S5].
- Composite repositories let one server consult several backends in order [S5].

**Real-time example** — JDBC in five lines of SQL, then the same client call.

```bash
psql -U config -c "
CREATE TABLE PROPERTIES (
  APPLICATION varchar(128), PROFILE varchar(32), LABEL varchar(64),
  KEY varchar(128), VALUE varchar(512));
INSERT INTO PROPERTIES VALUES ('orders','prod','master','feature.flag','on');"

java -jar config-server.jar --spring.profiles.active=jdbc \
  --spring.datasource.url=jdbc:postgresql://localhost:5432/config

curl -s localhost:8888/orders/prod | jq -r '.propertySources[0].source["feature.flag"]'
# on
```

**Approach options**
| Approach | Use when | Pros | Cons | Cost |
|---|---|---|---|---|
| Git | Default; config is code-reviewed | History, labels, tooling [S4] | Requires Git discipline | low |
| JDBC | Existing database is the system of record | Transactional edits, familiar ops [S6] | No natural review flow; schema is manual [S6] | medium |
| Vault | Secrets need lifecycle management | Leases, audit, dynamic credentials [S5] | Operational complexity; KV v2 config traps [S5] | high |
| Composite | Secrets and config differ in ownership | Each concern keeps its tool [S5] | Ordering and debugging across backends | high |

**Build** — Serve `feature.flag` from JDBC, then add Vault as a composite backend for
`db.password`.
Acceptance: `/orders/prod` contains both keys, with the Vault-sourced value winning if the
same key exists in both — and a request without `X-Config-Token` failing for the Vault part.

**Check yourself**
1. Which column holds the application name in the JDBC schema?
   <details>`APPLICATION` (alongside `PROFILE`, `LABEL`, `KEY`, `VALUE`) [S6].</details>
2. Why does KV v2 need an explicit flag?
   <details>Vault 0.10+ changed the API to require `data/` in the path and wraps secrets in a `data` object; the flag adapts to that [S5].</details>
3. What changes on the client when you switch backends?
   <details>Nothing in the call contract — still application/profile/label over HTTP; only server configuration and auth change [S3][S6].</details>

**Pitfalls**
- Forgetting the `jdbc` profile, so the Git backend silently answers instead [S6].
- Storing a Vault token in the config repository, defeating the purpose of Vault [S5].

## Module 9 — Choosing and migrating a configuration model  (L4 Mastery, ~3h)

**Why it matters** — The expensive mistake is not picking the wrong server; it is running
two configuration planes and having no single answer to "where does this value come
from" (analysis).

**Prerequisites** — Modules 1-8.

**Learn**
- ConfigMaps propagate to volume mounts with delay but not to environment variables, which
  need a pod restart [S15].
- A ConfigMap is capped at 1 MiB and is explicitly for non-confidential data [S15].
- The Spring Cloud 2026.0.0 train is based on Boot 4.2.0 and ships Config 5.1.0; the 2025.0
  train's OSS support ended on 2026-06-30 per community support tracking [S14][S16].
- Native images support the client but not refresh scope; `spring.cloud.refresh.enabled`
  must be false [S2][S12].
- The import prefix and `fail-fast`/retry settings encode the availability contract [S2].

**Real-time example** — Prove a ConfigMap does not update env-var consumers.

```bash
kubectl create configmap orders --from-literal=FEATURE_FLAG=off
kubectl run orders --image=orders:1.0 --env=FEATURE_FLAG --dry-run=client -o yaml | kubectl apply -f -
kubectl patch configmap orders -p '{"data":{"FEATURE_FLAG":"on"}}'
kubectl exec orders -- printenv FEATURE_FLAG   # still off
kubectl delete pod orders && kubectl get pods   # new pod picks up on
```

Expected: the running pod keeps `off`; only a new pod reads `on` — the documented behaviour
for environment-variable consumption [S15].

**Approach options**
| Approach | Use when | Pros | Cons | Cost |
|---|---|---|---|---|
| Config Server as the single plane | Multi-runtime estate, labels/rollback matter | One contract, Git audit, per-app access control [S1][S7] | Extra service and its failure modes | high |
| ConfigMaps + platform secrets | All-in Kubernetes, config is cluster state | No extra service, declarative [S15] | Env-var restarts; 1 MiB cap; no cross-cluster sharing [S15] | low |
| Hybrid: Config Server + Vault | Secrets and config have different owners | Each concern with its native tool [S5] | Two failure domains (analysis) | high |

**Build** — Write a one-page decision record: for a 40-service estate with three runtimes,
two Kubernetes clusters and an audit requirement, state the chosen plane, the startup
failure policy, the refresh path, and what happens when each dependency is down.
Acceptance: every one of those five questions has a one-sentence answer and a named owner.

**Check yourself**
1. Which config value classes cannot be refreshed in a native image?
   <details>None — refresh scope is unsupported in native images; disable it entirely [S2][S12].</details>
2. What ends in June 2027 for Spring Cloud?
   <details>OSS support for the 2025.1 (Oakwood) train ends 2027-07-31; OSS support for 2025.0 already ended 2026-06-30 [S14], and each train's Boot generation is listed officially [S18].</details>
3. When is a config server the wrong answer?
   <details>When the estate is single-cluster Kubernetes and the platform's ConfigMap/Secret lifecycle already provides review, rollout and audit (analysis).</details>

**Pitfalls**
- Migrating to Config Server while leaving half the values in ConfigMaps, with no documented
  precedence between the two planes (analysis).
- Upgrading the train without checking the Boot generation pairing [S18][S14].

## Prerequisites

- Java 21+ and a working Spring Boot application you can restart.
- Git on the command line, plus a local repository you can commit to.
- For Module 7: two free ports for server instances, or containers.
- For Module 8: a database (PostgreSQL or H2) and optionally a Vault dev server
  (`vault server -dev`).
- For Module 9: a Kubernetes cluster (kind/minikube is enough) for the ConfigMap experiment.

## Time budget

| Level | Modules | Hours | Outcome |
|---|---|---|---|
| L0 Orientation | 1 | 1-2 | You can explain what the server does and run one |
| L1 Foundation | 2-4 | 6 | You can lay out a repository and bind a client correctly |
| L2 Practitioner | 5-6 | 5-6 | You can ship a change without redeploy, and secure the values |
| L3 Advanced | 7-8 | 6 | You can operate it and choose a backend deliberately |
| L4 Mastery | 9 | 3 | You can defend the configuration model in an architecture review |

## Approach chooser

| Question | Config Server | ConfigMaps | Managed parameter store |
|---|---|---|---|
| Need Git review/rollback of every value? | Yes [S4] | Via manifests, per object [S15] | Provider-dependent |
| Config shared across clusters/runtimes? | Yes [S1] | No, per cluster [S15] | Usually yes |
| Must update without restart? | Yes, via refresh [S12] | Volume mounts eventually; env vars no [S15] | SDK polling/agent |
| Secrets lifecycle (leases/rotation)? | Only with Vault backend [S5] | Secrets objects, manual rotation | Provider-managed |
| Extra service to operate? | Yes | No | No, but SDK in every app |

## What NOT to learn yet

- Spring Cloud Bus internals (transport configuration, custom events) — until Module 5's
  manual refresh feels limiting [S13].
- Spring Cloud Vault's full authentication matrix — Module 8 only needs token auth to make
  the backend point [S5].
- Discovery-first bootstrap — this course uses explicit URIs; discovery-first adds a second
  moving part before the first one is understood [S2].
- AOT/native-image tuning — know the constraint (no refresh scope), not the build pipeline
  [S2][S12].

## Level projects

**L0 — Run and interrogate.** Start a server against a local repo and fetch three different
coordinate combinations.
Definition of done: you can predict the `propertySources` order before running `curl`.

**L1 — Two-service repository.** Build a repo serving `application.yml`, `orders.yml`,
`orders-prod.yml` and a separate `billing` repository routed by pattern.
Definition of done: `/orders/prod` and `/billing-api/prod` resolve from different
repositories, and a fourth request with a label returns a historical value.

**L2 — Live change.** Change one value in Git, refresh one instance manually, and refresh a
second instance through `/monitor` and Bus.
Definition of done: both instances serve the new value with no restart, and a record-based
config class is shown *not* to update.

**L3 — Failure drill.** Kill the Git remote, restart the server, and document what clients
see with and without `clone-on-start`.
Definition of done: a written runbook section that distinguishes "serving from local copy"
from "cannot serve", with the exact HTTP status observed.

**L4 — Decision record.** One page choosing the configuration plane for a described estate,
including the startup failure policy and the refresh path.
Definition of done: a reviewer can name the trade-off you accepted and the one you rejected.

## Progress tracker

- [ ] Module 1 — What a config server is and where it fits
- [ ] Module 2 — The three coordinates: application, profile, label
- [ ] Module 3 — First server and first client import
- [ ] Module 4 — Repository layout and multiple repositories
- [ ] Module 5 — Refresh without redeploy
- [ ] Module 6 — Secrets and access control
- [ ] Module 7 — Failure modes, health and running it
- [ ] Module 8 — Backends beyond Git: JDBC, Vault, composite
- [ ] Module 9 — Choosing and migrating a configuration model

## Gaps

- The brief has no server-side performance figures, so this path contains no latency or
  throughput claim; any timing you see in the docs is illustrative.
- The exact Config version inside the 2026.0.0 train is unconfirmed, so version statements
  stay at "5.0.x".
- Per-application authorization is shown conceptually (a custom policy) but the path does
  not include a full worked security configuration; the official security page carries the
  sample [S7].
