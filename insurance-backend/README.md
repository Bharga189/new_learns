# SafeGuard Insurance Backend

Spring Boot microservices for the Angular insurance application. The backend mirrors the frontend's existing service contracts while keeping each business capability independently deployable.

> For a complete step-by-step local setup (database, services, gateway, Angular apps, and verification), see the [local run guide](../LOCAL_RUN_GUIDE.md).

## Services

| Service | Host port | Purpose |
| --- | --- | --- |
| `api-gateway` | 8080 | Public API entry point, JWT validation, routing, CORS |
| `auth-service` | 8081 | Demo users and JWT login |
| `customer-service` | 8082 | Customer CRUD |
| `policy-service` | 8083 | Policy CRUD and status transitions |
| `claim-service` | 8084 | Claim filing and review status |
| `payment-service` | 8085 | Premium payment recording and status |
| `dashboard-service` | 8086 | Aggregates policy, claim, customer and payment data |

Inside containers every service listens on `8080`.

## API

All public traffic goes through the gateway at `http://localhost:8080`.

| Method | Path | Auth |
| --- | --- | --- |
| `POST` | `/api/auth/login` | Public |
| `GET` | `/api/customers` | Bearer JWT |
| `GET` | `/api/customers/{id}` | Bearer JWT |
| `POST` | `/api/customers` | Bearer JWT |
| `PUT` | `/api/customers/{id}` | Bearer JWT |
| `GET` | `/api/policies` | Bearer JWT |
| `GET` | `/api/policies/{id}` | Bearer JWT |
| `POST` | `/api/policies` | Bearer JWT |
| `PUT` | `/api/policies/{id}` | Bearer JWT |
| `PATCH` | `/api/policies/{id}/status` | Bearer JWT |
| `GET` | `/api/claims` | Bearer JWT |
| `GET` | `/api/claims/{id}` | Bearer JWT |
| `POST` | `/api/claims` | Bearer JWT |
| `PATCH` | `/api/claims/{id}/status` | Bearer JWT |
| `GET` | `/api/payments` | Bearer JWT |
| `GET` | `/api/payments/{id}` | Bearer JWT |
| `POST` | `/api/payments` | Bearer JWT |
| `PATCH` | `/api/payments/{id}/status` | Bearer JWT |
| `GET` | `/api/dashboard` | Bearer JWT |

Demo credentials:

- `admin@safeguard.io` / `admin123`
- `agent@safeguard.io` / `agent123`
- `customer@safeguard.io` / `customer123`

Example:

```bash
TOKEN=$(curl -s -X POST http://localhost:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@safeguard.io","password":"admin123"}' | jq -r .token)

curl -H "Authorization: Bearer $TOKEN" http://localhost:8080/api/policies
```

## Database

PostgreSQL is split into one database per service:

- `insurance_auth`
- `insurance_customers`
- `insurance_policies`
- `insurance_claims`
- `insurance_payments`

The scripts in [`db/init`](./db/init) create the databases, tables, indexes, and demo rows. They are automatically mounted into the Postgres container by `compose.yaml`. The scripts use psql `\connect`, so run them with `psql` rather than a generic SQL client:

```bash
psql -U safeguard -f db/init/01-databases.sql
psql -U safeguard -f db/init/02-auth.sql
# ...
```

Hibernate runs with `ddl-auto=validate`; the SQL schema is the source of truth.

## Run with Maven

Start PostgreSQL (or use the Compose stack below), then run each service from its module:

```bash
mvn -pl auth-service spring-boot:run
mvn -pl customer-service spring-boot:run
mvn -pl policy-service spring-boot:run
mvn -pl claim-service spring-boot:run
mvn -pl payment-service spring-boot:run
mvn -pl dashboard-service spring-boot:run
mvn -pl api-gateway spring-boot:run
```

Use the `DB_URL`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET`, and `*_SERVICE_URL` environment variables to override the defaults in each `application.yml`.

## Podman

Build a service image with the shared `Containerfile`:

```bash
podman build --build-arg SERVICE=auth-service -t safeguard/auth-service:1.0.0 -f container/Containerfile .
podman build --build-arg SERVICE=customer-service -t safeguard/customer-service:1.0.0 -f container/Containerfile .
podman build --build-arg SERVICE=policy-service -t safeguard/policy-service:1.0.0 -f container/Containerfile .
podman build --build-arg SERVICE=claim-service -t safeguard/claim-service:1.0.0 -f container/Containerfile .
podman build --build-arg SERVICE=payment-service -t safeguard/payment-service:1.0.0 -f container/Containerfile .
podman build --build-arg SERVICE=dashboard-service -t safeguard/dashboard-service:1.0.0 -f container/Containerfile .
podman build --build-arg SERVICE=api-gateway -t safeguard/api-gateway:1.0.0 -f container/Containerfile .
```

Run the full stack with a Compose provider:

```bash
podman compose up --build
# or: podman-compose up --build
```

The gateway is available at `http://localhost:8080`.

## Kubernetes

The manifests in [`k8s`](./k8s) deploy PostgreSQL, all seven services, and the gateway:

```bash
kubectl apply -k k8s
kubectl -n safeguard get pods,svc
```

The gateway is exposed as a `NodePort` on `30080`:

```bash
curl http://<node-ip>:30080/actuator/health
```

For a local cluster, load the images into the cluster after building them. For example with Kind:

```bash
kind load docker-image safeguard/auth-service:1.0.0
kind load docker-image safeguard/customer-service:1.0.0
kind load docker-image safeguard/policy-service:1.0.0
kind load docker-image safeguard/claim-service:1.0.0
kind load docker-image safeguard/payment-service:1.0.0
kind load docker-image safeguard/dashboard-service:1.0.0
kind load docker-image safeguard/api-gateway:1.0.0
```

The Postgres initialization ConfigMap is generated from `db/init`; when changing the SQL files, regenerate it before applying the manifests.

## Security notes

- The gateway validates HMAC JWT access tokens and forwards authenticated requests to internal services.
- Downstream services are `ClusterIP` services and are intended to be reachable only through the gateway.
- The checked-in JWT secret and Postgres password are development values. Replace them with a Kubernetes Secret or an external secret manager before any shared deployment.
- The Angular Module Federation app (`insurance-mf`) calls these routes through `HttpClient`; set `API_BASE_URL` to point a build at a different gateway (default `http://localhost:8080`).
- The gateway permits `OPTIONS` requests so browser CORS preflights for JWT-authenticated calls succeed. The remote dev servers in `insurance-mf/angular.json` return `Access-Control-Allow-Origin` so the shell can load their `remoteEntry.js`.
- `scripts/e2e-api.sh` exercises login plus every read/write route against a running stack.
