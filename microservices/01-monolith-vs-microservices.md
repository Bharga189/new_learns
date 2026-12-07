# Monolith vs. Microservices

> Part 1 of the *Microservices Deep Drive*.
> Related: [Migration rules](02-monolith-to-microservices-migration.md) · [Design patterns](03-microservice-design-patterns.md)

---

## 1. The one-paragraph answer

A **monolith** is one deployable unit — one process, one build artifact, one database — containing all the business capabilities of an application. A **microservice architecture** is a set of small, independently deployable services, each owning one business capability and its own data, communicating over the network (HTTP/gRPC/messaging).

Neither is "better". They optimise for different things:

| | Monolith optimises for | Microservices optimise for |
|---|---|---|
| Change cost | Simplicity of change *inside a module* | Independence of change *across teams* |
| Scaling | Simplicity of operation | Selective scaling of hot paths |
| Failure | Fewer moving parts | Isolation of failure domains |
| Team size | 1–10 developers | Many teams (Conway's Law territory) |

Microservices are a **sociotechnical** pattern as much as a technical one. They buy **organisational scalability** at the price of **distributed-systems complexity**. If you do not need the former, you are paying the latter for nothing.

---

## 2. What exactly is a monolith?

### 2.1 Single-process monolith

One Spring Boot application, one `java -jar app.jar`, one relational schema. All layers for all features live in one Maven/Gradle module.

```
insurance-app/
├── src/main/java/com/acme/insurance/
│   ├── policy/        # policy issuance, renewal
│   ├── claims/        # claim intake, adjudication
│   ├── billing/       # premiums, invoices
│   ├── customer/      # KYC, profiles
│   └── InsuranceApplication.java
├── src/main/resources/
│   ├── application.yml
│   └── db/migration/  # one Flyway history for the whole app
└── pom.xml
```

**Properties**

- A method call between `claims` and `billing` is a **local, in-memory, transactional** call.
- A database join between `policy` and `claim` tables is **free and atomic**.
- A bug in `billing` can take down `claims` — they share a JVM, a heap, a thread pool and a connection pool.
- Deploying a one-line fix redeploys everything.
- Debugging is a single stack trace and a single log stream.

### 2.2 Modular monolith

The same single deployable, but with **hard internal boundaries** enforced by the compiler or build: separate packages/modules, no reaching into another module's internals, communication through published interfaces and domain events.

With Spring Boot 3 + **Spring Modulith**:

```java
// package structure == module boundaries
com.acme.insurance
├── policy          // @ApplicationModule
├── claims
├── billing
└── customer

// claims/package-info.java
@org.springframework.modulith.ApplicationModule(
        allowedDependencies = {"policy :: api", "billing :: events"})
package com.acme.insurance.claims;
```

```java
// claims only sees policy's published API, never its entities or repositories
import com.acme.insurance.policy.api.PolicyQueryApi;
```

Spring Modulith verifies the boundaries in a test:

```java
@Test
void modulesRespectBoundaries() {
    ApplicationModules.of(InsuranceApplication.class).verify();
}
```

This is the recommended **stepping stone**: it gives you most of the modularity benefit now, and every module is already a candidate service if you ever need one.

**Pros:** one deployable, one database and one ACID transaction; boundary refactors are IDE renames; low operational and debugging cost; boundaries are verified in CI rather than in review.

**Cons:** one release train and one blast radius; you scale the whole application; one migration history and (normally) one JVM stack; and the rules are only as strict as the declared `allowedDependencies`.

For the code walkthrough, a three-way comparison table and the full pros/cons, see the
[Spring Modulith section of the visual atlas](04-visual-pattern-atlas.html#modulith). A
runnable version of this section — three modules, domain events and a boundary test that
runs in CI — is in [`spring-modulith-demo`](../spring-modulith-demo/README.md).

### 2.3 Distributed monolith (the anti-pattern)

Many services, but they must be **deployed together**, share a database, or call each other synchronously in long chains. You get all the operational cost of microservices and none of the independence. Symptoms:

- "We can't release `orders` without `inventory` and `payments`."
- One shared `insurance_db` with cross-service joins.
- A request fans out through 8 synchronous hops.
- One service's downtime cascades everywhere (no timeouts/circuit breakers).

If your target architecture looks like this, stop and fix the boundaries first — splitting further makes it worse.

---

## 3. What exactly is a microservice?

There is no universal definition, but the properties below are what engineers actually mean:

1. **Single business capability** — organised around a business domain (policy issuance), not a technical layer (the "service layer").
2. **Independently deployable** — its own build pipeline, its own release cadence, its own process.
3. **Owns its data** — private database/schema; no other service reads its tables. Access is via API or events.
4. **Communicates over the network** — REST, gRPC, or asynchronous messaging; contracts are explicit and versioned.
5. **Small enough to own** — "small" is measured in *team cognitive load*, not lines of code. A service one team can own end-to-end is the right size (often called the **two-pizza team** heuristic).
6. **Designed for failure** — timeouts, retries, circuit breakers, bulkheads, health checks, graceful degradation.
7. **Decentralised governance** — teams choose their own language, framework version and datastore where justified.
8. **Observable** — metrics, structured logs, distributed traces, correlation IDs.
9. **Automated delivery** — CI/CD, containers, infrastructure as code. You cannot do microservices with manual deploys.

### What a microservice is *not*

- Not "a REST controller per entity".
- Not "one service per database table" (that is a distributed monolith).
- Not "we use Kubernetes, therefore we are microservices".
- Not automatically "cloud-native" or "scalable".

---

## 4. Side-by-side comparison

| Dimension | Monolith | Microservices |
|---|---|---|
| **Deployable unit** | 1 artifact | N artifacts, deployed independently |
| **Release cadence** | Whole app released together | Per-service |
| **Team ownership** | Shared codebase | One team per service ("you build it, you run it") |
| **Data** | One schema, ACID transactions, joins | Database per service, no joins, eventual consistency |
| **Inter-service call** | In-process method call (~ns) | Network call (~ms), can fail, times out, is partial |
| **Transaction** | Local `@Transactional` across modules | Sagas / outbox / compensation |
| **Scaling** | Scale the whole app (vertical or N copies) | Scale only the hot service |
| **Failure mode** | All-or-nothing; one OOM kills everything | Partial; a dead service degrades a feature |
| **Latency** | Lowest | Higher (serialisation + network hops) |
| **Testing** | In-process integration tests | Contract + consumer-driven tests, environment-heavy E2E |
| **Debugging** | One stack trace | Distributed trace across N services |
| **Tech stack** | One, enforced | Polyglot allowed |
| **Operational cost** | Low: 1 app, 1 DB, 1 log stream | High: orchestration, service mesh, observability, on-call |
| **Refactoring across boundaries** | Cheap (IDE rename) | Expensive (contract change + coordinated deploy) |
| **Best fit** | Small teams, unclear domain, early stage | Large orgs, well-understood domain, high scale |

---

## 5. Monolith — pros and cons

### Pros

- **Cheapest to start.** One repo, one pipeline, one runtime, one database.
- **Strong consistency for free.** A claim and its audit record are written in one ACID transaction.
- **Fast in-process calls.** No serialisation, no network, no partial failure.
- **Easy refactoring.** Move a class, rename a method; the compiler finds every caller.
- **Simple debugging.** One log, one trace, one breakpoint.
- **Simple testing.** `@SpringBootTest` covers the whole flow.
- **No distributed-systems tax.** No service discovery, no saga, no idempotency keys, no message broker to operate (unless you already need one).
- **Cheap to run.** A single 2 GB container can serve a surprisingly large business.

### Cons

- **Coupling over time.** Without enforcement, modules leak into each other; the "big ball of mud".
- **Deployment coupling.** A typo in `billing` blocks release of `claims`.
- **Blast radius.** Memory leak, thread-pool exhaustion or a runaway query in one module degrades everything.
- **Scaling is coarse.** A CPU-heavy report job forces you to scale the whole app; you cannot scale just the search path.
- **Build/test time grows** with the codebase (though incremental builds and test selection mitigate this).
- **Technology lock-in.** One Spring Boot version, one language, one DB for everybody.
- **Team contention.** Many teams in one repo means merge conflicts, shared release trains, and slow coordination.
- **Hard to isolate ownership.** Nobody feels responsible for the whole; everyone feels responsible for their corner.

---

## 6. Microservices — pros and cons

### Pros

- **Independent deploys.** A team ships 10× a day without asking anyone.
- **Independent scaling.** Scale `checkout` for Black Friday; leave `reporting` at 1 replica.
- **Fault isolation.** A dead `recommendations` service renders a placeholder; checkout still works.
- **Team autonomy & ownership.** Clear boundaries, clear on-call, "you build it, you run it".
- **Polyglot where it pays.** A team may use Go for a high-throughput gateway, Kotlin for a service, Python for ML.
- **Targeted technology upgrades.** Upgrade Spring Boot per service, one at a time.
- **Smaller, faster codebases.** Better cognitive load per service; faster builds and tests.
- **Independent data models.** Each service stores data in the shape its domain needs.
- **Reusability via contracts.** A well-designed `customer` service is reusable by claims, billing and mobile.

### Cons

- **Distributed systems are hard.** Partial failure, retries, duplicate messages, clock skew, network partitions.
- **No ACID across services.** You need sagas, compensation and idempotency — real engineering effort.
- **Operational overhead.** Containers, orchestration, service discovery, config, secrets, mesh, observability, on-call rotations.
- **Higher latency.** Every hop costs milliseconds; chatty designs multiply it.
- **Expensive refactoring.** Changing a boundary means changing contracts and coordinating releases.
- **Testing complexity.** Integration, contract and end-to-end tests; flaky environments.
- **Data duplication and consistency lag.** Denormalised read models, eventual consistency, reconciliation jobs.
- **Debugging is cross-service.** You need tracing, correlation IDs and log aggregation to answer "why did this order fail?".
- **Organisational prerequisites.** Without DevOps maturity, CI/CD and platform support, microservices stall.
- **The "distributed monolith" trap** is easy to fall into and worse than either extreme.

---

## 7. The differences that actually bite

1. **Calls can fail.** `billingService.charge()` in a monolith cannot throw `SocketTimeoutException`; over HTTP it can, *after* having charged the card. Every remote call needs timeout, retry policy and idempotency.
2. **Transactions span services.** `@Transactional` no longer saves you. You need a saga or an outbox.
3. **Data is no longer joinable.** You cannot `JOIN` across services. You denormalise, replicate via events, or call APIs — and accept lag.
4. **Consistency becomes eventual.** "The order is placed but the email is not sent yet" is normal and must be a designed state, not a bug.
5. **Deployment becomes a compatibility problem.** Two versions of a service run simultaneously during rollout; contracts must be backward compatible.
6. **Ownership becomes explicit.** A monolith's shared code has no owner; a service without an owner is an orphan that rots.
7. **Observability becomes mandatory.** You cannot `tail -f` your way through 12 services.

---

## 8. When *not* to use microservices

Do not start with microservices when:

- The domain is not yet understood — you will draw the wrong boundaries, and boundaries are expensive to move.
- The team is small (< ~10–15 engineers). Coordination cost is low; you would be paying distributed-systems tax for nothing.
- There is no CI/CD, no container platform, no central logging/tracing.
- A single database and vertical scaling still meet the load (they do more often than people admit).
- You cannot afford on-call for N services.

**Monolith-first is a legitimate, mainstream strategy** (Martin Fowler's *MonolithFirst*). Build a modular monolith, enforce module boundaries, and extract services when a real force appears: a scaling hotspot, a team that needs independent releases, a compliance boundary, or a genuinely different data model.

---

## 9. What the industry actually did

- **Amazon** moved from a monolith to service-oriented architecture in the early 2000s, and mandated "**you build it, you run it**" and service interfaces for all data. That culture, not the topology, is what scaled.
- **Netflix** migrated from a monolithic Java app to hundreds of services, and built (or popularised) Eureka, Ribbon, Hystrix, Zuul and later the Spring Cloud ecosystem.
- **Uber** grew a monolith, then split it into thousands of microservices, and later introduced **DOMA** (Domain-Oriented Microservice Architecture) because the service graph had become unmanageable — grouping services into domains with gateways.
- **Shopify** deliberately stays a **modular monolith** (Rails) with strong component boundaries at enormous scale.
- **Segment** famously reversed a 140-service microservice architecture back into a monolith ("Goodbye Microservices") because operational cost outweighed the benefit for their team size.
- **Amazon Prime Video** published (2023) a well-known case of moving a monitoring service from a distributed serverless design back to a **monolith**, cutting cost by ~90%. Their conclusion was not "microservices bad" but "**scale-driven decomposition was wrong for that workload**".

The lesson: **the topology must follow the forces** (team size, scaling profile, release cadence, failure isolation), not fashion. And the same organisation can and should hold both shapes at once.

---

## 10. The same domain in Java/Spring, both ways

### Monolith (single Spring Boot app)

```java
@RestController
@RequestMapping("/api/policies")
class PolicyController {
    private final PolicyService policies;      // same JVM
    private final BillingService billing;      // same JVM
    private final ClaimService claims;         // same JVM

    @PostMapping
    @Transactional                              // one ACID transaction
    PolicyDto issue(@RequestBody IssuePolicyRequest req) {
        var policy = policies.issue(req);
        billing.createFirstInvoice(policy);     // in-process, atomic
        claims.openCoverage(policy);            // in-process, atomic
        return PolicyDto.from(policy);
    }
}
```

### Microservices (three Spring Boot apps)

```java
// policy-service
@RestController
@RequestMapping("/api/policies")
class PolicyController {
    private final PolicyService policies;
    private final BillingClient billing;       // OpenFeign / RestClient
    private final ClaimClient claims;

    @PostMapping
    PolicyDto issue(@RequestBody IssuePolicyRequest req) {
        var policy = policies.issue(req);      // local transaction commits
        billing.createFirstInvoice(policy.id()); // remote: can fail/timeout
        claims.openCoverage(policy.id());        // remote: can fail/timeout
        return PolicyDto.from(policy);
    }
}
```

The second version is *not* a correct microservice design, and that is the point: the naive translation is **worse**. Making it correct requires the patterns in [part 3](03-microservice-design-patterns.md) — an orchestrating saga, idempotent endpoints, retries, timeouts, and an outbox so the invoice is eventually created even if billing is down.

---

## 11. Decision checklist

Ask these in order. Stop at the first "no".

1. Do we have a domain that is understood well enough to draw boundaries? (If no → modular monolith.)
2. Do we have multiple teams that genuinely need independent releases? (If no → modular monolith.)
3. Do we have CI/CD, containers, central logging and tracing? (If no → build those first.)
4. Is there a concrete force — scaling hotspot, failure isolation, compliance, heterogeneous tech — that a modular monolith cannot satisfy? (If no → stay modular.)
5. Can we staff on-call and a platform team? (If no → do not split.)

If all are "yes", extract **one service at a time**, starting with the least risky, highest-force candidate, using the [Strangler Fig pattern](02-monolith-to-microservices-migration.md).

---

## 12. Key takeaways

- Monolith and microservices are **trade-offs**, not maturity levels.
- The real difference is **where the boundaries live**: in the compiler (modules) or on the network (services).
- Microservices buy **organisational scalability** and **failure isolation**; they cost **distributed-systems complexity** and **operational overhead**.
- **Modular monolith first** is usually the right first step, and sometimes the right final step.
- A **distributed monolith** is the worst of both worlds — avoid it at all costs.
- Never split without a force, a measurement and a migration plan.

---

**Next:** [Monolith → microservices migration rules](02-monolith-to-microservices-migration.md)
