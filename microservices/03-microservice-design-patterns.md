# Microservice Design Patterns — with Java / Spring Boot Examples

> Part 3 of the *Microservices Deep Drive*.
> Related: [Monolith vs microservices](01-monolith-vs-microservices.md) · [Migration rules](02-monolith-to-microservices-migration.md)
>
> Prefer visuals? The [Visual Pattern Atlas](04-visual-pattern-atlas.html) has animated flow
> diagrams for the same catalogue, with real-time examples and trade-offs on one page.

Every pattern below is written the same way: **problem → solution → Spring Boot sketch → who uses it → pitfalls**. The code is deliberately condensed; it is meant to be recognisable, not copy-paste production code.

---

## 0. Map of the catalogue

| Area | Patterns |
|---|---|
| **A. Decomposition** | Business capability, Subdomain (DDD), Strangler Fig, Branch by Abstraction, Sidecar decomposition |
| **B. Communication & integration** | API Gateway, BFF, Service Discovery/Registry, API Composition, Aggregator, Choreography, Orchestration, Messaging (pub/sub), Competing Consumers, Claim Check, Anti-Corruption Layer, Ambassador |
| **C. Data** | Database per Service, Saga (orchestration + choreography), Transactional Outbox, Idempotent Consumer, CQRS, Event Sourcing, Materialised View |
| **D. Resilience** | Timeout, Retry, Circuit Breaker, Bulkhead, Rate Limiter, Fallback/Degradation, Health Check, Load Balancing |
| **E. Deployment & platform** | Service per Container, Blue-Green, Canary, Feature Toggle, Externalised Configuration, Service Mesh, Sidecar/Proxy |
| **F. Cross-cutting** | Access Token propagation, Gateway offloading, Distributed tracing, API versioning, Contract testing |

---

# A. Decomposition patterns

## A1. Decompose by Business Capability

**Problem:** Where do the service boundaries go?
**Solution:** One service per business capability — what the business does (issue policy, adjudicate claim, collect premium), not what the code does (persist, validate, render).

```java
// Spring Boot: one deployable per capability, each with its own @SpringBootApplication
// policy-service  -> /api/policies
// claims-service  -> /api/claims
// billing-service -> /api/invoices
@SpringBootApplication
public class ClaimsServiceApplication { }
```

**Real world:** Amazon's "one service per function"; insurance/telecom backends split into policy, billing, claims, customer; banks split into accounts, payments, cards.
**Pitfall:** capabilities overlap with org charts. Align with **Conway's Law** — the boundary should match a team.

## A2. Decompose by Subdomain (DDD)

**Problem:** Capabilities are still too coarse; invariants need protection.
**Solution:** Model the domain (Event Storming), find **bounded contexts** and aggregates. Core subdomain → richest model and own service; supporting → simpler service; generic → buy/off-the-shelf.

```java
// Aggregate root protects its invariants inside one service/database
public class Policy {
    private PolicyId id;
    private PolicyStatus status;

    public void cancel(CancellationReason reason) {
        if (status == PolicyStatus.CLAIM_OPEN)
            throw new IllegalStateException("Cannot cancel with open claim");
        this.status = PolicyStatus.CANCELLED;
        registerEvent(new PolicyCancelled(id, reason));
    }
}
```

**Real world:** Uber's **DOMA** groups services into domains; Eric Evans' bounded contexts map directly onto team boundaries at Netflix, Amazon, and most large banks.
**Pitfall:** "Entity service per table" is not DDD — it recreates a distributed monolith.

## A3. Strangler Fig

**Problem:** You cannot rewrite a live monolith.
**Solution:** Put a façade in front; migrate one route/capability at a time; delete the old branch when the new one is proven.

```java
// Spring Cloud Gateway: route the extracted capability, fall through to the monolith
@Bean
RouteLocator routes(RouteLocatorBuilder b) {
    return b.routes()
        .route("claims", r -> r.path("/api/claims/**").uri("http://claims-service:8080"))
        .route("legacy",  r -> r.path("/**").uri("http://monolith:8080"))
        .build();
}
```

**Real world:** Used for the Amazon retail → services migration, for mainframe replacement in banks/insurers, and by every "we moved off the monolith over 3 years" story.
**Pitfall:** Leaving the façade forever. Add a decommission date per route.

## A4. Branch by Abstraction

**Problem:** You want to replace an implementation without a long-lived branch.
**Solution:** Introduce an interface, keep the old implementation behind it, add the new one behind a toggle, switch, then delete the old. (Code-level sibling of Strangler Fig.)

```java
public interface PremiumCalculator {
    BigDecimal calculate(Policy p);
}

@Component @ConditionalOnProperty(name = "premium.engine", havingValue = "legacy", matchIfMissing = true)
class LegacyPremiumCalculator implements PremiumCalculator { ... }

@Component @ConditionalOnProperty(name = "premium.engine", havingValue = "rules")
class RulesPremiumCalculator implements PremiumCalculator { ... }  // new service client
```

**Real world:** Standard practice in trunk-based development (Google, Facebook); used to swap pricing/risk engines in insurance without a freeze.
**Pitfall:** Two implementations that drift. Delete the old one on a schedule.

## A5. Sidecar (as a decomposition unit)

**Problem:** Cross-cutting concerns (TLS, retries, metrics) are duplicated in every service.
**Solution:** Put them in a colocated process/container next to the service; the app stays business-only.

```yaml
# Kubernetes: a sidecar in the same pod
spec:
  containers:
    - name: claims
      image: acme/claims:1.4.0
    - name: envoy
      image: envoyproxy/envoy:v1.31
```

**Real world:** Istio/Linkerd inject Envoy sidecars for mTLS, retries, traffic splitting and telemetry across thousands of services.
**Pitfall:** Latency and resource overhead per pod; newer meshes use per-node (ambient) proxies.

---

# B. Communication & integration patterns

## B1. API Gateway

**Problem:** Clients should not know 20 service addresses, nor implement auth, TLS, routing and rate limiting 20 times.
**Solution:** One entry point that routes, authenticates, rate-limits, and hides internal topology.

```java
@Configuration
class GatewayConfig {
    @Bean
    RouteLocator routes(RouteLocatorBuilder b) {
        return b.routes()
            .route("policies", r -> r.path("/api/policies/**")
                    .filters(f -> f.stripPrefix(1)
                                   .circuitBreaker(c -> c.setName("policies")))
                    .uri("lb://policy-service"))
            .route("claims", r -> r.path("/api/claims/**")
                    .filters(f -> f.rewritePath("/api/(?<s>.*)", "/${s}"))
                    .uri("lb://claims-service"))
            .build();
    }
}
```

```yaml
spring.cloud.gateway.routes[0].filters[0].name: RequestRateLimiter
```

**Real world:** Netflix Zuul → Spring Cloud Gateway; Amazon API Gateway; Uber's edge gateway; Kong/NGINX in front of most public APIs.
**Pitfall:** Turning the gateway into a business-logic layer. It must stay thin and stateless.

## B2. Backend for Frontend (BFF)

**Problem:** Web, iOS and Android need different shapes and aggregations of the same data; one generic API serves none of them well.
**Solution:** A dedicated backend per client type that fans out to domain services and returns a client-shaped payload.

```java
@RestController
@RequestMapping("/bff/mobile")
class MobileBffController {
    private final PolicyClient policies;
    private final ClaimsClient claims;

    @GetMapping("/home")
    MobileHome home(@AuthenticationPrincipal Jwt user) {
        var p = policies.mine(user.getSubject());       // parallel, in reality
        var c = claims.openFor(user.getSubject());
        return new MobileHome(p.activeCount(), c.needingAction());
    }
}
```

**Real world:** Netflix's device-specific APIs; SoundCloud's BFF; most mobile apps at scale.
**Pitfall:** Duplicated logic across BFFs — keep them thin aggregators, not mini-monoliths.

## B3. Service Discovery & Registry

**Problem:** Instances scale up/down and move; clients cannot hardcode hosts.
**Solution:** Instances register themselves; clients look up by logical name; the platform load-balances.

```yaml
# Eureka client
eureka:
  client.service-url.defaultZone: http://eureka:8761/eureka
  instance.lease-renewal-interval-in-seconds: 10
```

```java
// Spring Cloud LoadBalancer resolves the logical name
@Bean
RestClient claimsClient(RestClient.Builder b) {
    return b.baseUrl("http://claims-service").build(); // name resolved + LB'd
}
```

**Real world:** Netflix Eureka, Consul, Kubernetes Services/DNS, AWS Cloud Map.
**Pitfall:** Running Eureka on Kubernetes (DNS already does it) plus a mesh — pick one mechanism.

## B4. API Composition

**Problem:** A screen needs data owned by several services, and there is no join.
**Solution:** A composer calls each service and merges results in memory.

```java
record PolicyView(String id, String status, List<ClaimView> claims, BigDecimal balance) {}

PolicyView view(String policyId) throws Exception {
    var policyF  = CompletableFuture.supplyAsync(() -> policyClient.get(policyId), pool);
    var claimsF  = CompletableFuture.supplyAsync(() -> claimsClient.byPolicy(policyId), pool);
    var balanceF = CompletableFuture.supplyAsync(() -> billingClient.balance(policyId), pool);
    return new PolicyView(policyId, policyF.get().status(), claimsF.get(), balanceF.get());
}
```

**Real world:** Netflix's "API composition" layer, Amazon's product page, airline booking summaries.
**Pitfall:** N+1 fan-out and latency amplification. Prefer a read model (CQRS) for hot paths.

## B5. Aggregator

**Problem:** Many small results must become one response, possibly with business rules.
**Solution:** A specialised composer that also applies transformation/aggregation logic (sum, filter, rank).

```java
BigDecimal totalPremium(String customerId) {
    return policyClient.byCustomer(customerId).stream()
        .flatMap(p -> billingClient.invoices(p.id()).stream())
        .map(Invoice::amount)
        .reduce(BigDecimal.ZERO, BigDecimal::add);
}
```

**Real world:** Price comparison sites, insurance premium summarisers, travel/flight aggregators (Skyscanner, Kayak).
**Pitfall:** Business logic sneaking into an aggregator; it becomes a hidden monolith.

## B6. Choreography (event-driven coordination)

**Problem:** Several services must react to a business event without a central brain.
**Solution:** Each service publishes events; others subscribe and react. Nobody calls anybody.

```java
// policy-service publishes
@Transactional
public void issue(IssuePolicyCommand cmd) {
    Policy p = policies.save(Policy.issue(cmd));
    events.publishEvent(new PolicyIssued(p.id()));   // -> Kafka
}

// billing-service reacts
@KafkaListener(topics = "policy.issued")
void onPolicyIssued(PolicyIssued e) {
    invoices.createFirstInvoice(e.policyId());
}
```

**Real world:** Uber's trip lifecycle, e-commerce order flows (order → payment → inventory → shipping), banking transaction events.
**Pitfall:** Emergent flows are hard to see and debug. Pair with tracing and an event catalogue; use orchestration for complex, order-sensitive flows.

## B7. Orchestration (process manager)

**Problem:** A multi-step flow with branching, timeouts and compensation needs one place that knows the state.
**Solution:** A coordinator (orchestrator) invokes each step and tracks progress; steps stay dumb.

```java
@Component
class IssuePolicySaga {
    SagaState run(IssuePolicyCommand cmd) {
        var policyId = policyService.create(cmd);
        try {
            billingService.invoice(policyId);
            claimsService.openCoverage(policyId);
            return SagaState.completed(policyId);
        } catch (Exception e) {
            billingService.voidInvoice(policyId);       // compensate
            policyService.cancel(policyId);             // compensate
            return SagaState.failed(policyId, e);
        }
    }
}
```

**Real world:** Temporal/Camunda/Zeebe workflows at Uber, Netflix Conductor, AWS Step Functions, and airline booking sagas.
**Pitfall:** The orchestrator becomes a single point of coupling and failure; make it stateless + durable (a saga log), not an in-memory loop.

## B8. Messaging / Publish-Subscribe

**Problem:** Coupling producers to consumers synchronously hurts availability and latency.
**Solution:** A broker (Kafka, RabbitMQ, SNS/SQS) decouples them; producers publish, consumers subscribe at their own pace.

```java
@Configuration
class Topics {
    @Bean NewTopic policyEvents() { return TopicBuilder.name("policy.issued").partitions(6).replicas(3).build(); }
}

@KafkaListener(topics = "policy.issued", groupId = "billing")
void handle(PolicyIssued e) { ... }
```

**Real world:** LinkedIn (Kafka's origin), Uber (Kafka for trip events), Netflix (Keystone pipeline), every e-commerce order pipeline.
**Pitfall:** Treating a broker as a database (unbounded retention, no schema). Use a schema registry and versioned events.

## B9. Competing Consumers

**Problem:** A queue backs up under load.
**Solution:** Multiple instances of the same consumer group read the same queue; each message goes to exactly one.

```yaml
# same groupId across replicas => work sharing
spring.kafka.consumer.group-id: billing-workers
# concurrency (threads per instance) for more parallelism
spring.kafka.listener.concurrency: 4
```

**Real world:** Image/video transcoding queues, payment settlement batches, order fulfilment workers.
**Pitfall:** Ordering is lost when messages are spread across consumers/partitions — partition by aggregate ID if order matters.

## B10. Claim Check

**Problem:** Messages with large payloads (PDFs, images) clog the broker.
**Solution:** Store the payload in object storage; put a reference ("claim check") in the message.

```java
record DocumentReady(String claimId, String s3Key, String checksum) {}

// producer
String key = storage.put(pdfBytes);
kafka.send(new DocumentReady(claimId, key, md5(pdfBytes)));

// consumer
byte[] pdf = storage.get(msg.s3Key());
```

**Real world:** Insurance claim documents, medical imaging pipelines, media processing at Netflix/YouTube.
**Pitfall:** Storage and message are not atomic — orphaned blobs or dangling keys. Add a cleanup/lifecycle policy.

## B11. Anti-Corruption Layer (ACL)

**Problem:** A legacy or third-party model leaks into your clean domain.
**Solution:** A translation layer that maps the foreign model into your bounded context's language.

```java
@Component
class LegacyPolicyAdapter implements PolicyQueryPort {
    private final LegacySoapClient legacy;   // ugly XML world

    @Override
    public PolicyView find(PolicyId id) {
        var r = legacy.getPolicy(id.value());           // foreign DTO
        return new PolicyView(                          // your model
            PolicyId.of(r.getPolicyNo()),
            mapStatus(r.getStatusCd()),
            Instant.parse(r.getEffectiveDt()));
    }
}
```

**Real world:** Banks wrapping COBOL/mainframe systems; SaaS integrations (Stripe, Salesforce) wrapped so vendor DTOs never reach the domain; Amazon's ACLs between teams.
**Pitfall:** ACLs that become permanent core logic instead of thin translators.

## B12. Ambassador

**Problem:** Every service reimplements client-side concerns for a legacy/remote dependency (retries, TLS, auth, connection pooling).
**Solution:** A helper process/component that proxies outbound calls for the service (client-side sidecar).

```yaml
# Kubernetes: outbound traffic goes through a local proxy
env:
  - name: HTTP_PROXY
    value: http://localhost:15001
```

**Real world:** Envoy sidecars handling egress mTLS; database proxies (PgBouncer) as connection ambassadors; AWS App Mesh.
**Pitfall:** Another hop to debug; only justified when the concern is genuinely cross-cutting.

---

# C. Data patterns

## C1. Database per Service

**Problem:** Shared schemas couple services and make independent evolution impossible.
**Solution:** Each service owns a private schema; others access it only via API or events.

```yaml
# Each service has its own datasource and its own Flyway history
spring:
  datasource.url: jdbc:postgresql://db:5432/billing_db
  flyway.locations: classpath:db/migration
```

```java
@Entity
class Invoice { ... }        // only billing-service can see this table
```

**Real world:** Amazon's "each service owns its data"; Uber's schemas per service; virtually all mature microservice estates.
**Pitfall:** "Database per service" in name only — one shared cluster with cross-schema joins. Enforce with separate DB users and no cross-grants.

## C2. Saga (orchestration and choreography)

**Problem:** A business transaction spans services, but ACID cannot.
**Solution:** A sequence of local transactions; each step has a compensating action. Coordinated either by an orchestrator (B7) or by events (B6).

```java
// Choreographed saga: order-service
@KafkaListener(topics = "payment.failed")
void onPaymentFailed(PaymentFailed e) {
    orders.markCancelled(e.orderId());          // local compensation
    events.publish(new OrderCancelled(e.orderId()));
}

@KafkaListener(topics = "stock.reserved")
void onStockReserved(StockReserved e) {
    payments.requestCharge(e.orderId(), e.amount());
}
```

**Real world:** E-commerce checkout (order/payment/inventory), travel booking (flight+hotel+car), insurance issuance (policy+billing+coverage), Uber trips.
**Pitfall:** Compensations that are not idempotent, or missing the "stuck in the middle" state. Persist saga state; add timeouts and a manual-resolution queue.

## C3. Transactional Outbox

**Problem:** "Save to DB and publish to Kafka" is two systems — one can succeed and the other fail (dual-write problem).
**Solution:** Write the event into an `outbox` table in the **same local transaction**; a relay publishes it at-least-once and marks it sent. Consumers are idempotent (C4).

```java
@Transactional
public void issue(IssuePolicyCommand cmd) {
    Policy p = policyRepo.save(Policy.issue(cmd));
    outboxRepo.save(new OutboxRow(UUID.randomUUID(), "policy.issued",
                                   objectMapper.writeValueAsString(new PolicyIssued(p.id()))));
}

@Scheduled(fixedDelay = 500)
void relay() {
    outboxRepo.findUnsent(100).forEach(row -> {
        kafka.send(row.topic(), row.payload());   // at-least-once
        outboxRepo.markSent(row.id());
    });
}
```

**Real world:** Debezium's canonical use case (CDC on the outbox table) at Shopify, Airbnb, and most Kafka estates; Order/Inventory consistency in e-commerce.
**Pitfall:** Forgetting the idempotent consumer, so a duplicate publish becomes a duplicate charge. Also: unbounded outbox growth — archive/partition.

## C4. Idempotent Consumer

**Problem:** At-least-once delivery means duplicates. Retries mean duplicates.
**Solution:** Deduplicate on a message ID with a unique constraint and store the processed result; return the same result on replay.

```java
@Transactional
public void handle(PolicyIssued e) {
    if (!processedRepo.tryInsert(e.eventId())) return;   // unique PK -> duplicate ignored
    invoices.create(e.policyId());
}
```

```java
// HTTP flavour
@PostMapping("/api/payments")
ResponseEntity<PaymentDto> pay(@RequestHeader("Idempotency-Key") String key, @RequestBody PayRequest r) {
    return repo.findByKey(key)
        .map(ResponseEntity::ok)
        .orElseGet(() -> ResponseEntity.ok(chargeAndStore(key, r)));
}
```

**Real world:** Stripe's `Idempotency-Key` header, PayPal, AWS APIs, every Kafka consumer at scale.
**Pitfall:** In-memory dedup (`Set`) — useless after restart or across instances. Use the database or a durable store.

## C5. CQRS (Command Query Responsibility Segregation)

**Problem:** The write model (normalised, invariant-protecting) is bad at complex reads (dashboards, search).
**Solution:** Separate write and read models; reads are denormalised projections fed by events.

```java
// Write side
@Transactional
public void addClaim(AddClaimCommand c) {
    claims.save(Claim.open(c));
    events.publish(new ClaimOpened(c.claimId(), c.policyId(), c.amount()));
}

// Read side (separate service or module, read-optimised store)
@KafkaListener(topics = "claim.opened")
void project(ClaimOpened e) {
    claimSearch.save(new ClaimRow(e.claimId(), e.policyId(), e.amount(), "OPEN", Instant.now()));
}

@GetMapping("/api/claims/search")
List<ClaimRow> search(@RequestParam String policyId) { return claimSearch.byPolicy(policyId); }
```

**Real world:** E-commerce product search/catalogue, banking transaction history dashboards, airline availability, Elasticsearch-backed search everywhere.
**Pitfall:** Two models to maintain; projection lag is user-visible. Design the UI for "indexing…" states.

## C6. Event Sourcing

**Problem:** You need an audit trail and the ability to rebuild state/replay history.
**Solution:** Store the sequence of domain events as the source of truth; derive current state by replay.

```java
sealed interface AccountEvent permits Opened, Deposited, Withdrawn {}
record Opened(String id, Instant at) implements AccountEvent {}
record Deposited(String id, BigDecimal amount, Instant at) implements AccountEvent {}

// rebuild
Account replay(List<AccountEvent> events) {
    Account a = null;
    for (var e : events) a = switch (e) {
        case Opened o    -> new Account(o.id());
        case Deposited d -> a.deposit(d.amount());
        case Withdrawn w -> a.withdraw(w.amount());
    };
    return a;
}
```

**Real world:** Banking ledgers and payment audit trails, Kafka as a log, Axon Framework users, event-driven accounting, version control itself.
**Pitfall:** Event versioning is hard forever; snapshots are mandatory for performance; not every domain needs it.

## C7. Materialised View / Read Model

**Problem:** The same expensive aggregation is computed on every request across services.
**Solution:** Precompute and persist it, updated by events; serve it directly.

```java
@KafkaListener(topics = "claim.opened")
@Transactional
void onClaimOpened(ClaimOpened e) {
    statsRepo.incrementOpenClaims(e.policyId());   // maintained incrementally
}
```

**Real world:** Social feeds (Twitter timelines), bank balance caches, product availability counters, analytics dashboards.
**Pitfall:** Drift between the view and the truth. Add periodic reconciliation and a rebuild job.

---

# D. Resilience patterns

All D patterns are implemented with **Resilience4j** in Spring Cloud; the annotations compose.

```yaml
resilience4j:
  circuitbreaker.instances.billing:
    sliding-window-size: 20
    failure-rate-threshold: 50
    wait-duration-in-open-state: 10s
  retry.instances.billing:
    max-attempts: 3
    wait-duration: 200ms
    enable-exponential-backoff: true
```

## D1. Timeout

**Problem:** A hung dependency holds your threads until the pool is exhausted.
**Solution:** Always bound connect and read time.

```java
@Bean
RestClient billing(@Value("${billing.url}") String url) {
    return RestClient.builder()
        .baseUrl(url)
        .requestFactory(ClientHttpRequestFactoryBuilder.simple()
            .withConnectTimeout(Duration.ofMillis(300))
            .withReadTimeout(Duration.ofSeconds(2)).build())
        .build();
}
```

**Real world:** Universal. Netflix budgets every dependency; AWS SDKs default to short timeouts.
**Pitfall:** A 30 s default from a library silently becomes your outage.

## D2. Retry (with backoff and jitter)

**Problem:** Transient network blips and brief 503s.
**Solution:** Retry **idempotent** calls only, with exponential backoff, jitter and a cap.

```java
@Retry(name = "billing", fallbackMethod = "fallback")
Invoice invoice(String policyId) { return billingClient.create(policyId); }
```

**Real world:** AWS SDK retry modes, gRPC retry policies, Kafka consumer retries.
**Pitfall:** Retrying a non-idempotent `POST /charges` → double charge. Retrying without jitter → retry storms.

## D3. Circuit Breaker

**Problem:** A failing dependency keeps receiving traffic, wasting threads and delaying failures.
**Solution:** After a failure threshold, open the circuit and fail fast; half-open to probe recovery.

```java
@CircuitBreaker(name = "billing", fallbackMethod = "billingDown")
@TimeLimiter(name = "billing")
public CompletableFuture<Invoice> invoice(String id) { ... }

CompletableFuture<Invoice> billingDown(String id, Throwable t) {
    return CompletableFuture.completedFuture(Invoice.pending(id));   // degrade
}
```

**Real world:** Netflix Hystrix (now Resilience4j), Amazon's "fail fast" guidance, Shopify's dependency isolation.
**Pitfall:** Breakers per dependency AND per operation; one global breaker masks healthy paths.

## D4. Bulkhead

**Problem:** One slow dependency consumes all threads/connections and starves unrelated features.
**Solution:** Isolate resources: separate pools, connection limits, concurrency caps per dependency.

```java
@Bulkhead(name = "reports", type = Bulkhead.Type.THREADPOOL)
CompletableFuture<Report> generate(String id) { return reportClient.build(id); }
```

```yaml
resilience4j.thread-pool-bulkhead.instances.reports.max-thread-pool-size: 4
```

**Real world:** Netflix's thread-pool isolation per dependency; shipping containers (the metaphor's origin) on ships; DB connection pools per service.
**Pitfall:** Too many pools → thread explosion. Cap total threads as a budget.

## D5. Rate Limiter / Throttling

**Problem:** A client or partner floods the system; downstream quotas are exceeded.
**Solution:** Limit requests per client/key, reject with 429 and `Retry-After`.

```java
@Bean RateLimiter policyLimiter() { return RateLimiter.of("policy", RateLimiterConfig.custom()
        .limitForPeriod(20).limitRefreshPeriod(Duration.ofSeconds(1)).timeoutDuration(Duration.ZERO).build()); }

@GetMapping("/api/policies/{id}")
ResponseEntity<?> get(@PathVariable String id) {
    if (!policyLimiter().acquirePermission())
        return ResponseEntity.status(429).header("Retry-After", "1").build();
    return ResponseEntity.ok(policies.find(id));
}
```

**Real world:** GitHub/Stripe API quotas, Netflix's Zuul rate limiting, API Gateway usage plans.
**Pitfall:** Rate limiting at every service but not at the edge → uneven protection; use a shared counter (Redis) for accurate global limits.

## D6. Fallback / Graceful Degradation

**Problem:** When a non-critical dependency fails, the whole page should not fail.
**Solution:** Return a sensible default, cached value or partial response.

```java
@CircuitBreaker(name = "recommendations", fallbackMethod = "emptyRecommendations")
List<Product> recommendations(String userId) { return recClient.forUser(userId); }

List<Product> emptyRecommendations(String userId, Throwable t) { return List.of(); }
```

**Real world:** Netflix serves "trending" when personalisation is down; e-commerce hides reviews rather than blocking checkout.
**Pitfall:** Fallbacks that hide real errors. Emit a metric and log whenever a fallback fires.

## D7. Health Check

**Problem:** Orphaned/starting instances receive traffic.
**Solution:** Liveness (should I be restarted?) and readiness (should I receive traffic?) endpoints, plus dependency health.

```yaml
management:
  endpoint.health.probes.enabled: true
  endpoints.web.exposure.include: health,info,prometheus
  health.group.readiness.include: db,broker
```

```java
@Component
class BrokerHealth implements HealthIndicator {
    public Health health() {
        return broker.isConnected() ? Health.up().build() : Health.down().withDetail("broker", "down").build();
    }
}
```

**Real world:** Kubernetes probes, AWS ELB target groups, Consul health checks.
**Pitfall:** Deep health checks that also crash on a slow dependency → cascading restarts.

## D8. Load Balancing

**Problem:** Traffic must be spread across instances you don't know in advance.
**Solution:** Client-side LB (Spring Cloud LoadBalancer) or server-side LB (K8s Service, ALB).

```java
@Bean @LoadBalanced RestClient.Builder loadBalanced() { return RestClient.builder(); }

// then: restClient.get().uri("http://claims-service/api/claims/{id}", id)
```

**Real world:** Ribbon → Spring Cloud LoadBalancer, Envoy/HAProxy, AWS ALB, K8s kube-proxy.
**Pitfall:** Session affinity by default; keep services stateless instead.

---

# E. Deployment & platform patterns

## E1. Service Instance per Container

**Problem:** Runtime environment drift; slow deploys.
**Solution:** One immutable image per service version, deployed many times; config and secrets injected at runtime.

```dockerfile
FROM eclipse-temurin:21-jre
COPY target/claims.jar /app.jar
ENTRYPOINT ["java","-XX:MaxRAMPercentage=75","-jar","/app.jar"]
```

```bash
./mvnw spring-boot:build-image -Dspring-boot.build-image.imageName=acme/claims:1.4.0
```

**Real world:** Every Kubernetes estate; Amazon ECS; Google Borg.
**Pitfall:** Config baked into images → rebuilding for each environment. Externalise (E5).

## E2. Blue-Green

**Problem:** Deploying a new version risks downtime.
**Solution:** Run two identical environments; switch traffic at the load balancer; roll back instantly.

```yaml
# K8s Service selector flip
selector:
  app: claims
  version: green    # was: blue
```

**Real world:** Banks and insurers with strict change control; AWS Elastic Beanstalk; many CD platforms.
**Pitfall:** Double infrastructure cost during the switch; database migrations must be compatible with both versions (expand/contract).

## E3. Canary Release

**Problem:** A full rollout exposes every user to a bad version.
**Solution:** Send a small percentage of traffic to the new version, compare metrics, then ramp up.

```yaml
# Istio VirtualService weight split
- route:
    - destination: { host: claims, subset: v1 }
      weight: 95
    - destination: { host: claims, subset: v2 }
      weight: 5
```

**Real world:** Netflix's automated canary analysis (Spinnaker/Kayenta), Google, Facebook's gradual rollouts.
**Pitfall:** Comparing metrics without statistical rigour; user cohorts may not be comparable.

## E4. Feature Toggle

**Problem:** Deploy and release are not the same thing; you need to kill a feature instantly.
**Solution:** Wrap behaviour in a flag evaluated at runtime.

```java
@Service
class ClaimIntake {
    private final ToggleService toggles;

    Claim open(OpenClaim cmd) {
        return toggles.isOn("claims.ml-triage", cmd.customerId())
            ? mlTriage(claim(cmd))
            : manualTriage(claim(cmd));
    }
}
```

**Real world:** LaunchDarkly/Unleash at scale; Netflix's feature flags; Amazon's "dark launch".
**Pitfall:** Flag debt — dead toggles accumulate and create combinatorial states. Delete flags after rollout.

## E5. Externalised Configuration

**Problem:** The same image must run in dev/staging/prod with different endpoints and secrets.
**Solution:** Config from the environment, a config server, or a secrets manager; secrets never in git.

```yaml
# application.yml
billing: { url: ${BILLING_URL:http://localhost:8081} }
spring.config.import: optional:configserver:http://config:8888
```

**Real world:** Spring Cloud Config, HashiCorp Vault, AWS Parameter Store, K8s ConfigMaps/Secrets.
**Pitfall:** Secrets in ConfigMaps (not encrypted) or in logs; rotate and scope them.

## E6. Service Mesh

**Problem:** mTLS, retries, traffic shifting, and telemetry wiring for 200 services is unmanageable in code/library form.
**Solution:** Push them to the platform via sidecars/proxies controlled by a control plane.

```yaml
# Istio PeerAuthentication: mTLS everywhere
apiVersion: security.istio.io/v1
kind: PeerAuthentication
metadata: { name: default, namespace: insurance }
spec: { mtls: { mode: STRICT } }
```

**Real world:** Istio at eBay/Airbnb, Linkerd at Microsoft, Consul Connect at banks.
**Pitfall:** Operational complexity; a mesh is not a substitute for good service design.

---

# F. Cross-cutting concerns

## F1. Access Token Propagation

**Problem:** A downstream service must know *who* is calling through five hops.
**Solution:** Validate the JWT at the edge; propagate it (or a derived token) via a `SecurityContext`-aware client interceptor; never trust an unverified header.

```java
@Bean RestClient secure(RestClient.Builder b, OAuth2AuthorizedClientManager m) {
    var interceptor = new OAuth2ClientHttpRequestInterceptor(m);
    interceptor.setClientRegistrationIdResolver(req -> "internal");
    return b.requestInterceptor(interceptor).build();
}
```

```java
@PreAuthorize("hasAuthority('SCOPE_claims.write')")
@PostMapping("/api/claims") ClaimDto open(@RequestBody OpenClaim c) { ... }
```

**Real world:** OAuth2/Keycloak at banks, Auth0/Okta for SaaS, service-to-service OAuth2 client credentials at Google.
**Pitfall:** Forwarding the user token to every service (confused deputy); use scoped tokens and audience checks.

## F2. Gateway Offloading

**Problem:** Every service reimplements TLS termination, auth, CORS, compression, rate limiting.
**Solution:** Do it once at the edge.

```java
@Bean SecurityWebFilterChain chain(ServerHttpSecurity http) {
    return http
        .authorizeExchange(e -> e.pathMatchers("/api/public/**").permitAll().anyExchange().authenticated())
        .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()))
        .build();
}
```

**Real world:** AWS API Gateway authorisers, NGINX ingress, Kong plugins.
**Pitfall:** Assuming the gateway is the only entry point — services must still validate tokens for defence in depth.

## F3. Distributed Tracing

**Problem:** "Which of my 12 services made this request slow?"
**Solution:** Propagate a trace context; each service records spans; a backend stitches them.

```xml
<dependency>
  <groupId>io.micrometer</groupId>
  <artifactId>micrometer-tracing-bridge-otel</artifactId>
</dependency>
<dependency>
  <groupId>io.opentelemetry</groupId>
  <artifactId>opentelemetry-exporter-otlp</artifactId>
</dependency>
```

```yaml
management.tracing.sampling.probability: 0.1
management.otlp.tracing.endpoint: http://otel-collector:4318/v1/traces
```

**Real world:** Google Dapper (the paper), OpenTelemetry adoption everywhere, Jaeger/Tempo at scale.
**Pitfall:** Head-based sampling misses rare errors; combine with tail sampling. Also: no correlation ID in async paths unless you propagate it manually.

## F4. API Versioning

**Problem:** Consumers upgrade on their own schedule; you cannot break them.
**Solution:** Version explicitly (URI, header, or media type), and prefer additive evolution.

```java
@RestController
@RequestMapping("/api/v1/policies")
class PolicyControllerV1 { }

@RestController
@RequestMapping("/api/v2/policies")
class PolicyControllerV2 { }      // v2 adds fields; v1 keeps working
```

**Real world:** Stripe's dated API versions, GitHub's `/v3`, Twilio's versioned paths.
**Pitfall:** Version proliferation. Prefer backward-compatible additions; version only for real breaks.

## F5. Consumer-Driven Contract Testing

**Problem:** Integration tests across services are slow, flaky and late.
**Solution:** Consumers declare expectations; providers verify them in CI.

```java
// Spring Cloud Contract (consumer side) generates the test for the provider
Contract.make(c -> c.request(r -> r.method("GET").url("/api/policies/P-1"))
    .response(r -> r.status(200)
        .body(new PolicyDto("P-1", "ACTIVE", null))
        .headers(h -> h.contentType("application/json"))));

// Provider-side generated test runs on every build
```

**Real world:** Spring Cloud Contract at many enterprises, Pact Broker at financial institutions, used by Amazon teams between services.
**Pitfall:** Contracts that test implementation details rather than behaviour.

---

## G. Pattern-selection cheat sheet

| If the problem is… | Reach for… |
|---|---|
| Where do I draw boundaries? | Business capability / DDD subdomain |
| How do I get out of the monolith? | Strangler Fig + Branch by Abstraction |
| Clients call 20 services | API Gateway (+ BFF per client) |
| A screen needs 4 services' data | API Composition / Aggregator / CQRS read model |
| Services need to know each other's addresses | Service Discovery |
| A multi-step business flow crosses services | Saga (orchestration if ordered/complex, choreography if reactive) |
| DB write + event publish must agree | Transactional Outbox (+ Idempotent Consumer) |
| Duplicates from retries/at-least-once | Idempotency key / dedup table |
| Reads are slow and cross-domain | CQRS + Materialised View |
| Need full audit and replay | Event Sourcing |
| One dependency is slow and kills us | Timeout + Circuit Breaker + Bulkhead + Fallback |
| Traffic spike / abusive client | Rate Limiter, Throttling, Load Shedding |
| Deploy without downtime | Blue-Green or Canary + Feature Toggle |
| Cross-cutting TLS/retry/telemetry at scale | Service Mesh / Sidecar |
| Trust and identity across hops | Access Token propagation + gateway offloading |
| "Why is this request slow?" | Distributed tracing + correlation IDs |
| "You broke my client" | Contract tests + API versioning |

---

## H. Anti-patterns to avoid

| Anti-pattern | Why it hurts | Better |
|---|---|---|
| **Shared database** | Couples deploys and schemas | Database per service |
| **Distributed transaction (2PC)** | Blocks, fragile, poor availability | Saga |
| **Synchronous chain of 6 services** | Latency multiplies, one failure kills all | Async events / composition |
| **Entity service per table** | Chatty CRUD, no domain | Bounded-context services |
| **Nano-service** | Operational overhead per service | Merge into a right-sized service |
| **Smart pipes, dumb endpoints** | Business logic in the gateway/broker | Smart endpoints, dumb pipes |
| **Unbounded retries** | Retry storms, outage amplification | Backoff + jitter + breaker |
| **No idempotency** | Double charges, duplicated emails | Idempotent consumer/key |
| **Silent fallbacks** | Bugs hidden until reconciliation | Metrics on every fallback |
| **Config in the image** | Rebuild per environment | Externalised config |
| **Logging without trace IDs** | Undebuggable across services | Micrometer Tracing + correlation |

---

## I. Further reading

- Chris Richardson — *Microservices Patterns* (the pattern catalogue this document follows, with the `microservices.io` taxonomy).
- Sam Newman — *Building Microservices* and *Monolith to Microservices*.
- Martin Fowler — *MonolithFirst*, *StranglerFigApplication*, *BranchByAbstraction*.
- *Domain-Driven Design* — Eric Evans; *Implementing Domain-Driven Design* — Vaughn Vernon.
- Google SRE Book — golden signals, SLOs, load shedding.
- Spring docs: Spring Cloud Gateway, Spring Cloud OpenFeign, Resilience4j, Spring Modulith, Spring Kafka, Micrometer Tracing.
