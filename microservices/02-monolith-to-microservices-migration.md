# Migrating from Monolith to Microservices — Fundamental Rules

> Part 2 of the *Microservices Deep Drive*.
> Related: [Monolith vs microservices](01-monolith-vs-microservices.md) · [Design patterns](03-microservice-design-patterns.md)

This is a **playbook**, not a greenfield tutorial. It assumes a running Spring Boot monolith and a real reason to split it.

---

## 0. The prime directive

> **Split by business capability, one service at a time, behind a seam, with the data moved — never by technical layer, never all at once.**

Everything below is a consequence of that sentence.

---

## 1. Prerequisites — do not start without these

Splitting a monolith amplifies whatever delivery and operations practices you already have. If these are missing, fix them **inside the monolith first** — they are cheaper there.

| Capability | Minimum bar | Spring/Java tooling |
|---|---|---|
| **CI/CD** | Every merge builds, tests and deploys automatically | GitHub Actions / GitLab CI + Maven/Gradle + Docker |
| **Containers** | The app runs as an immutable image | `spring-boot:build-image`, Jib |
| **Central logging** | All services' logs searchable in one place with correlation IDs | Loki/ELK + Micrometer Tracing |
| **Metrics & alerting** | Golden signals per service (latency, traffic, errors, saturation) | Micrometer + Prometheus + Grafana |
| **Distributed tracing** | One trace per user request across services | Micrometer Tracing + OpenTelemetry + Tempo/Jaeger |
| **Config & secrets** | Externalised, environment-specific, not in the jar | Spring Cloud Config / Vault / K8s ConfigMaps |
| **Automated DB migrations** | Versioned, repeatable, forward-only | Flyway / Liquibase |
| **Contract testing** | Provider/consumer contracts in CI | Spring Cloud Contract / Pact |
| **On-call** | Somebody owns each service 24/7 | Runbooks + paging |

> **Rule:** if you cannot deploy the monolith on a Friday afternoon with confidence, you cannot deploy 15 microservices at all.

---

## 2. The 15 fundamental rules

### Rule 1 — Split by business capability / bounded context, never by layer

Bad (technical layers become services → every request crosses every service):

```
controller-service → service-service → repository-service
```

Good (vertical slices around business capabilities):

```
policy-service   claims-service   billing-service   customer-service
```

Use **Domain-Driven Design**: run **Event Storming**, find aggregates, bounded contexts and subdomains (core / supporting / generic). Each **bounded context** is a candidate service. A service maps to one bounded context — if it needs two, the boundary is wrong.

```java
// Bounded context: Policy (core domain)
com.acme.insurance.policy
├── domain/Policy.java          // aggregate root
├── domain/PolicyNumber.java    // value object
├── app/IssuePolicyUseCase.java // application service
├── api/PolicyQueryApi.java     // published contract
└── infra/PolicyRepository.java
```

### Rule 2 — Database per service (the hardest and most important rule)

Each service owns its schema and **only that service** touches it. No shared tables, no cross-service joins, no "just a read-only view".

```yaml
# policy-service/application.yml
spring.datasource.url: jdbc:postgresql://db/policy_db
```

```yaml
# claims-service/application.yml
spring.datasource.url: jdbc:postgresql://db/claims_db
```

A logical schema per service in one physical Postgres instance is acceptable to start; shared *tables* are not. Enforce ownership with separate DB users — `claims_user` has no `GRANT` on `policy` tables.

If you keep a shared database, you have built a distributed monolith with extra network hops.

### Rule 3 — Move data with the code, not after it

The service extraction is **a data migration**, not just a code move. The sequence is:

1. Create the new schema and tables.
2. **Dual-write** from the monolith (or read-replicate) so both copies are correct.
3. Backfill historical rows.
4. Cut reads over (feature flag), compare results.
5. Cut writes over.
6. Delete the old tables.

Until step 6, the monolith remains the source of truth — and you can roll back at any step.

### Rule 4 — Use the Strangler Fig pattern; never a big-bang rewrite

Put a façade (reverse proxy / API gateway) in front of the monolith. Route one capability at a time to the new service. The monolith keeps serving everything else.

```yaml
# spring-cloud-gateway routes
spring:
  cloud:
    gateway:
      routes:
        - id: claims
          uri: http://claims-service:8080
          predicates:
            - Path=/api/claims/**
        - id: monolith
          uri: http://insurance-monolith:8080
          predicates:
            - Path=/**
```

Rollback is a route change. A big-bang rewrite loses parity and takes years; the strangler runs in production the whole time.

### Rule 5 — Find a seam before you cut

A seam is a place where behaviour can be redirected without editing callers. In a Spring monolith, seams usually already exist as interfaces:

```java
// In the monolith: keep the interface, swap the implementation
public interface ClaimsPort {
    ClaimDto openCoverage(PolicyId policyId);
}
```

```java
// Phase 1 - local implementation (still in the monolith)
@Service
class LocalClaimsAdapter implements ClaimsPort { /* calls ClaimService */ }

// Phase 2 - remote implementation (feature-flagged)
@Service
@ConditionalOnProperty(name = "claims.mode", havingValue = "remote")
class RemoteClaimsAdapter implements ClaimsPort {
    private final ClaimClient client;   // OpenFeign
    public ClaimDto openCoverage(PolicyId id) { return client.open(id.value()); }
}
```

This is **Branch by Abstraction**: the contract is stable, so callers never change when the implementation moves from memory to network.

### Rule 6 — Start with the lowest-risk, highest-force candidate

Rank candidates by (a) how independent the capability already is, and (b) the concrete force pushing it out (scaling hotspot, separate release cadence, compliance, different data store). Typical good first extractions: **notifications/email**, **reporting**, **authentication**, **document generation**, **search**. Typical bad first extractions: anything transactional in the core path (order → payment → inventory).

Never split the core domain first — that is where the invariants and transactions live.

### Rule 7 — No distributed transactions; use sagas + outbox

`@Transactional` does not cross a network boundary. For a business process spanning services, use a **saga**: a sequence of local transactions with compensating actions, coordinated by an orchestrator or by events (choreography). For reliable event publishing, use the **Transactional Outbox** pattern — write the event into an `outbox` table in the same local transaction as the state change, and relay it with a poller or CDC.

```java
@Transactional
public void issuePolicy(IssuePolicyCommand cmd) {
    Policy policy = Policy.issue(cmd);
    policies.save(policy);
    outbox.save(OutboxEvent.of("policy.issued", policy.id())); // same tx
}
```

(Debezium/CDC can read the outbox or the WAL directly, removing the poller.)

### Rule 8 — Design every remote call to fail

Every HTTP/gRPC call needs:

- a **timeout** (connect + read),
- a **retry policy** for idempotent operations only, with backoff and jitter,
- a **circuit breaker** so a slow dependency does not exhaust your threads,
- a **bulkhead** (separate pool/limit) so one dependency cannot starve others,
- a **fallback** or an explicit degraded response.

```java
@CircuitBreaker(name = "billing", fallbackMethod = "billingUnavailable")
@Retry(name = "billing")
@TimeLimiter(name = "billing")
public CompletableFuture<Invoice> createInvoice(String policyId) { ... }

private CompletableFuture<Invoice> billingUnavailable(String id, Throwable t) {
    return CompletableFuture.completedFuture(Invoice.pending(id)); // degrade
}
```

### Rule 9 — Make every write idempotent

Networks duplicate. Retries duplicate. At-least-once messaging duplicates. Every mutating endpoint must accept a client-supplied idempotency key and return the original result on replay.

```java
@PostMapping("/api/payments")
ResponseEntity<PaymentDto> pay(@RequestHeader("Idempotency-Key") String key,
                               @RequestBody PaymentRequest req) {
    return idempotency.executeOnce(key, () -> payments.charge(req)); // store key+result
}
```

Use a unique constraint on `(idempotency_key)` in the DB — not a `Set` in memory, not a distributed lock alone.

### Rule 10 — Contract-first, backward-compatible APIs

Contracts are now public. Version explicitly and prefer **additive change**:

- add fields, never remove/rename them in place;
- never change a field's type or meaning;
- use tolerant readers (ignore unknown JSON fields — Jackson default with `FAIL_ON_UNKNOWN_PROPERTIES=false`);
- deprecate, then remove after consumers migrate;
- test contracts in CI.

```java
@JsonIgnoreProperties(ignoreUnknown = true)   // tolerate provider evolution
public record PolicyDto(String id, String status, Instant issuedAt) {}
```

Use **consumer-driven contract tests** (Spring Cloud Contract / Pact) so the provider's build fails when it breaks a consumer.

### Rule 11 — Accept eventual consistency, design the UI for it

Once data is spread across services, "read your own write" is not automatic. Model intermediate states explicitly (`PENDING_PAYMENT`, `AWAITING_COVERAGE`) and make the UI show them. Do not fake synchronous consistency with retry loops.

### Rule 12 — Observability is a feature, not ops

Every service must emit:

- **structured logs** with `traceId`/`spanId` and a correlation ID propagated from the edge;
- **metrics**: request rate, error rate, latency histograms, dependency health;
- **traces** spanning services;
- **health** endpoints: liveness (`/actuator/health/liveness`) and readiness (`/actuator/health/readiness`).

```yaml
management:
  endpoints.web.exposure.include: health,info,prometheus
  tracing.sampling.probability: 0.1
  observations.key-values:
    service: policy-service
```

Spring Boot 3 with Micrometer Tracing does this with near-zero code.

### Rule 13 — Automate everything; manual deploys do not scale

Each service needs its own pipeline: build → unit tests → contract tests → image → integration tests (Testcontainers) → deploy. Deploy to staging automatically, to production behind a flag or with canary/blue-green.

### Rule 14 — Keep the monolith's tests green during migration

The monolith must keep working while you strangle it. Maintain a **characterisation test suite** (golden-master outputs) around the capability being extracted; compare old and new results in production with a **shadow/parallel run** before cutting over.

```java
// Shadow read: call both, compare, serve the old result
var legacy = legacyClaims.byPolicy(id);
var candidate = claimsClient.byPolicy(id);
meterRegistry.counter("shadow.mismatch", "match", String.valueOf(legacy.equals(candidate))).increment();
return legacy;
```

### Rule 15 — Measure before and after; be willing to reverse

Record p95 latency, error rate, deploy frequency, mean time to recovery and infrastructure cost for the capability **before** extraction. If the numbers get worse and there is no other force (e.g. team independence), merge it back. Amazon Prime Video, Segment and others have done exactly this. A monolith you can reason about beats microservices you cannot.

---

## 3. Choosing the first cut — a decomposition checklist

For each candidate capability score 1–5:

| Criterion | Question |
|---|---|
| Business independence | Can it be a bounded context with its own language? |
| Transaction independence | Does it rarely need an atomic transaction with other capabilities? |
| Data independence | Do its tables have few foreign keys into other domains? |
| Change frequency | Does it change at a different rate than the rest? |
| Scaling profile | Does it have a distinct CPU/memory/traffic profile? |
| Failure containment value | Would its failure be survivable if isolated? |
| Team ownership | Is there a team that wants to own it? |
| Risk | How bad is it if this goes wrong? (invert) |

Pick the highest score that is **not** in the core transactional path. Ship it end-to-end (gateway route, data migration, observability, on-call) before starting the next.

---

## 4. Reference migration flow (one service)

```
Phase 0  Understand      Event storming → bounded contexts → candidate list → score
Phase 1  Seam            Introduce interface + adapter in the monolith (Branch by Abstraction)
Phase 2  Scaffold        New Spring Boot service: API contract, schema, CI, health, tracing
Phase 3  Dual run        Shadow reads; dual writes or CDC from the monolith's tables
Phase 4  Backfill        Migrate historical data; verify counts and checksums
Phase 5  Cut over        Feature-flag reads, then writes, via the gateway; keep rollback
Phase 6  Decommission    Stop writing the old tables; remove the facade code; archive data
Phase 7  Operate         SLOs, alerts, on-call, cost review, contract tests in CI
```

Rollback exists at every phase. If a phase cannot be rolled back, it is not ready.

---

## 5. Common migration failures

| Failure | Symptom | Fix |
|---|---|---|
| **Layer split** | Chatty services, every request hits 4 services | Split by capability, not by layer |
| **Shared database** | "We'll just join these two tables" | Enforce DB-per-service, move data |
| **Big-bang rewrite** | 18-month branch, parity never reached | Strangler fig, incremental cutover |
| **Distributed monolith** | Services must be deployed together | Fix contracts and coupling; maybe merge back |
| **No timeouts** | One slow service exhausts the whole thread pool | Resilience4j timeouts + circuit breakers |
| **Non-idempotent retries** | Double charges, duplicate emails | Idempotency keys, dedup |
| **Saga-less consistency** | Lost updates, inconsistent invoices | Outbox + saga with compensation |
| **Ignoring observability** | "It works in staging" | Tracing, metrics, correlation IDs from day 1 |
| **Splitting the core first** | Endless coordination, broken invariants | Start at the edges |
| **Service sprawl** | 140 services, 3 engineers | Merge; group into domains behind a gateway |

---

## 6. Spring Boot stack for the migration

| Need | Choice |
|---|---|
| Edge routing / strangler façade | Spring Cloud Gateway |
| Service discovery | Eureka (Spring Cloud Netflix) or Consul / Kubernetes DNS |
| Synchronous calls | Spring `RestClient`/`WebClient`, OpenFeign |
| Resilience | Resilience4j (`spring-cloud-starter-circuitbreaker-resilience4j`) |
| Async messaging | Spring Kafka / RabbitMQ / `spring-cloud-stream` |
| Reliable publish | Transactional Outbox + Debezium, or Spring Modulith events |
| Config / secrets | Spring Cloud Config, Vault, K8s ConfigMap/Secret |
| Tracing | Micrometer Tracing + OpenTelemetry |
| Contract testing | Spring Cloud Contract, Pact, Testcontainers |
| Module seams in the monolith | Spring Modulith (`@ApplicationModule`, `verify()`) |
| DB migrations | Flyway per service |

---

## 7. Definition of done for a migrated service

- [ ] Owns its schema; no other service has credentials to it.
- [ ] Deployed by its own pipeline, independently of the monolith.
- [ ] Has timeouts, retries (idempotent only), circuit breakers, bulkheads.
- [ ] All mutating endpoints are idempotent.
- [ ] Publishes/consumes events through an outbox (no dual-write to broker).
- [ ] Emits traces, metrics and structured logs with correlation IDs.
- [ ] Has liveness/readiness probes and alerting on golden signals.
- [ ] Has unit + integration (Testcontainers) + contract tests in CI.
- [ ] Has an owner, a runbook and an SLO.
- [ ] The monolith's old code path is deleted, not commented out.

---

**Next:** [Microservice design patterns with Spring Boot examples](03-microservice-design-patterns.md)
