# Spring Modulith — runnable modular monolith

One Spring Boot application, one in-memory database, three modules whose boundaries are
enforced by a test, and role-based authorization with `@PreAuthorize` on each module's API.
This is the executable companion to the
[Modulith section](../microservices/04-visual-pattern-atlas.html#modulith) and the
[security section](../microservices/04-visual-pattern-atlas.html#security) of the pattern atlas.

```
com.acme.insurance
├── policy    owns policies; publishes PolicyActivated
├── billing   consumes policy :: api; owns invoices; publishes InvoiceIssued
└── claims    consumes policy :: api + billing :: events; owns coverages
```

| Module | May depend on | Internal packages |
|---|---|---|
| `policy` | — | `policy.internal` |
| `billing` | `policy :: api` | `billing.internal` |
| `claims` | `policy :: api`, `billing :: events` | `claims.internal` |

Each boundary is declared in `package-info.java` and checked by
`src/test/java/com/acme/insurance/ModularityTests.java`, which runs in CI on every change:

```java
@org.springframework.modulith.ApplicationModule(
        displayName = "Billing",
        allowedDependencies = "policy :: api")
package com.acme.insurance.billing;
```

The test does three things:

```java
MODULES.verify();                                        // fails on a boundary or cycle violation
new Documenter(MODULES).writeDocumentation();            // C4/PlantUML into target/spring-modulith-docs
assertThat(MODULES.stream()...).containsExactlyInAnyOrder("policy", "billing", "claims");
```

Importing `com.acme.insurance.policy.internal.PolicyStatus` from `claims` does not just
raise eyebrows — it fails the build:

```
org.springframework.modulith.core.Violations:
- Module 'claims' depends on non-exposed type com.acme.insurance.policy.internal.PolicyStatus within module 'policy'!
```

## The flow

```
POST /api/policies              -> policy saved as DRAFT
POST /api/policies/{id}/activate -> policy ACTIVE + PolicyActivated published in the same tx
                                        |
                                        +--> billing: InvoiceIssued (after commit, own tx)
                                        |        |
                                        |        +--> claims: coverage records invoiceId
                                        +--> claims: coverage opened
```

Consumers use `@ApplicationModuleListener`, which runs **after** the publisher's transaction
commits, asynchronously and in a new transaction. The JDBC event publication registry records
every publication; if a listener throws, its row stays incomplete and is replayed at startup
(`spring.modulith.events.republish-outstanding-events-on-restart: true`). That is the outbox
pattern without a broker, which is the point of the modular monolith: strong consistency
inside, at-least-once delivery between modules.

## Security: roles inside one deployable

Authentication is a JWT from the same issuer as `security-demo/`, validated locally by
`SecurityConfig`; authorization is `@PreAuthorize` on the module APIs. Nothing about the
token changes relative to the microservice example — only the network hop is gone, and the
`SecurityConfig` sits in the root package on purpose (a sub-package would become a fourth
module and fail the boundary test).

| Endpoint | Required authority |
|---|---|
| `GET /api/policies` | `ROLE_POLICY_AGENT` or `ROLE_POLICY_READER` |
| `POST /api/policies`, `POST /api/policies/{id}/activate` | `ROLE_POLICY_AGENT` |
| `GET /api/invoices` | `ROLE_BILLING_CLERK` or `ROLE_BILLING_MANAGER` |
| `GET /api/coverages` | `ROLE_CLAIMS_ADJUSTER` |

The `region` claim used for record-level rules in `security-demo/claims-service` is not
needed here: there is one database and one query, so `@PreAuthorize` covers the module.

## Run it

Needs JDK 21+. No Docker, no external database.

```bash
cd spring-modulith-demo
./mvnw spring-boot:run
```

Every endpoint except `/actuator/health` needs a token. Start the demo issuer from the
sibling project and ask for this app's audience:

```bash
# terminal 2
cd ../security-demo/auth-service && ./mvnw spring-boot:run

TOKEN=$(curl -s localhost:9000/api/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"policy-agent","password":"agent-password","audience":"spring-modulith-demo"}' \
  | python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])')
```

Then:

```bash
# create a DRAFT policy
curl -s -X POST localhost:8080/api/policies \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"holder":"Ada Lovelace","premium":120.00}'
# {"id":"...","holder":"Ada Lovelace","premium":120.00,"status":"DRAFT"}

# activate it; billing and claims react asynchronously
curl -s -X POST localhost:8080/api/policies/<id>/activate -H "Authorization: Bearer $TOKEN"

# a policy reader may list policies but not create them (403)
READER_TOKEN=$(curl -s localhost:9000/api/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"policy-reader","password":"reader-password","audience":"spring-modulith-demo"}' \
  | python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])')
curl -s localhost:8080/api/policies -H "Authorization: Bearer $READER_TOKEN"

# invoices and coverages reject a token without their role (403)
curl -s localhost:8080/api/invoices -H "Authorization: Bearer $TOKEN"
curl -s localhost:8080/api/coverages -H "Authorization: Bearer $TOKEN"
```

## Test it

```bash
./mvnw -B -ntp verify
```

| Test | What it proves |
|---|---|
| `ModularityTests` | no illegal module dependencies, no cycles; docs generated |
| `billing.InvoiceIssuedOnActivationTests` | `@ApplicationModuleTest` slice: a `PolicyActivated` event produces an invoice |
| `claims.CoverageFollowsPolicyAndInvoiceTests` | coverage opens on activation and records the invoice id |
| `ApiSecurityTests` | 401 without a token; 403 when a role does not match the module; 200 when it does |

The two slice tests use `@ApplicationModuleTest` + `Scenario`, so they boot only the module
under test and its declared dependencies — not the whole application.

## Deliberately simple

- H2 in memory with `ddl-auto: create-drop`; the `EVENT_PUBLICATION` table is created by
  `spring.modulith.events.jdbc.schema-initialization.enabled=true`. A production setup would
  let Flyway (or another migration tool) own that table and turn auto-initialization off.
- The shared HS256 secret is a demo default (`MODULITH_TOKEN_SECRET` overrides it); production
  points the decoder at a JWKS URI and holds only public key material.
- No saga/compensation and no external broker. The saga version of the same domain lives in
  [`../saga-outbox-demo`](../saga-outbox-demo/README.md); this project exists to show the
  *in-process* alternative and the boundary enforcement that comes with it.
