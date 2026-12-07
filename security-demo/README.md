# Role-based security across services — runnable

Three Spring Boot applications that make the security section of the
[pattern atlas](../microservices/04-visual-pattern-atlas.html#security) executable:

```
auth-service    :9000   signs HS256 JWTs with roles, scopes, region and audience
claims-service  :9101   validates the JWT locally and authorizes with @PreAuthorize
gateway         :9100   Spring Cloud Gateway: authenticates at the edge, relays the token
```

No Docker, no Keycloak, no external database. The issuer exists only so the demo can mint
real tokens; in production it is Keycloak, Entra ID, Auth0 or a Spring Authorization Server.

## What the services demonstrate

| Layer | Where it lives | Example |
|---|---|---|
| Signature, expiry, issuer, **audience** | `SecurityConfig#jwtDecoder` | a token minted for `spring-modulith-demo` is rejected here with 401 |
| Roles → `ROLE_*` authorities | `SecurityConfig#jwtAuthenticationConverter` | `roles: ["CLAIMS_ADJUSTER"]` → `hasRole('CLAIMS_ADJUSTER')` |
| Coarse endpoint rule | `CoverageController` | `hasAnyRole('CLAIMS_VIEWER', 'CLAIMS_ADJUSTER')` |
| Action scope | `CoverageController#approve` | `hasAuthority('SCOPE_claims.approve')` |
| Record and amount rule | `CoverageAccess` | own region, `OPEN` to approve, ≤ 50 000 to settle |
| Machine caller | `/internal/**` + `/api/service-token` | `ROLE_SERVICE` **and** `SCOPE_coverages.read` |
| Edge authentication | `gateway/.../SecurityConfig` | no token → 401 at :9100, request never routed |
| Surface control | `gateway/.../application.yml` | only `/api/coverages/**` is routed; `/internal/**` is not published |

The negative cases are the interesting ones: a viewer can read but not approve, an adjuster
can approve their own region and gets 403 on someone else's, and a user token cannot call
the internal endpoint even with the right role name.

## Run it

Needs JDK 21+. Three terminals:

```bash
cd security-demo/auth-service   && ./mvnw spring-boot:run
cd security-demo/claims-service && ./mvnw spring-boot:run
cd security-demo/gateway        && ./mvnw spring-boot:run
```

The direct walkthrough below calls `claims-service` on :9101. [Through the
gateway](#through-the-gateway-spring-cloud-gateway) runs the same calls through :9100.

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

## Through the gateway (Spring Cloud Gateway)

`gateway` is a Spring Cloud Gateway Server WebFlux app on **:9100**. It validates the token at
the edge and forwards the caller's own token to `claims-service`:

```
client ──Bearer J──▶ gateway :9100 ──Bearer J (same token)──▶ claims-service :9101
                     checks signature,                    checks it again, then
                     issuer, audience                     authorizes roles/scopes/records
```

```bash
# 401 at the edge — claims-service is never called
curl -i -s localhost:9100/api/coverages

# 200, and only the EU records
curl -s localhost:9100/api/coverages -H "Authorization: Bearer $TOKEN"
```

Measured with all three processes running:

| Request | Result |
|---|---|
| `GET /api/coverages`, no token | **401** at the gateway, downstream never called |
| `GET /api/coverages`, adjuster token | **200** `[{"id":"1111…","holder":"Ada Lovelace","region":"EU",…}]` |
| `GET /api/coverages`, viewer token | **200**, the same list |
| `POST /api/coverages/{eu}/approve`, viewer token | **403 from claims-service** |
| `POST /api/coverages/{eu}/approve`, adjuster token | **200**, status `APPROVED` |
| `GET /api/coverages`, token minted for `spring-modulith-demo` | **401** at the gateway |
| `GET /internal/coverages/{id}/eligibility`, adjuster token | **404** — no such route |

The last two rows are the point. The gateway refuses the audience the service would have
refused, and it does not publish the internal API at all: routing `/internal/**` through the
edge would undo the boundary the service's own check exists to protect.

### Why it relays the caller's token instead of minting one

The gateway adds no identity of its own. It authenticates the caller, then lets that
credential continue, so **the service still authorizes the real caller** — which is why the
viewer's approve is 403 even though the gateway let the request through. A gateway that
minted its own token would make every request arrive as "the gateway", and every caller
would share one identity.

The gateway is also not an authorization server: it never calls `auth-service`. It holds the
same verification key, exactly like `claims-service`, which is the point of local token
validation.

### About `TokenRelay`

`TokenRelay` is the documented gateway filter for forwarding a token, and it is deliberately
**not** on the route:

- The caller's `Authorization` header is already forwarded — it is not a hop-by-hop header,
  so a gateway route relays it with no filter at all.
- `TokenRelay` earns its place only when the **gateway itself** obtained the token, i.e. it
  acts as an OAuth2 *client* after an authorization-code login. It resolves the authorized
  client for the principal through a `ReactiveOAuth2AuthorizedClientManager`; for a
  resource-server principal there is no client registration, so the filter passes the
  exchange through unchanged and the dependency buys nothing.

With a real OpenID provider that flow looks like this:

```yaml
spring:
  security:
    oauth2:
      client:
        registration:
          insurance:                       # the browser logs in here
            provider: keycloak
            client-id: gateway
            client-secret: ${GATEWAY_CLIENT_SECRET}
            scope: openid,claims.read
            authorization-grant-type: authorization_code
  cloud:
    gateway:
      server:
        webflux:
          routes:
            - id: claims-service
              uri: http://localhost:9101
              predicates: [ "Path=/api/coverages/**" ]
              filters: [ TokenRelay ]     # downstream gets the login's access token
```

This demo's issuer is a JSON token endpoint, not an OpenID provider: there is no authorization
endpoint to redirect a browser to, so the gateway authenticates the bearer token it is given.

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
| `gateway.GatewayRelayTest` (4) | against a stand-in claims-service: no token → 401 and the downstream is never called; valid token → 200 with that exact token arriving downstream; token for another audience → 401; `/internal/**` → 404 |

`CoverageApiSecurityTest` uses `jwt()` post-processors, which bypass the decoder;
`TokenValidationTest` exercises the decoder itself. Both are needed: the first tests the
rules, the second tests that token validation is actually wired up.

## Deliberately simple

- **Symmetric HS256 with a shared secret** so the demo is two `java -jar` runs. A real system
  uses asymmetric keys and a JWKS endpoint, so resource servers hold only public material.
- **In-memory users, clients and coverages.** The authorization code is the same over a
  database; the decision never belonged in the data layer.
- **The gateway relays by header passthrough, not with `TokenRelay`.** That filter only acts
  when the gateway performed the OAuth2 login itself, which needs a real OpenID provider; see
  [About `TokenRelay`](#about-tokenrelay).
- **The gateway still holds the shared signing secret**, like every other service. Gateway,
  services and issuer all validate locally; there is no JWKS and no token introspection.
- **Secrets in YAML with env overrides.** `AUTH_TOKEN_SECRET`, `CLAIMS_TOKEN_SECRET` and
  `GATEWAY_TOKEN_SECRET` must be set to the same 32+ byte value; rotate them like any other
  credential.
