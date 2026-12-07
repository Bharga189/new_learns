# Saga + Transactional Outbox — runnable Spring Boot sample

Three services (`policy-service`, `billing-service`, `claims-service`) demonstrating:

- an **orchestrated saga** with a persisted state machine and compensating actions;
- the **transactional outbox** pattern with a **`FOR UPDATE SKIP LOCKED`** relay that is
  safe to run on several instances at once;
- **idempotent consumers** for at-least-once delivery;
- **idempotency keys** on synchronous writes;
- **Resilience4j** retry + circuit breaker on remote calls;
- **PostgreSQL with Flyway migrations** and `ddl-auto: validate` per service.

No broker is required: the outbox relay publishes over HTTP to the subscriber endpoints.
That HTTP fan-out is a stand-in for Kafka — see [Swapping in Kafka](#swapping-in-kafka).

Tests need **no Docker**: they start a real embedded PostgreSQL and run the same Flyway
migrations. Running the services needs a PostgreSQL instance, provided by the included
Compose file or your own.

---

## Architecture

```
                    POST /api/policies
                            |
                            v
                 +-----------------------+
                 |    policy-service     |  :8081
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
                   +------ HTTP events ---+--- relay: SELECT ... FOR UPDATE SKIP LOCKED
```

| Service | Port | Database | Owns | Role |
|---|---|---|---|---|
| `policy-service` | 8081 | `policy_db` | `policies`, `saga_instances`, `outbox_events` | saga orchestrator, outbox relay |
| `billing-service` | 8082 | `billing_db` | `invoices`, `processed_events` | invoice creation + confirmation |
| `claims-service` | 8083 | `claims_db` | `coverages`, `processed_events` | coverage opening + activation |

No service reads another's tables.

---

## Run it

Requires JDK 21+ and PostgreSQL. The quickest database:

```bash
cd saga-outbox-demo
docker compose up -d postgres
```

That creates `policy_db`, `billing_db` and `claims_db` (user `insurance` / `insurance`,
port `5432`). To use your own PostgreSQL, create the three databases and set `DB_URL`,
`DB_USER`, `DB_PASSWORD` per service.

Build and start:

```bash
./mvnw -DskipTests package

# three terminals
java -jar policy-service/target/policy-service-1.0.0-SNAPSHOT.jar
java -jar billing-service/target/billing-service-1.0.0-SNAPSHOT.jar
java -jar claims-service/target/claims-service-1.0.0-SNAPSHOT.jar
```

Defaults are `jdbc:postgresql://localhost:5432/<service>_db`; override per service:

```bash
DB_URL=jdbc:postgresql://db-host:5432/policy_db DB_USER=... DB_PASSWORD=... \
  java -jar policy-service/target/policy-service-1.0.0-SNAPSHOT.jar
```

On startup each service runs its Flyway migrations (`V1__init.sql`) and Hibernate validates
the entities against the resulting schema.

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

### Inspect the data

```bash
docker compose exec postgres psql -U insurance -d policy_db -c \
  "SELECT event_type, status, attempts, last_error FROM outbox_events;"
docker compose exec postgres psql -U insurance -d policy_db -c \
  "SELECT policy_id, state, step, last_error FROM saga_instances;"
```

`attempts` grows while a subscriber is down; failed events stay `PENDING` and are retried.

---

## Multi-instance relay safety

```sql
SELECT * FROM outbox_events
WHERE status = 'PENDING'
ORDER BY created_at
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

`OutboxRelayTest` proves the behaviour: one relay blocks inside the transport while holding
the locks, and a second relay completes immediately with zero events claimed.

For very hot outboxes, the next refinement is a two-phase claim (`PENDING -> IN_FLIGHT` in a
short transaction, then publish) so row locks are not held during slow HTTP calls.

---

## Tests

```bash
./mvnw test
```

Each test class starts its own embedded PostgreSQL (downloaded automatically) and runs the
real Flyway migrations. No Docker required.

| Test | What it proves |
|---|---|
| `PolicySagaTest.happyPathActivatesPolicyAndEnqueuesEvent` | all steps succeed, policy active, `PolicyActivated` in the outbox |
| `PolicySagaTest.failedClaimsCallCompensatesInvoiceAndCancelsPolicy` | claims failure triggers invoice void + coverage cancel, policy cancelled, `PolicyCancelled` enqueued |
| `OutboxRelayTest.secondRelayInstanceSkipsRowsLockedByTheFirst` | `SKIP LOCKED` prevents two relays double-claiming; each event published once |
| `InvoiceIdempotencyTest.repeatedCreateReturnsTheSameInvoice` | replaying invoice creation does not create a second invoice |
| `InvoiceIdempotencyTest.policyActivatedEventConfirmsTheInvoice` | event consumer applies the effect |
| `CoverageEventIdempotencyTest.duplicateDeliveryIsIgnored` | the same event delivered twice is applied once |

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
| Scheduling (separable for tests) | `outbox/OutboxScheduler.java` |
| Transport abstraction (swap for Kafka) | `outbox/EventTransport.java` |
| Idempotent consumer | `billing-service/.../event/InvoiceEventProcessor.java`, `claims-service/.../event/CoverageEventProcessor.java` |
| Idempotency key on writes | `InvoiceService.create()`, `CoverageService.open()` (`policy_id` unique) |
| Retry + circuit breaker | `policy-service/.../client/BillingClient.java`, `ClaimsClient.java` |
| Timeouts | `config/HttpClientConfig.java` |
| Schema ownership | `{service}/src/main/resources/db/migration/V1__init.sql` |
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
- **Delivery is at-least-once.** `HttpEventTransport` stops at the first failing subscriber,
  so the relay retries the whole envelope and an earlier subscriber can see it twice. That
  is why consumers store `eventId` in `processed_events` with a primary key.
- **Compensation is idempotent** and its failures are logged, not thrown. A stranded invoice
  would be reconciled out of band rather than hiding the original error.
- **Ordering is not guaranteed.** `PolicyActivated` and `PolicyCancelled` are independent;
  consumers tolerate unknown types and act only on the ones they know.

---

## Swapping in Kafka

1. Add `spring-kafka` and implement `EventTransport` with a `KafkaTemplate`
   (the relay code does not change).
2. Replace subscriber URLs with a topic name; consumers become `@KafkaListener`s.
3. Use Debezium CDC on `outbox_events` instead of polling if you prefer.
4. Keep `processed_events`: Kafka is at-least-once too.

For production also: a dead-letter queue for repeatedly failing events, backoff between
relay attempts, authentication on `/internal/**`, and contract tests between services.

---

## Deliberate simplifications

- One PostgreSQL user (`insurance`) owns all three databases; production would use a
  separate role per service with no cross-database grants.
- No authentication between services; the `/internal/**` endpoints are trusted.
- The outbox retries every second with no max attempts or DLQ (failed rows stay `PENDING`).
- Invoice/coverage creation relies on a unique constraint for idempotency but does not
  handle the concurrent-insert race explicitly.
- `docker compose` runs a single Postgres; nothing here demonstrates replication or failover.
