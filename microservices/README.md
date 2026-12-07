# Microservices Deep Drive

A practical, Java/Spring Boot-oriented study of microservice architecture: when to use it, how to get there from a monolith, and the patterns that make it work.

> New to the branch? Start with the [branch briefing](../BRIEFING.md) — it summarises all
> three guides and the runnable sample on one page.

## Contents

| Doc | What it covers |
|---|---|
| [01 — Monolith vs. Microservices](01-monolith-vs-microservices.md) | Definitions, modular monolith, distributed monolith, side-by-side comparison, pros/cons of each, the differences that actually bite, when *not* to split, real-world evidence (Amazon, Netflix, Uber, Shopify, Segment), decision checklist. |
| [02 — Migration Rules](02-monolith-to-microservices-migration.md) | Prerequisites, the 15 fundamental rules, decomposition checklist, the 7-phase Strangler Fig flow, common failures, Spring Boot tooling, definition of done. |
| [03 — Design Patterns](03-microservice-design-patterns.md) | The full pattern catalogue in six groups — decomposition, communication, data, resilience, deployment, cross-cutting — each with a Spring Boot example, real-world usage and pitfalls, plus a selection cheat sheet and anti-patterns. |
| [04 — Visual Pattern Atlas (HTML)](04-visual-pattern-atlas.html) | Open in a browser. Nine animated flow diagrams (sync vs async, gateway + discovery, saga success and compensation, outbox relay, circuit breaker, CQRS, retry/backoff), all 43 patterns with real-time examples and trade-offs, the cheat sheet, an interactive problem-to-pattern picker, a six-question self-check, explained Spring Config Server and Cloud Gateway examples, a Spring Modulith section with a three-way comparison, code and pros/cons, and a role-based security section that builds up four Spring Boot approaches — resource servers with audience checks, method security, gateway token relay and client-credentials calls — plus a comparison table and security tests. No dependencies — works offline. |

## Runnable sample

[`saga-outbox-demo`](../saga-outbox-demo) implements patterns C2, C3 and C4 from doc 03 as three Spring Boot services: an orchestrated saga across policy/billing/claims, a transactional outbox with a `SKIP LOCKED` relay, and idempotent consumers. Each service owns a PostgreSQL schema managed by Flyway; a Compose file starts the database, and the tests run against an embedded PostgreSQL without Docker.

[`spring-modulith-demo`](../spring-modulith-demo) is the in-process alternative: the same policy/billing/claims domain as three Spring Modulith modules in one deployable and one H2 database. Domain events connect the modules after commit, and `ModularityTests` fails the build when a module imports another module's internals — the boundary check runs in CI on every change. It also enforces roles with `@PreAuthorize` on each module's API, using tokens from the security sample.

[`security-demo`](../security-demo) makes the atlas security section runnable: an `auth-service` that signs JWTs carrying roles, scopes, region and audience, and a `claims-service` that validates them locally and applies `@PreAuthorize` at three levels — role, scope, and a record rule (own region, approve only `OPEN` claims, settle up to a limit). Negative cases — 401, wrong role, wrong region, wrong audience — are covered by tests and work against the running apps with no Docker or external IdP. A Spring Cloud Gateway edge (`:9100`) now authenticates at the boundary and forwards the caller's token; only `/api/coverages/**` is routed.

## Reading order

1. **New to the topic?** Read 01, then skim the pattern names in 03.
2. **Planning a migration?** Read 02 end-to-end and fill in the candidate-scoring table for your own system.
3. **Implementing?** Use 03 as a reference; each pattern is self-contained.

## The five ideas that matter most

1. **Microservices are a trade-off, not an upgrade.** They buy team independence and fault isolation; they cost distributed-systems complexity.
2. **Boundaries follow business capabilities, not technical layers.** Wrong boundaries produce a distributed monolith — the worst outcome.
3. **A service owns its data.** Shared tables couple deploys and defeat the whole exercise.
4. **No distributed ACID.** Use sagas with compensation, and a transactional outbox for reliable events.
5. **Migrate one capability at a time behind a Strangler Fig façade, with rollback available at every phase.**

## Stack referenced

Java 21 · Spring Boot 3.x · Spring Cloud Gateway · Spring Cloud OpenFeign · Resilience4j · Spring Kafka · Micrometer Tracing / OpenTelemetry · Spring Modulith · Flyway · Testcontainers · Kubernetes / Istio.
