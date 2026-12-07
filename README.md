# microsercices-deep-drive

A collection of Spring Boot learning material, runnable demos, and pattern catalogues
focused on microservices, saga orchestration, transactional outbox, modular monoliths,
and role-based security — all without Docker or external dependencies.

## Branch & Stack

| Item | Value |
|---|---|
| Branch | `microsercices-deep-drive` |
| Stack | Java 21, Spring Boot 3.5.16, PostgreSQL, Flyway, Spring Kafka, Resilience4j |

## Projects at a Glance

| Project | Description | Ports | Key Tests | Build Command |
|---|---|---|---|---|
| `microservices/` | Pattern catalogue — 3 Markdown guides + animated HTML atlas (self‑contained) | — | — | `./mvnw test` in `microservices/` |
| `saga-outbox-demo/` | 3‑service saga with orchestration, transactional outbox, Kafka relay, compensation, duplicate‑delivery dedup | 8081/8082/8083 | 23 tests (policy 6, billing 8, claims 5, service‑auth 4) — 0 failures | `./mvnw test` |
| `spring-modulith-demo/` | Modular monolith: policy/billing/claims modules in one app, boundary enforced by `ModularityTests` | 8080 | `ModularityTests`, `InvoiceIssuedOnActivationTests`, `CoverageFollowsPolicyAndInvoiceTests`, `ApiSecurityTests` — 10 tests | `./mvnw -B -ntp verify` |
| `security-demo/` | Three services (auth, claims, gateway) with JWT auth, scopes, record‑level rules, Spring Cloud Gateway edge | 9000/9101/9100 | 25 tests (auth 7, claims 14, gateway 4) — 0 failures; end‑to‑end over real HTTP | `./mvnw -B -ntp test` |

## Quick Build & Test

All projects use the wrapper `./mvnw` (Maven 3.9.x). No Docker is required; every test and demo runs with embedded PostgreSQL and embedded Kafka where applicable.

### Build everything (light — compiles, skips tests)

```bash
./mvnw -B -ntp install -DskipTests
```

### Run all tests (the definitive verification)

```bash
# saga sample
cd saga-outbox-demo && ./mvnw -B -ntp test

# modular monolith
cd spring-modulith-demo && ./mvnw -B -ntp verify

# security sample
cd security-demo && ./mvnw -B -ntp test
```

### Run a single project's tests from repo root

```bash
cd saga-outbox-demo  && ./mvnw -B -ntp test
cd spring-modulith-demo && ./mvnw -B -ntp verify
cd security-demo     && ./mvnw -B -ntp test
```

## Running the Runnable Demos

### Saga outbox (no Docker)

```bash
cd saga-outbox-demo
# Point DB_URL at a PostgreSQL instance and use HTTP transport
export DB_URL=jdbc:postgresql://localhost:5432/insurance
export OUTBOX_TRANSPORT=http
# Then run each service:
./mvnw spring-boot:run &   # policy-service on :8081
./mvnw spring-boot:run &   # billing-service on :8082
./mvnw spring-boot:run &   # claims-service on :8083
# Create a policy:
curl -s -X POST localhost:8081/api/policies -H 'Content-Type: application/json' -d '{"customerId":"C-100","coverageAmount":1500.00}'
```

### Role‑based security (no Docker, three terminals)

```bash
# terminal 1 — auth service
cd security-demo/auth-service   && ./mvnw spring-boot:run   # :9000

# terminal 2 — claims service
cd security-demo/claims-service && ./mvnw spring-boot:run   # :9101

# terminal 3 — gateway (edge)
cd security-demo/gateway        && ./mvnw spring-boot:run   # :9100

# Mint a token (adjuster)
TOKEN=$(curl -s localhost:9000/api/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"adjuster","password":"adjuster-password"}' \
  | python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])')

# Call the claims API through the edge
curl -s localhost:9100/api/coverages -H "Authorization: Bearer $TOKEN"

# Call claims-service directly
curl -s localhost:9101/api/coverages -H "Authorization: Bearer $TOKEN"
```

See each project's own `README.md` for full run‑instructions, measured results, and the test matrix.

## CI Workflows

Three GitHub Actions CI pipelines (`.github/workflows/`):

| Workflow | Triggers | What it runs |
|---|---|---|
| `.github/workflows/saga-outbox-demo-ci.yml` | pushes to `microsercices-deep-drive` | `./mvnw test` in the saga sample (23 tests) |
| `.github/workflows/spring-modulith-demo-ci.yml` | pushes to `microsercices-deep-drive` | `./mvnw verify` in the modular monolith (module boundaries + API security) |
| `.github/workflows/security-demo-ci.yml` | pushes to `microsercices-deep-drive` | `./mvnw test` in the security sample (25 tests) |

All three pipelines run on every commit and pull request. They are also triggered from the single `./mvnw test` / `./mvnw verify` commands above.

## Key Guidelines & Notes

- **No Docker / no external IdP** — all demos run with embedded databases and shared HS256 secrets set via `application.yml` env overrides (`AUTH_TOKEN_SECRET`, `CLAIMS_TOKEN_SECRET`, `GATEWAY_TOKEN_SECRET`).
- **Service‑to‑service auth** is provided by the new `service-auth` module in the saga sample: audience‑scoped HS256 JWTs, cached until 30 s before expiry, attached to every downstream RestClient call via an interceptor.
- **Gateway edge** authenticates the caller and routes **only** `/api/coverages/**`; `/internal/**` is intentionally not published. The gateway forwards the caller's own token so the downstream service still authorizes the real identity.
- **Modular monolith** boundary enforcement is via `ModularityTests` (`ApplicationModules.of(...).verify()`). Importing a non‑exposed type from another module fails the build.
- **Pattern catalogue** (`microservices/03-microservice-design-patterns.md`) documents 43 patterns with real Spring Boot examples, trade‑offs, and pitfalls. The animated atlas (`microservices/04-visual-pattern-atlas.html`) turns them into self‑contained visuals.
- **Deliberate simplifications** (one PostgreSQL role for all databases, symmetric HS256, in‑memory users, etc.) are teaching choices — each is a natural next exercise for production evolution.
- **CI is the source of truth** — `./mvnw test` / `./mvnw verify` must pass on every commit. All 58 tests across the three samples (23 + 10 + 25) produce 0 failures without Docker.

## Repository Map

```
microservices/                      learning material
  01-monolith-vs-microservices.md
  02-monolith-to-microservices-migration.md
  03-microservice-design-patterns.md
  README.md                         index + reading order
  04-visual-pattern-atlas.html      animated pattern atlas

saga-outbox-demo/
  contracts/                        DTOs and event records
  service-auth/                     audience‑scoped token minter/validator
  policy-service/                   saga orchestrator, outbox, relay
  billing-service/                  invoice writes + Kafka consumer
  claims-service/                   coverage writes + Kafka consumer
  README.md                         run instructions, test matrix

spring-modulith-demo/
  policy/billing/claims             modules with boundary tests
  README.md                         run instructions, security, test matrix

security-demo/
  auth-service/                     signs JWTs: user login + client credentials
  claims-service/                   resource server: roles, scopes, per‑record rules
  gateway/                          Spring Cloud Gateway: edge authn, routes /api/coverages/**
  README.md                         run instructions, walkthrough, test matrix

BRIEFING.md                         this file (branch overview)
.github/workflows/                  CI pipelines
```