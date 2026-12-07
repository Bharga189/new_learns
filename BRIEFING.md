# Branch briefing — `microsercices-deep-drive`

One page to get oriented on everything in this repository: what the learning material
covers, what the runnable sample actually proves, what was measured, and what is
deliberately left out.

| Item | Value |
|---|---|
| Branch | `microsercices-deep-drive` (10 commits, pushed to origin) |
| Stack | Java 21, Spring Boot 3.5.16, PostgreSQL, Flyway, Spring Kafka, Resilience4j |
| Learning material | `microservices/` — 3 Markdown guides (~72 KB) + an animated HTML pattern atlas |
| Runnable sample | `saga-outbox-demo/` — 3 services + 2 shared libraries, 8 Maven modules across the three samples, 71 Java files in the saga sample |
| Runnable modulith | `spring-modulith-demo/` — 1 app, 3 modules, boundary test and role checks enforced in CI |
| Runnable security | `security-demo/` — JWT issuer, resource server, and a Spring Cloud Gateway edge: roles/scopes/record rules, `@PreAuthorize`, token relay |
| Verification | `./mvnw test` → **23 tests** in the saga sample, **10** in the modulith sample and **25** in the security sample, 0 failures, no Docker required; CI runs all three on every change |
| Last verified commit | `5353bc3d` |

---

## 1. What this branch is for

Two deliverables that are meant to be read together:

1. **The argument** — when microservices help, when they hurt, how to migrate, and
   which patterns make a distributed system survive failure.
2. **The proof** — a small but honest Spring Boot system where the hard parts (a saga
   with compensation, a transactional outbox, a multi-instance relay, retries with
   backoff, dead letters, Kafka, duplicate delivery) are implemented and run, not just
   described.

The demo deliberately implements patterns **C2 (Saga), C3 (Transactional Outbox) and
C4 (Idempotent Consumer)** from the pattern catalogue, plus D1/D2/D3 (timeout, retry,
circuit breaker) in the synchronous calls. `spring-modulith-demo/` is the other side of the
trade-off: the same domain as one deployable whose module boundaries fail the build when
they are crossed.

---

## 2. The learning material

### `microservices/01-monolith-vs-microservices.md`
Definitions of monolith, modular monolith, distributed monolith and microservice; a
side-by-side comparison; pros/cons of each; the differences that actually bite;
when *not* to split; what Amazon, Netflix, Uber, Shopify and Segment really did; the
same insurance domain written both ways in Spring; a decision checklist.

**Takeaway:** microservices are a trade-off (team independence, fault isolation) paid
for with distributed-systems complexity. Wrong boundaries give you a distributed
monolith, which is worse than either extreme.

### `microservices/02-monolith-to-microservices-migration.md`
Prerequisites, 15 fundamental rules, a decomposition checklist for choosing the first
cut, the seven-phase Strangler Fig flow with rollback at every phase, common migration
failures, the Spring Boot tooling involved, and a definition of done for a migrated
service.

**Takeaway:** migrate one capability at a time behind a façade, never a big-bang
rewrite, and only after the monolith has tests and observability.

### `microservices/03-microservice-design-patterns.md`
The catalogue in six groups — decomposition (A1–A5), communication (B1–B12), data
(C1–C7), resilience (D1–D8), deployment (E1–E6), cross-cutting — each pattern with a
Spring Boot example, real-world usage and pitfalls, plus a selection cheat sheet and
the classic anti-patterns.

**Takeaway:** pick patterns from the failure you actually have. Every pattern in the
catalogue is a cost as well as a benefit.

### `microservices/04-visual-pattern-atlas.html`
A single self-contained page (open it in a browser) that turns the catalogue into animated
visuals: nine live flow diagrams — synchronous vs asynchronous communication, gateway +
discovery + load balancing, saga success and compensation, transactional outbox with relay and
idempotent consumer, circuit-breaker states, CQRS, and retry/backoff through to dead-letter — plus
all 43 patterns with a description, a real production example and the trade-off each one costs.
SMIL/CSS animation, no dependencies, respects `prefers-reduced-motion`. An interactive
problem-to-pattern picker and a six-question self-check run entirely in the page, and a
“Spring code” section walks through a Config Server and a Spring Cloud Gateway with the
annotations, YAML and failure modes explained, a Spring Modulith section compares it
with microservices and a plain monolith, with code, pros and cons, and a role-based
security section layers four Spring Boot approaches — per-service resource servers with
audience validation, method security, gateway token relay and client credentials — with a
comparison table, the pitfalls (role prefix, audience, confused deputy) and test examples.

Reading order: **01 → 02 → 03**, with **04** open beside you as the visual reference.

---

## 3. The runnable sample

### Topology

| Service | Port | Database | Owns |
|---|---|---|---|
| `policy-service` | 8081 (second replica 8091) | `policy_db` | `policies`, `saga_instances`, `outbox_events` |
| `billing-service` | 8082 | `billing_db` | `invoices`, `processed_events` |
| `claims-service` | 8083 | `claims_db` | `coverages`, `processed_events` |

`contracts/` is a shared module of DTOs and event records only — no shared entities, no
shared tables. Each service runs its own Flyway migrations (`V1__init.sql`,
`V2__outbox_backoff_and_dead_letter.sql`) and Hibernate `ddl-auto: validate`.

### The saga

```
create policy → billing: create invoice → claims: open coverage → activate policy
      └──────────── on any failure ──────────→ cancel coverage → void invoice → cancel policy
```

- Orchestration-based: the orchestrator lives in `policy-service` because issuing a
  policy is the policy context's use case. Billing and claims know nothing about the
  flow.
- State machine persisted in `saga_instances` (`STARTED → INVOICED → COVERED →
  COMPLETED`, or `COMPENSATING → FAILED`), exposed via `GET /api/policies/{id}/saga`.
- Synchronous calls never run inside a database transaction; `SagaPersistence` owns
  short local transactions between remote steps.
- Compensation is idempotent and runs in reverse order; a failed compensation is
  logged for reconciliation rather than swallowing the original error.

### The outbox and relay

- The event row is written **in the same transaction** as the state change, so a
  committed policy always has its event and a rolled-back policy emits nothing.
- The relay claims work with
  `SELECT … WHERE status='PENDING' AND next_attempt_at <= now() ORDER BY … LIMIT 20 FOR UPDATE SKIP LOCKED`.
  `FOR UPDATE` stops two instances publishing the same row; `SKIP LOCKED` stops them
  blocking each other.
- Delivery is at-least-once, so consumers deduplicate on `eventId` in
  `processed_events` inside the same transaction as the effect.
- Kafka is the default transport (`outbox.transport: kafka`), keyed by `eventId` so a
  policy's events stay ordered and every consumer group sees every record.
- A broker-free HTTP fan-out remains behind `--outbox.transport=http` for local runs
  without Docker.

### The modular monolith (`spring-modulith-demo/`)

The same policy/billing/claims domain as three modules in one Spring Boot app and one H2
database. `policy` publishes `PolicyActivated` inside its transaction; `billing` (allowed to
use `policy :: api`) issues an invoice after commit and publishes `InvoiceIssued`; `claims`
(uses `policy :: api` and `billing :: events`) opens coverage and records the invoice id.

- `ModularityTests` runs `ApplicationModules.of(...).verify()` on every build. Importing a
  non-exposed type from another module fails with `Violations: Module 'claims' depends on
  non-exposed type ...` — verified by temporarily breaking the boundary and watching CI's
  command (`./mvnw verify`) fail.
- The same test writes C4/PlantUML module docs to `target/spring-modulith-docs/`, uploaded
  as a CI artifact.
- Event publications are recorded in `EVENT_PUBLICATION` (JDBC registry), and outstanding
  publications are replayed on restart — the in-process version of the outbox above.
- The module APIs are guarded with `@PreAuthorize` (`POLICY_AGENT`, `BILLING_CLERK`,
  `CLAIMS_ADJUSTER`). Tokens come from `security-demo/auth-service`; `SecurityConfig` sits in
  the root package because a sub-package would become a fourth module.

### Role-based security (`security-demo/`)

Three Spring Boot services, no Docker and no external IdP: `auth-service` (port 9000) signs
HS256 JWTs with `roles`, `scope`, a custom `region` claim and `aud`; `claims-service`
(port 9101) validates signature, expiry, issuer and audience locally and authorizes with
`@PreAuthorize` in three layers — role, scope, and a record rule in `CoverageAccess`
(own region, `OPEN` to approve, ≤ 50 000 to settle). `/internal/**` accepts only a
client-credentials token with `ROLE_SERVICE` and `SCOPE_coverages.read`, so a user token
cannot reach it. `gateway` (port 9100) is a Spring Cloud Gateway Server WebFlux edge that
authenticates the caller and routes only `/api/coverages/**`, forwarding the caller's own
token so the service still authorizes the real identity.

Verified over real HTTP: anonymous 401; a viewer reads only its own region and gets 403 on
approve; an EU adjuster gets 403 on a US record and on a 60 000 settlement; the service
token succeeds; a token minted for `spring-modulith-demo` gets 401 here. 25 tests cover the
negative cases, including wrong issuer, expired token and a forged signature.

Through the gateway, with all three processes running: no token → 401 at the edge and the
downstream is never called; an adjuster token → 200 with the same token arriving at
claims-service; a viewer's approve → 403 from the service, not the edge; a
`spring-modulith-demo` token → 401 at the edge; `/internal/**` → 404 because it is not
routed. `TokenRelay` is deliberately not on the route: the header is already forwarded, and
the filter only acts when the gateway performed the OAuth2 login itself.

---

## 4. What was measured, not assumed

All runs were against a real PostgreSQL server and real service processes.

| Claim | Evidence |
|---|---|
| Backoff and dead-lettering work end to end | With `claims-service` stopped, one event failed on attempts 1, 2, 4 and 5 on replica A and attempt 3 on replica B, waiting `500 ms → 1500 ms → 13500 ms`, then became `FAILED` with `lastError` "Connection refused". `GET /admin/outbox` reported 1 dead letter. |
| Two replicas share one outbox safely | 41 pending events, batch 20, 500 ms interval: replica A published **21**, replica B **20**, intersection **0**, union **41**, outbox ended `SENT 42 / PENDING 0`. Billing logged zero duplicates. |
| Duplicate Kafka delivery is applied once | `KafkaDuplicateDeliveryTest` publishes the same envelope twice to an embedded broker: invoice `CONFIRMED`, exactly one `processed_events` row, one duplicate log line. |
| The relay is correct, deterministically | `OutboxRelayTest` holds the row locks inside a blocked transport and shows a second relay claiming zero events. |
| `V2` upgrades a live `V1` database | Flyway applied only `V2 - outbox backoff and dead letter` to the existing `policy_db`; the outbox was preserved. |
| The whole suite builds and passes | `./mvnw test` → 23 tests, 0 failures (policy 6, billing 8, claims 5, service-auth 4), on embedded PostgreSQL and embedded Kafka 3.9.2. |
| Internal calls are authenticated in both directions | `InternalApiSecurityTest` (billing, claims) drives MockMvc against the real filter chain: anonymous → 401, token for another service → 401, token signed with another secret → 401, correct audience → 200, public `/api/**` still reaches the handler. `ServiceTokenMinterTest` decodes a minted token and asserts the header a client actually sends. |

Not executed: the **Docker Compose stack**. This environment has no Docker, so the
Compose file (Postgres 17-alpine + single-node KRaft Kafka 3.9.1) is documented but
never started. Every test and demo above ran without it.

---

## 5. Running it

With Docker:

Role-based security needs no Docker at all:

```bash
cd security-demo/auth-service   && ./mvnw spring-boot:run   # :9000, signs tokens
cd security-demo/claims-service && ./mvnw spring-boot:run   # :9101, checks roles
cd security-demo/gateway        && ./mvnw spring-boot:run   # :9100, edge
export TOKEN=$(curl -s localhost:9000/api/login -H 'Content-Type: application/json' \
  -d '{"username":"adjuster","password":"adjuster-password"}' \
  | python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])')
curl -s localhost:9101/api/coverages -H "Authorization: Bearer $TOKEN"
```

The same issuer mints tokens for `spring-modulith-demo` when the request asks for that
audience. Full walkthrough: [`security-demo/README.md`](security-demo/README.md).

With Docker (saga sample):

```bash
cd saga-outbox-demo
docker compose up -d postgres kafka
./mvnw -DskipTests package
java -jar policy-service/target/policy-service-1.0.0-SNAPSHOT.jar
java -jar billing-service/target/billing-service-1.0.0-SNAPSHOT.jar
java -jar claims-service/target/claims-service-1.0.0-SNAPSHOT.jar
curl -s -X POST localhost:8081/api/policies -H 'Content-Type: application/json' \
  -d '{"customerId":"C-100","coverageAmount":1500.00}'
```

Without Docker (as verified here): point `DB_URL` at any PostgreSQL and add
`--outbox.transport=http` to policy, `--events.listener=none` to billing and claims.
Full commands, the failure demo, SQL inspection queries and the two-replica demo are in
[`saga-outbox-demo/README.md`](saga-outbox-demo/README.md).

---

## 6. Deliberate simplifications

These are teaching choices, not oversights — each is a natural next exercise:

- One PostgreSQL role owns all three databases; production would use one role per
  service with no cross-database grants.
- The **saga sample** authenticates its service-to-service calls, but with a shared HS256
  secret each service uses to sign its own token, rather than fetching tokens from an IdP
  or validating an asymmetric key set served over JWKS. `/admin/**` stays an operator
  endpoint on the trusted management network, and the Kafka broker itself accepts any
  producer — broker-level auth (SASL/mTLS) is a separate control from HTTP auth.
- Dead letters are inspectable but replay is a manual SQL `UPDATE` — no replay
  endpoint, no alerting.
- Kafka is a single node; no replication, failover or schema registry is demonstrated.
- The relay holds row locks during the broker round-trip; a two-phase claim
  (`PENDING → IN_FLIGHT`) would be the fix for very hot outboxes.
- Invoice/coverage creation relies on a unique constraint for idempotency without
  explicitly handling the concurrent-insert race.

---

## 7. Repository map

```
microservices/                      learning material
  01-monolith-vs-microservices.md
  02-monolith-to-microservices-migration.md
  03-microservice-design-patterns.md
  README.md                         index + reading order
  04-visual-pattern-atlas.html      animated pattern atlas (self-contained)
  visuals/hero.jpg                  atlas hero illustration
saga-outbox-demo/
  contracts/                        DTOs and event records (shared types only)
  service-auth/                     service tokens: mint for an audience, attach, validate
  policy-service/                   saga orchestrator, outbox, relay, Kafka producer
  billing-service/                  invoice writes + Kafka consumer + dedup
  claims-service/                   coverage writes + Kafka consumer + dedup
  docker-compose.yml                Postgres 17 + Kafka 3.9.1 (KRaft)
  README.md                         run instructions, measured results, test matrix
spring-modulith-demo/               modular monolith: policy/billing/claims modules
  src/main/java/.../policy          publishes PolicyActivated
  src/main/java/.../billing         invoice module, consumes policy :: api
  src/main/java/.../claims          coverage module, consumes policy :: api + billing :: events
  src/main/java/.../SecurityConfig  JWT validation + @PreAuthorize (root package, not a module)
  src/test/java/.../ModularityTests boundary + documentation, fails the build on violations
  src/test/java/.../ApiSecurityTests role matrix: 401, 403, 200 per module
  README.md                         run instructions, flow, security, test matrix
security-demo/                      roles across two services, plus an edge
  auth-service/                     signs JWTs: user login + client credentials
  claims-service/                   resource server: roles, scopes, per-record rules
  gateway/                          Spring Cloud Gateway: edge authn, routes /api/coverages/**
  README.md                         run instructions, walkthrough, test matrix
BRIEFING.md                         this file
```

Commits: `158213f9` guides · `f232bf9f` saga/outbox sample · `65cbe1ea` PostgreSQL +
Flyway + `SKIP LOCKED` · `53c595e6` backoff/DLQ + Kafka · `9a85cec4` CI workflow ·
`9bdd357e` animated atlas with picker and self-check · `5353bc3d` runnable security and
modulith demos.

---

## 8. Glossary

| Term | Meaning here |
|---|---|
| **Saga** | A sequence of local transactions with compensating actions replacing a distributed transaction. |
| **Compensation** | Undoing a completed forward step (void invoice, cancel coverage). |
| **Transactional outbox** | Storing the event in the same DB transaction as the state change, then publishing asynchronously. |
| **Relay** | The loop that reads pending outbox rows and publishes them. |
| **`SKIP LOCKED`** | PostgreSQL row-lock mode letting concurrent relays take disjoint batches instead of blocking. |
| **At-least-once** | Delivery guarantee: every event arrives, but possibly more than once. |
| **Idempotent consumer** | A consumer that produces the same effect for a repeated event, via `processed_events`. |
| **Backoff** | Increasing the delay between retries so a sick dependency is not hammered. |
| **Dead letter** | A `FAILED` outbox row after `max-attempts`, kept for inspection instead of retried forever. |
