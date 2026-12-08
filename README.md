# microsercices-deep-drive / agentc-deep-drive

A collection of Spring Boot learning material, runnable demos, and pattern catalogues
focused on microservices, saga orchestration, transactional outbox, modular monoliths,
role-based security, and **agentic development** — all without Docker or external
dependencies.

## Branch & Stack

| Item | Value |
|---|---|
| Branch | `agentc-deep-drive` (created from `main`) |
| Stack | Java 21, Spring Boot 3.5.16, PostgreSQL, Flyway, Spring Kafka, Resilience4j |

## Projects at a Glance

| Project | Description | Ports | Key Tests | Build Command |
|---|---|---|---|---|
| `microservices/` | Pattern catalogue — 3 Markdown guides + animated HTML atlas (self‑contained) | — | — | `./mvnw test` in `microservices/` |
| `agentic/` | Agentic developer learning material — design patterns, communication, Freebuff architecture, step-by-step guide | — | — | (documentation only) |
| `saga-outbox-demo/` | 3‑service saga with orchestration, transactional outbox, Kafka relay, compensation, duplicate‑delivery dedup | 8081/8082/8083 | 23 tests (policy 6, billing 8, claims 5, service‑auth 4) — 0 failures | `./mvnw test` |
| `spring-modulith-demo/` | Modular monolith: policy/billing/claims modules in one app, boundary enforced by `ModularityTests` | 8080 | `ModularityTests`, `InvoiceIssuedOnActivationTests`, `CoverageFollowsPolicyAndInvoiceTests`, `ApiSecurityTests` — 10 tests | `./mvnw -B -ntp verify` |
| `security-demo/` | Three services (auth, claims, gateway) with JWT auth, scopes, record‑level rules, Spring Cloud Gateway edge | 9000/9101/9100 | 25 tests (auth 7, claims 14, gateway 4) — 0 failures; end‑to‑end over real HTTP | `./mvnw -B -ntp test` |

## Quick Build & Test

All projects use the wrapper `./mvnw` (Maven 3.9.x). No Docker is required; every test and demo runs with embedded PostgreSQL and embedded Kafka where applicable.

```bash
# saga sample
cd saga-outbox-demo && ./mvnw -B -ntp test

# modular monolith
cd spring-modulith-demo && ./mvnw -B -ntp verify

# security sample
cd security-demo && ./mvnw -B -ntp test
```

## Agentic Developer Learning Material

The `agentic/` directory contains a complete learning path for building AI agents that act
as software engineers inside Freebuff:

| File | Topic |
|---|---|
| `agentic/README.md` | Index, reading order, Freebuff-only constraint |
| `agentic/01-what-is-agentic-development.md` | Definition, agent loop, vocabulary, when (not) to use |
| `agentic/02-agent-design-patterns.md` | 14 design patterns (ReAct, Plan-and-Execute, Reflection, Orchestrator/Worker, Pipeline, Debate, Swarm, Hierarchical, memory, guardrails) |
| `agentic/03-agent-communication.md` | Communication models, message schema, hand-off protocol, anti-patterns |
| `agentic/04-freebuff-agent-architecture.md` | Freebuff runtime model, tool surface, guardrails, multi-agent simulation |
| `agentic/05-step-by-step-guide.md` | 10-step playbook + pitfalls + agent prompt template |
| `agentic/06-learning-content-agents.md` | Three-agent learning-library pipeline (research → curriculum → documentation), hand-off contracts, quality gates G1–G3 |

### Freebuff-only constraint

All agents, tools, and communication channels described here are **Freebuff-only**:

- Agents are defined, registered, and invoked through Freebuff.
- Tools come from the Freebuff tool surface (file reads, terminal, search, web, images, …).
- Inter-agent communication happens inside the Freebuff runtime — no external broker.
- Credentials and external service calls are mediated by Freebuff (`gravity_index`, `render_ui`).

## CI Workflows

Three GitHub Actions CI pipelines (`.github/workflows/`):

| Workflow | Triggers | What it runs |
|---|---|---|
| `.github/workflows/saga-outbox-demo-ci.yml` | pushes to `microsercices-deep-drive` | `./mvnw test` in the saga sample (23 tests) |
| `.github/workflows/spring-modulith-demo-ci.yml` | pushes to `microsercices-deep-drive` | `./mvnw verify` in the modular monolith |
| `.github/workflows/security-demo-ci.yml` | pushes to `microsercices-deep-drive` | `./mvnw test` in the security sample (25 tests) |

## Repository Map

```
agentic/                            agentic developer learning material (NEW)
  README.md                         index + reading order
  01-what-is-agentic-development.md
  02-agent-design-patterns.md
  03-agent-communication.md
  04-freebuff-agent-architecture.md
  05-step-by-step-guide.md
  06-learning-content-agents.md
learn/                              generated course libraries, one folder per topic slug
  spring-boot-actuator-observability/  three-agent pipeline output (sources, brief, path, docs, diagrams, site.html)
microservices/                      microservices learning material
  01-monolith-vs-microservices.md
  02-monolith-to-microservices-migration.md
  03-microservice-design-patterns.md
  README.md
  04-visual-pattern-atlas.html
saga-outbox-demo/                   saga with outbox pattern (3 services)
spring-modulith-demo/               modular monolith (3 modules, 1 app)
security-demo/                      JWT auth + gateway edge (3 services)
BRIEFING.md                         branch overview
.github/workflows/                  CI pipelines
```