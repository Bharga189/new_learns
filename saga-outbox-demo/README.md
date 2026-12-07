# Saga + Transactional Outbox — runnable Spring Boot sample

Three services (`policy-service`, `billing-service`, `claims-service`) demonstrating:

- an **orchestrated saga** with a persisted state machine and compensating actions;
- the **transactional outbox** pattern for reliable event publication;
- **idempotent consumers** for at-least-once delivery;
- **idempotency keys** on synchronous writes;
- **Resilience4j** retry + circuit breaker on remote calls;
- **tolerant readers** and event versioning through a shared contracts module.

Everything runs on H2 in memory. There is **no broker and no Docker required**: the outbox relay publishes over HTTP to the two subscriber endpoints. That HTTP fan-out is a stand-in for Kafka — see [Swapping in Kafka](#swapping-in-kafka).

---

## Architecture

```
                    POST /api/policies
                            |
                            v
                 +-----------------------+
                 |    policy-service     |  :8081
                 |  saga orchestrator    |
                 |  policies + outbox    |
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
                   +------ HTTP events ---+--- outbox relay (PolicyActivated / PolicyCancelled)
```

| Service | Port | Owns | Role |
|---|---|---|---|
| `policy-service` | 8081 | `policies`, `saga_instances`, `outbox_events` | saga orchestrator |
| `billing-service` | 8082 | `invoices`, `processed_events` | invoice creation + confirmation |
| `claims-service` | 8083 | `coverages`, `processed_events` | coverage opening + activation |

Each service has its own in-memory schema. No service reads another's tables.

---

## Run it

Requires JDK 21+.

```bash
cd saga-outbox-demo
./mvnw -DskipTests package

# three terminals
java -jar policy-service/target/policy-service-1.0.0-SNAPSHOT.jar
java -jar billing-service/target/billing-service-1.0.0-SNAPSHOT.jar
java -jar claims-service/target/claims-service-1.0.0-SNAPSHOT.jar
```

Or from the reactor:

```bash
./mvnw spring-boot:run -pl policy-service
./mvnw spring-boot:run -pl billing-service
./mvnw spring-boot:run -pl claims-service
```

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
next relay tick — the relay logs each failed attempt and keeps retrying.

### Inspect the data

H2 console for the policy schema: <http://localhost:8081/h2-console>
(JDBC URL `jdbc:h2:mem:policy`, user `sa`, empty password).

Useful queries:

```sql
SELECT id, event_type, status, attempts, last_error FROM outbox_events;
SELECT policy_id, state, step, last_error FROM saga_instances;
```

---

## Tests

```bash
./mvnw test
```

| Test | What it proves |
|---|---|
| `PolicySagaTest.happyPathActivatesPolicyAndEnqueuesEvent` | all steps succeed, policy active, `PolicyActivated` in the outbox |
| `PolicySagaTest.failedClaimsCallCompensatesInvoiceAndCancelsPolicy` | claims failure triggers invoice void + coverage cancel, policy cancelled, `PolicyCancelled` enqueued |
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
| Relay / at-least-once publisher | `outbox/OutboxRelay.java`, `outbox/HttpEventTransport.java` |
| Transport abstraction (swap for Kafka) | `outbox/EventTransport.java` |
| Idempotent consumer | `billing-service/.../event/InvoiceEventProcessor.java`, `claims-service/.../event/CoverageEventProcessor.java` |
| Idempotency key on writes | `InvoiceService.create()`, `CoverageService.open()` (`policy_id` unique) |
| Retry + circuit breaker | `policy-service/.../client/BillingClient.java`, `ClaimsClient.java` |
| Timeouts | `config/HttpClientConfig.java` |
| Tolerant reader / contracts | `contracts/src/main/java/...` |

---

## Design notes

- **Remote calls never run inside a DB transaction.** `SagaPersistence` owns short local
  transactions; the orchestrator calls billing/claims between them.
- **The outbox is written in the same transaction as the state change**, so a committed
  policy always has its event, and a rolled-back policy never emits one.
- **Delivery is at-least-once.** `HttpEventTransport` stops at the first failing subscriber;
  the relay retries the whole envelope, so an earlier subscriber can see it twice. That is
  why consumers store `eventId` in `processed_events` with a primary key.
- **Compensation is idempotent** and its failures are logged, not thrown. A stranded invoice
  would be reconciled out of band rather than hiding the original error.
- **Ordering is not guaranteed.** `PolicyActivated` and `PolicyCancelled` are independent;
  consumers tolerate unknown types and act only on the ones they know.

---

## Swapping in Kafka

1. Add `spring-kafka` and implement `EventTransport` with a `KafkaTemplate`
   (the relay code does not change).
2. Replace subscriber URLs with a topic name; consumers become `@KafkaListener`s.
3. Use `Debezium` on `outbox_events` instead of polling if you want CDC-style publishing.
4. Keep `processed_events`: Kafka is at-least-once too.

For production also: Postgres + Flyway instead of H2/`ddl-auto`, a unique index for outbox
claiming (`FOR UPDATE SKIP LOCKED`) or one relay instance, exponential backoff and a
dead-letter queue for repeatedly failing events, and contract tests between services.

---

## Deliberate simplifications

- H2 in memory: data disappears on restart; no migrations.
- No authentication between services; the `/internal/**` endpoints are trusted.
- Single relay instance; no leader election.
- The outbox retries every second with no max attempts or DLQ.
- Invoice/coverage creation relies on a unique constraint for idempotency but does not
  handle the concurrent-insert race explicitly.
