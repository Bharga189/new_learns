# Saga + Transactional Outbox — runnable Spring Boot sample

> For the one-page overview of this sample plus the theory guides, see the
> [branch briefing](../BRIEFING.md).

Three services (`policy-service`, `billing-service`, `claims-service`) demonstrating:

- an **orchestrated saga** with a persisted state machine and compensating actions;
- the **transactional outbox** pattern with a **`FOR UPDATE SKIP LOCKED`** relay that is
  safe to run on several instances at once;
- **retry with exponential backoff** and a **dead-letter state** for events that keep failing;
- **Kafka** as the event transport (with a broker-free HTTP fallback for local runs);
- **idempotent consumers** for at-least-once delivery, including duplicate Kafka records;
- **idempotency keys** on synchronous writes;
- **Resilience4j** retry + circuit breaker on remote calls;
- **service-to-service authentication**: every `/internal/**` call carries a short-lived
  token minted for the service being called;
- **PostgreSQL with Flyway migrations** and `ddl-auto: validate` per service.

---

## Architecture

```
                    POST /api/policies
                            |
                            v
                 +-----------------------+
                 |    policy-service     |  :8081, :8091 (replicas)
                 |  saga orchestrator    |
                 |  policies + outbox    |  policy_db
                 +-----+-----------+-----+
             sync      |           |      sync
         create invoice|           |open coverage
                       v           v
          +------------------+  +-------------------+
          |  billing-service |  |  claims-service   |  :8083
          |  invoices        |  |  coverages        |
          |  processed_events|  |  processed_events |
          +--------^---------+  +---------^---------+
                   |                      |
                   +---- topic policy-events ---+--- relay: SELECT ... FOR UPDATE SKIP LOCKED
```

| Service | Port | Database | Owns | Role |
|---|---|---|---|---|
| `policy-service` | 8081 | `policy_db` | `policies`, `saga_instances`, `outbox_events` | saga orchestrator, outbox relay |
| `billing-service` | 8082 | `billing_db` | `invoices`, `processed_events` | invoice creation + confirmation |
| `claims-service` | 8083 | `claims_db` | `coverages`, `processed_events` | coverage opening + activation |

No service reads another's tables. Every `sync` arrow above carries
`Authorization: Bearer <token>` addressed to the service being called; calls without one
are answered `401`. See [Service-to-service authentication](#service-to-service-authentication).

---

## Run it

Requires JDK 21+ and PostgreSQL; Kafka comes from the Compose file.

```bash
cd saga-outbox-demo
docker compose up -d postgres kafka
```

Postgres creates `policy_db`, `billing_db` and `claims_db` (user `insurance` / `insurance`,
port `5432`); Kafka is a single-node KRaft broker on `localhost:9092` and the
`policy-events` topic is created on first use.

Build and start:

```bash
./mvnw -DskipTests package

# three terminals
java -jar policy-service/target/policy-service-1.0.0-SNAPSHOT.jar
java -jar billing-service/target/billing-service-1.0.0-SNAPSHOT.jar
java -jar claims-service/target/claims-service-1.0.0-SNAPSHOT.jar
```

Defaults: `jdbc:postgresql://localhost:5432/<service>_db` and `localhost:9092`. Override with
`DB_URL`, `DB_USER`, `DB_PASSWORD`, `KAFKA_BOOTSTRAP_SERVERS`, `EVENTS_TOPIC`.

The three services also share `SERVICE_AUTH_SECRET` (the key that signs internal tokens)
and `SERVICE_AUTH_ISSUER`; the built-in defaults work for a local run, and all three
services must be given the same values.

On startup each service runs its Flyway migrations (`V1__init.sql`, `V2__outbox_backoff_and_dead_letter.sql`)
and Hibernate validates the entities against the resulting schema. `V2` upgrades an existing
`V1` database in place — it does not recreate the outbox.

Wait until all three report `UP`:

```bash
curl -s localhost:8081/actuator/health
curl -s localhost:8082/actuator/health
curl -s localhost:8083/actuator/health
```

### Happy path

```bash
curl -s -X POST localhost:8081/api/policies \
  -H 'Content-Type: application/json' \
  -d '{"customerId":"C-100","coverageAmount":1500.00}'
```

```json
{"id":"...","customerId":"C-100","coverageAmount":1500.00,"status":"ACTIVE","createdAt":"..."}
```

The policy is `ACTIVE` because the saga completed. The invoice and coverage are created
synchronously but still `PENDING`; the outbox relay publishes `PolicyActivated` within a
second and both move to `CONFIRMED` / `ACTIVE`. That gap is deliberate eventual consistency.

```bash
ID=<policy id>
curl -s localhost:8081/api/policies/$ID/saga
curl -s localhost:8082/api/invoices/$ID
curl -s localhost:8083/api/coverages/$ID
```

### Failure path (compensation)

Stop `claims-service`, then issue another policy:

```bash
curl -i -s -X POST localhost:8081/api/policies \
  -H 'Content-Type: application/json' \
  -d '{"customerId":"C-201","coverageAmount":800.00}'
```

```
HTTP/1.1 503 Service Unavailable
{"policyId":"...","status":"FAILED","reason":"Connection refused"}
```

The invoice was already created, so the saga compensates:

```bash
curl -s localhost:8081/api/policies/$ID/saga     # state FAILED, step policy.cancelled
curl -s localhost:8081/api/policies/$ID          # status CANCELLED
curl -s localhost:8082/api/invoices/$ID          # status VOID
```

Restart `claims-service` and the pending `PolicyCancelled` outbox row is delivered on the
next relay tick.

### Inspect the outbox

```bash
curl -s localhost:8081/admin/outbox
```

```json
{"counts":[{"status":"PENDING","count":0},{"status":"SENT","count":42},{"status":"FAILED","count":1}],
 "deadLetters":[{"eventId":"2f654a16-...","eventType":"PolicyCancelled","attempts":5,
                 "failedAt":"2026-12-07T07:42:04.436371Z",
                 "lastError":"I/O error on POST request for \"http://localhost:8083/internal/events\": Connection refused"}]}
```

Or from SQL:

```bash
docker compose exec postgres psql -U insurance -d policy_db -c \
  "SELECT event_type, status, attempts, next_attempt_at, failed_at, last_error FROM outbox_events;"
docker compose exec postgres psql -U insurance -d policy_db -c \
  "SELECT policy_id, state, step, last_error FROM saga_instances;"
```

---

## Retry, backoff and dead letters

A failing event is not retried on every tick. Each failure schedules the next attempt:

```yaml
outbox:
  max-attempts: 5
  initial-backoff: 500ms
  backoff-multiplier: 3
  max-backoff: 30s
```

`OutboxEvent.scheduleRetry()` sets `next_attempt_at`, and the claim query only selects rows
where `next_attempt_at <= now()`, so a failing row drops out of the batch instead of
hot-looping. After `max-attempts` the row becomes `FAILED` — the dead-letter state — and the
relay never picks it up again. The row is kept, not deleted, so it can be inspected and
replayed by hand (`UPDATE outbox_events SET status='PENDING', attempts=0,
next_attempt_at=now() WHERE id = ...`).

Real output from a run where `claims-service` was stopped before issuing a policy (attempts
1, 2, 4 and 5 landed on one replica, attempt 3 on the other — both relays share the table):

```
WARN  Outbox 2f654a16-... (PolicyCancelled) delivery failed (attempt 1/5), retrying in 500 ms: ... Connection refused
WARN  Outbox 2f654a16-... (PolicyCancelled) delivery failed (attempt 2/5), retrying in 1500 ms: ... Connection refused
WARN  Outbox 2f654a16-... (PolicyCancelled) delivery failed (attempt 4/5), retrying in 13500 ms: ... Connection refused
ERROR Outbox 2f654a16-... (PolicyCancelled) dead-lettered after 5 attempts: ... Connection refused
```

The cap on backoff matters: with multiplier 3 and no cap, retry 10 would be five days out.
With `max-backoff: 30s` a broken subscriber heals within half a minute once it comes back.

---

## Multi-instance relay safety

```sql
SELECT * FROM outbox_events
WHERE status = 'PENDING' AND next_attempt_at <= now()
ORDER BY next_attempt_at, created_at
LIMIT 20
FOR UPDATE SKIP LOCKED;
```

- `FOR UPDATE` locks the claimed rows until the transaction commits, so **no other instance
  can publish them**.
- `SKIP LOCKED` makes a concurrent instance **ignore the locked rows and take the next
  batch** instead of blocking behind them. Several `policy-service` replicas can therefore
  run the relay without coordination and without double-claiming rows.
- Delivery is still **at-least-once**: a crash after publishing but before commit leaves the
  row `PENDING`, and it is retried. Consumers must keep deduplicating on `eventId`.

### Demonstrated with two replicas

Two `policy-service` instances against one `policy_db`, 41 pending events, relay interval
500ms, batch size 20:

```bash
SERVER_PORT=8081 java -jar policy-service/target/policy-service-1.0.0-SNAPSHOT.jar \
  --outbox.transport=http --outbox.relay-interval-ms=500
SERVER_PORT=8091 java -jar policy-service/target/policy-service-1.0.0-SNAPSHOT.jar \
  --outbox.transport=http --outbox.relay-interval-ms=500
```

```bash
grep -c published replica-a.log replica-b.log   # 21 and 20
# event ids per replica, then:
comm -12 ids-a.txt ids-b.txt | wc -l             # 0  (no event published by both)
cat ids-a.txt ids-b.txt | sort -u | wc -l        # 41 (every event published exactly once)
```

`OutboxRelayTest` proves the same thing deterministically: one relay blocks inside the
transport while holding the locks, and a second relay completes immediately with zero events
claimed.

For very hot outboxes, the next refinement is a two-phase claim (`PENDING -> IN_FLIGHT` in a
short transaction, then publish) so row locks are not held during broker round-trips.

---

## Kafka transport

`KafkaEventTransport` is the default (`outbox.transport: kafka`). The relay hands it an
`EventEnvelope`; it sends with `eventId` as the record key and waits for the broker ack:

```java
kafka.send(props.topic(), envelope.eventId().toString(), envelope)
     .get(10, TimeUnit.SECONDS);
```

- **Key = `eventId`** keeps all events for one entity in one partition, so their order is
  preserved, and gives consumers a per-event dedup key.
- **Blocking on the ack** lets the relay decide `SENT` vs retry honestly. A timeout after the
  broker already persisted the record means the row is sent again — at-least-once.
- **Consumers** are `@KafkaListener`s in their own consumer groups (`billing-service`,
  `claims-service`), so each service sees every record independently.

### Duplicate delivery

Kafka redelivers records: a consumer rebalance, a producer retry after a timeout, or a relay
row sent twice all produce duplicates. Each consumer runs the effect inside one transaction
with an insert into `processed_events`, keyed by `eventId`:

```java
if (processed.existsById(envelope.eventId())) {
    return false;                       // already applied
}
processed.saveAndFlush(new ProcessedEvent(envelope.eventId(), Instant.now()));
invoices.findByPolicyId(event.policyId()).ifPresent(Invoice::confirm);
```

`KafkaDuplicateDeliveryTest` publishes the same envelope twice to `policy-events` against an
embedded broker and asserts: the invoice is `CONFIRMED`, `processed_events` holds exactly one
row, and the listener logged the duplicate once. The primary key is still the backstop for two
consumers racing on the same record — one insert wins, the other rolls back and is acked.

### Running without a broker

The HTTP fan-out is kept as a fallback so the sample (and the replica demo above) runs with
PostgreSQL only:

```bash
java -jar policy-service/target/policy-service-1.0.0-SNAPSHOT.jar --outbox.transport=http
java -jar billing-service/target/billing-service-1.0.0-SNAPSHOT.jar --events.listener=none
java -jar claims-service/target/claims-service-1.0.0-SNAPSHOT.jar --events.listener=none
```

`--events.listener=none` turns the Kafka listeners off; the services then only expose the
`/internal/events` endpoint. HTTP fan-out stops at the first failing subscriber, so an earlier
subscriber can see the same envelope twice — the same at-least-once semantics, same dedup.

---

## Service-to-service authentication

`/internal/**` is not public. The saga's synchronous calls and the HTTP event fan-out carry
a short-lived JWT that says three things:

```json
{
  "iss":   "https://auth.acme.example/saga-demo",
  "sub":   "policy-service",
  "aud":   ["billing-service"],
  "scope": "saga.internal",
  "exp":   "5 minutes after iat"
}
```

| Half | Code | What it does |
|---|---|---|
| Mint + attach | `service-auth/.../ServiceTokenMinter.java` | signs a token for one audience, caches it until 30 s before `exp`, and puts `Authorization: Bearer …` on the request |
| Validate | `service-auth/.../ServiceAuthAutoConfiguration.java` | resource-server chain for `/internal/**`: signature, issuer, audience, `scope` |

The **audience** is what makes this more than a password. Billing and claims hold the same
signing key, so a token minted for one is cryptographically valid at the other — the
`aud` claim is the check that refuses it. Getting the URL of a downstream service does not
hand you a credential for it.

Each client is wrapped once, where it is built:

```java
@Bean
RestClient billingRestClient(@Value("${clients.billing.url}") String baseUrl,
                             @Value("${clients.billing.audience}") String audience,
                             ServiceTokenMinter tokens, RestClient.Builder builder) {
    return tokens.authorized(builder, audience)   // adds the interceptor
            .baseUrl(baseUrl)
            .requestFactory(requestFactory())
            .build();
}
```

Doing it with an interceptor rather than a fixed header is what keeps a long-lived client
working past the token's expiry: every request asks the minter for a current token, and the
minter only signs again when the cached one is about to lapse.

The HTTP fan-out (`--outbox.transport=http`) targets two services, so the header is set per
subscriber and `outbox.subscribers` is keyed by service name:

```yaml
outbox:
  subscribers:
    billing-service: ${BILLING_EVENTS_URL:http://localhost:8082/internal/events}
    claims-service: ${CLAIMS_EVENTS_URL:http://localhost:8083/internal/events}
```

What it looks like when it is wrong:

```bash
curl -i -s localhost:8082/internal/invoices/11111111-1111-1111-1111-111111111111
# HTTP/1.1 401 Unauthorized
# WWW-Authenticate: Bearer error="invalid_token", error_description="Token audience …"
```

The same call from the saga succeeds, because the token on the billing client names
`billing-service` as its audience. `InternalApiSecurityTest` in each service pins this down
without starting a second process.

### What this does not cover

- **Kafka.** Broker records are not signed. Anyone who can produce to `policy-events` can
  forge an event, so the broker needs its own controls (SASL/TLS, ACLs, a private network).
  HTTP auth on `/internal/events` only protects the fallback transport.
- **`/admin/outbox`.** That is an operator endpoint, not service-to-service traffic; here it
  stays open and would sit behind the management network or a VPN in a deployment.
- **`/api/**`.** The customer-facing surface is deliberately left open so the walkthrough
  stays readable; protecting it is the security sample's job.
- **Key management.** One HS256 secret per environment, configured by hand. A real
  deployment rotates keys and serves a JWKS endpoint, or uses mTLS and a service mesh,
  which moves this out of the application entirely.

---

## Tests

```bash
./mvnw test
```

Tests need **no Docker**: each test class starts its own embedded PostgreSQL and runs the real
Flyway migrations; the Kafka tests start an embedded broker in the same JVM.

| Test | What it proves |
|---|---|
| `PolicySagaTest.happyPathActivatesPolicyAndEnqueuesEvent` | all steps succeed, policy active, `PolicyActivated` in the outbox |
| `PolicySagaTest.failedClaimsCallCompensatesInvoiceAndCancelsPolicy` | claims failure triggers invoice void + coverage cancel, policy cancelled, `PolicyCancelled` enqueued |
| `OutboxBackoffDeadLetterTest.failedAttemptIsNotRetriedUntilItsBackoffExpires` | a failed event is parked until `next_attempt_at`; immediate retries claim nothing |
| `OutboxBackoffDeadLetterTest.eventIsDeadLetteredAfterMaxAttemptsAndNeverRetriedAgain` | after `max-attempts` the row is `FAILED` and the relay stops touching it |
| `OutboxRelayTest.secondRelayInstanceSkipsRowsLockedByTheFirst` | `SKIP LOCKED` prevents two relays double-claiming; each event published once |
| `KafkaEventTransportTest.envelopeIsPublishedToTheTopicKeyedByEventId` | the relay's Kafka transport writes the envelope to the topic keyed by `eventId` |
| `KafkaDuplicateDeliveryTest.redeliveredRecordIsAppliedOnce` | the same Kafka record delivered twice is applied once |
| `InvoiceIdempotencyTest.repeatedCreateReturnsTheSameInvoice` | replaying invoice creation does not create a second invoice |
| `InvoiceIdempotencyTest.policyActivatedEventConfirmsTheInvoice` | event consumer applies the effect |
| `CoverageEventIdempotencyTest.duplicateDeliveryIsIgnored` | the same event delivered twice over HTTP is applied once |
| `ServiceTokenMinterTest` (4 cases) | a minted token carries issuer, caller, audience and scope; it is reused until it ages out; the interceptor sends it; a token for another audience is rejected |
| `InternalApiSecurityTest` (billing, 5 cases) | no token → 401, token for claims → 401, token signed with another secret → 401, token for billing → 200, `/api/**` still reaches the handler |
| `InternalApiSecurityTest` (claims, 4 cases) | the same rule from the claims side: a billing token cannot open a coverage |

---

## Where each pattern lives

| Pattern | Code |
|---|---|
| Orchestrated saga | `policy-service/.../saga/PolicySagaOrchestrator.java` |
| Durable saga state | `saga/SagaInstance.java`, `saga/SagaPersistence.java` |
| Compensation | `PolicySagaOrchestrator.compensate()` |
| Transactional outbox | `outbox/OutboxEvent.java`, `SagaPersistence.complete()/fail()` |
| `SKIP LOCKED` batch claim | `outbox/OutboxRepository.lockPendingBatch()` |
| Relay / at-least-once publisher | `outbox/OutboxRelay.java` |
| Exponential backoff | `OutboxRelay.backoffFor()`, `OutboxEvent.scheduleRetry()` |
| Dead-letter queue | `OutboxStatus.FAILED`, `OutboxEvent.deadLetter()`, `OutboxAdminController` |
| Scheduling (separable for tests) | `outbox/OutboxScheduler.java` |
| Transport abstraction | `outbox/EventTransport.java` (Kafka + HTTP implementations) |
| Kafka producer | `outbox/KafkaEventTransport.java` |
| Kafka consumer + dedup | `billing-service/.../event/PolicyEventKafkaListener.java`, `claims-service/.../PolicyEventKafkaListener.java` |
| Idempotent consumer | `InvoiceEventProcessor`, `CoverageEventProcessor`, `processed_events` |
| Idempotency key on writes | `InvoiceService.create()`, `CoverageService.open()` (`policy_id` unique) |
| Service-to-service auth | `service-auth/.../ServiceTokenMinter.java`, `ServiceAuthAutoConfiguration.java` |
| Audience-scoped tokens | `ServiceAudienceValidator.java`, `clients.*.audience` in `policy-service/application.yml` |
| Retry + circuit breaker | `policy-service/.../client/BillingClient.java`, `ClaimsClient.java` |
| Timeouts | `config/HttpClientConfig.java` |
| Schema ownership | `{service}/src/main/resources/db/migration/` (`V1`, `V2`) |
| Tolerant reader / contracts | `contracts/src/main/java/...` |

---

## Design notes

- **Remote calls never run inside a DB transaction.** `SagaPersistence` owns short local
  transactions; the orchestrator calls billing/claims between them.
- **The outbox is written in the same transaction as the state change**, so a committed
  policy always has its event, and a rolled-back policy never emits one.
- **The schema is migration-owned.** `ddl-auto: validate` means a drift between a JPA entity
  and a migration fails the app at startup instead of silently altering production tables.
- **JSON payloads are `text`.** With PostgreSQL, `@Lob` on a `String` maps to a large-object
  OID, which would not match the migration's `text` column.
- **Retry policy is per event, not per batch.** One poison event cannot stall the rows behind
  it once it hits the dead-letter state.
- **Compensation is idempotent** and its failures are logged, not thrown. A stranded invoice
  would be reconciled out of band rather than hiding the original error.
- **Ordering** is per key: all events of one policy share the record key, so a consumer sees
  that policy's events in order.

---

## Deliberate simplifications

- One PostgreSQL user (`insurance`) owns all three databases; production would use a
  separate role per service with no cross-database grants.
- Service tokens are signed by the services themselves with one shared HS256 secret, rather
  than fetched from an authorization server; there is no key rotation, no JWKS and no
  asymmetric key pair.
- `/admin/**` stays open as an operator endpoint, and the Kafka broker accepts any producer:
  broker-level authentication (SASL/mTLS) is a separate control from HTTP auth.
- `/api/**` is not protected; it stands in for the customer-facing API behind an edge.
- Dead letters are surfaced and documented but replay is a manual SQL update — no replay
  endpoint, no alerting.
- Kafka is a single-node KRaft broker in Compose; nothing here demonstrates replication or
  failover, and the producer uses default idempotence settings.
- Invoice/coverage creation relies on a unique constraint for idempotency but does not
  handle the concurrent-insert race explicitly.
- `docker compose` runs a single Postgres; nothing here demonstrates replication or failover.
