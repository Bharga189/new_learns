# Role-based security across services — runnable

Two Spring Boot applications that make the security section of the
[pattern atlas](../microservices/04-visual-pattern-atlas.html#security) executable:

```
auth-service    :9000   signs HS256 JWTs with roles, scopes, region and audience
claims-service  :9101   validates the JWT locally and authorizes with @PreAuthorize
```

No Docker, no Keycloak, no external database. The issuer exists only so the demo can mint
real tokens; in production it is Keycloak, Entra ID, Auth0 or a Spring Authorization Server.

## What the two services demonstrate

| Layer | Where it lives | Example |
|---|---|---|
| Signature, expiry, issuer, **audience** | `SecurityConfig#jwtDecoder` | a token minted for `spring-modulith-demo` is rejected here with 401 |
| Roles → `ROLE_*` authorities | `SecurityConfig#jwtAuthenticationConverter` | `roles: ["CLAIMS_ADJUSTER"]` → `hasRole('CLAIMS_ADJUSTER')` |
| Coarse endpoint rule | `CoverageController` | `hasAnyRole('CLAIMS_VIEWER', 'CLAIMS_ADJUSTER')` |
| Action scope | `CoverageController#approve` | `hasAuthority('SCOPE_claims.approve')` |
| Record and amount rule | `CoverageAccess` | own region, `OPEN` to approve, ≤ 50 000 to settle |
| Machine caller | `/internal/**` + `/api/service-token` | `ROLE_SERVICE` **and** `SCOPE_coverages.read` |

The negative cases are the interesting ones: a viewer can read but not approve, an adjuster
can approve their own region and gets 403 on someone else's, and a user token cannot call
the internal endpoint even with the right role name.

## Run it

Needs JDK 21+. Two terminals:

```bash
cd security-demo/auth-service   && ./mvnw spring-boot:run
cd security-demo/claims-service && ./mvnw spring-boot:run
```

Mint tokens (the accounts live in `DemoAccounts`; passwords are demo-only):

```bash
TOKEN=$(curl -s localhost:9000/api/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"adjuster","password":"adjuster-password"}' \
  | python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])')
```

Then:

```bash
# no token -> 401
curl -i localhost:9101/api/coverages

# EU adjuster sees only EU records
curl -s localhost:9101/api/coverages -H "Authorization: Bearer $TOKEN"

# approve the EU coverage
curl -s -X POST localhost:9101/api/coverages/11111111-1111-1111-1111-111111111111/approve \
  -H "Authorization: Bearer $TOKEN"

# settle it; over 50 000 is 403 by policy, not by role
curl -s -X POST "localhost:9101/api/coverages/11111111-1111-1111-1111-111111111111/settle?amount=60000" \
  -H "Authorization: Bearer $TOKEN"
```

| User | Password | Roles | Region |
|---|---|---|---|
| `viewer` | `viewer-password` | `CLAIMS_VIEWER` | EU |
| `adjuster` | `adjuster-password` | `CLAIMS_ADJUSTER` | EU |
| `us-adjuster` | `adjuster-password` | `CLAIMS_ADJUSTER` | US |
| `policy-agent` | `agent-password` | `POLICY_AGENT`, `POLICY_READER` | — |
| `policy-reader` | `reader-password` | `POLICY_READER` | — |
| `billing-clerk` | `clerk-password` | `BILLING_CLERK` | — |

### Service-to-service

```bash
SERVICE_TOKEN=$(curl -s localhost:9000/api/service-token \
  -H 'Content-Type: application/json' \
  -d '{"clientId":"policy-service","clientSecret":"policy-service-secret"}' \
  | python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])')

# 200: SERVICE role + coverages.read scope
curl -s localhost:9101/internal/coverages/11111111-1111-1111-1111-111111111111/eligibility \
  -H "Authorization: Bearer $SERVICE_TOKEN"

# 403: a user token, even an adjuster's, is not a service identity
curl -s -o /dev/null -w '%{http_code}\n' \
  localhost:9101/internal/coverages/11111111-1111-1111-1111-111111111111/eligibility \
  -H "Authorization: Bearer $TOKEN"
```

### The same issuer serves the Modulith demo

`auth-service` is allowed to mint for two audiences. Request
`"audience":"spring-modulith-demo"` and the token works against
[`../spring-modulith-demo`](../spring-modulith-demo/README.md), which validates the same
issuer, secret and claims:

```bash
MODULITH_TOKEN=$(curl -s localhost:9000/api/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"policy-agent","password":"agent-password","audience":"spring-modulith-demo"}' \
  | python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])')

curl -s localhost:8080/api/policies -H "Authorization: Bearer $MODULITH_TOKEN"
```

A token minted without that audience gets 401 there: the signature is valid, the audience
is not.

## Test it

```bash
./mvnw -B -ntp verify
```

| Test | What it proves |
|---|---|
| `auth.TokenControllerTest` (7) | claims are exactly as intended; bad password and bad client secret are 401; an unknown or unsupported audience is refused |
| `claims.CoverageApiSecurityTest` (9) | 401 anonymous, 403 for viewer-approve, wrong region, over-limit settle and user-token-on-internal, 200 only for the permitted combination |
| `claims.TokenValidationTest` (5) | wrong audience, wrong issuer, expired token and a token signed with another key are all rejected by the real decoder |

`CoverageApiSecurityTest` uses `jwt()` post-processors, which bypass the decoder;
`TokenValidationTest` exercises the decoder itself. Both are needed: the first tests the
rules, the second tests that token validation is actually wired up.

## Deliberately simple

- **Symmetric HS256 with a shared secret** so the demo is two `java -jar` runs. A real system
  uses asymmetric keys and a JWKS endpoint, so resource servers hold only public material.
- **In-memory users, clients and coverages.** The authorization code is the same over a
  database; the decision never belonged in the data layer.
- **No gateway.** Browser login and token relay are a separate concern, covered in
  [`../microservices/04-visual-pattern-atlas.html#security`](../microservices/04-visual-pattern-atlas.html#security).
  Services still validate tokens themselves, which is the point.
- **Secrets in YAML with env overrides.** `AUTH_TOKEN_SECRET` and `CLAIMS_TOKEN_SECRET` must be
  set to the same 32+ byte value; rotate them like any other credential.
