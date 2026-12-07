# Running the SafeGuard Insurance App Locally

A complete, step-by-step guide to running the whole system on one machine:

1. PostgreSQL with the schema and demo data
2. Seven Spring Boot services behind the API gateway
3. The Angular Module Federation workspace (shell + four remotes)
4. End-to-end verification

All commands are written for **bash**. On Windows use **Git Bash** to run them as written; if you prefer native PowerShell, [section 13](#13-powershell-equivalents-windows) has a complete equivalent runbook. `cmd.exe` is not supported.

---

## 1. Architecture and ports

| Component | URL | Notes |
| --- | --- | --- |
| `shell` (Angular host) | http://localhost:4200 | Entry point; login + dashboard |
| `policies` remote | http://localhost:4201 | Loaded by the shell |
| `claims` remote | http://localhost:4202 | Loaded by the shell |
| `customers` remote | http://localhost:4203 | Loaded by the shell |
| `payments` remote | http://localhost:4204 | Loaded by the shell |
| `api-gateway` | http://localhost:8080 | Only backend port the browser talks to |
| `auth-service` | http://localhost:8081 | `insurance_auth` database |
| `customer-service` | http://localhost:8082 | `insurance_customers` database |
| `policy-service` | http://localhost:8083 | `insurance_policies` database |
| `claim-service` | http://localhost:8084 | `insurance_claims` database |
| `payment-service` | http://localhost:8085 | `insurance_payments` database |
| `dashboard-service` | http://localhost:8086 | No database; aggregates the others |
| PostgreSQL | `localhost:5432` | User/password/db: `safeguard` / `safeguard` / `postgres` |

The browser calls the gateway only. The gateway validates the JWT and routes each `/api/*` path to the right service, so all services listen on `8080` inside their module and are given distinct host ports with `--server.port` when run locally.

Start order: **PostgreSQL → services → gateway → Angular**. The gateway can start before the services, but requests fail until they are up.

---

## 2. Prerequisites

| Tool | Version used here | Check |
| --- | --- | --- |
| JDK | 17+ (containers use 21) | `java -version` |
| Maven | 3.9+ | `mvn -v` |
| Node.js / npm | Node 20+ (built with 24) | `node -v && npm -v` |
| Podman or Docker | any recent version | `podman --version` |
| curl | any | `curl --version` |
| Python | 3.x, used by the API smoke test | `python --version` |
| Chrome | optional, for the UI smoke test | — |

If you use Podman on Windows or macOS, make sure its VM is running once per boot:

```bash
podman machine start
```

---

## 3. Start PostgreSQL

The schema is the source of truth: `db/init/*.sql` creates the five databases, tables, indexes, and demo rows. Hibernate runs with `ddl-auto=validate`, so a missing or stale schema makes the services fail at startup.

### Option A — Compose (recommended, keeps data in a named volume)

```bash
cd insurance-backend
podman compose up -d postgres
# if your provider is separate: podman-compose up -d postgres
```

The init scripts are mounted automatically. Wait until it is ready:

```bash
until podman exec "$(podman ps -q -f name=postgres | head -1)" pg_isready -U safeguard; do sleep 1; done
```

```powershell
# PowerShell
$pg = podman ps -q -f name=postgres | Select-Object -First 1
while (-not (podman exec $pg pg_isready -U safeguard)) { Start-Sleep -Seconds 1 }
```

### Option B — A throwaway container

Useful for a clean reset on every run, because the init scripts only execute when the data directory is empty.

```bash
cd insurance-backend

# macOS / Linux
podman run -d --name safeguard-postgres \
  -e POSTGRES_USER=safeguard \
  -e POSTGRES_PASSWORD=safeguard \
  -e POSTGRES_DB=postgres \
  -p 5432:5432 \
  -v "$(pwd)/db/init:/docker-entrypoint-initdb.d:ro" \
  postgres:17-alpine
```

On Windows Git Bash, path conversion mangles the volume argument, so use the Windows path and disable conversion:

```bash
MSYS_NO_PATHCONV=1 podman run -d --name safeguard-postgres \
  -e POSTGRES_USER=safeguard \
  -e POSTGRES_PASSWORD=safeguard \
  -e POSTGRES_DB=postgres \
  -p 5432:5432 \
  -v "$(pwd -W)/db/init:/docker-entrypoint-initdb.d:ro" \
  postgres:17-alpine
```

PowerShell handles the Windows path natively, so no conversion workaround is needed:

```powershell
podman run -d --name safeguard-postgres `
  -e POSTGRES_USER=safeguard `
  -e POSTGRES_PASSWORD=safeguard `
  -e POSTGRES_DB=postgres `
  -p 5432:5432 `
  -v "${PWD}\db\init:/docker-entrypoint-initdb.d:ro" `
  postgres:17-alpine
```

### Option C — PostgreSQL installed on the host

Create the role first, then run every script against the default database (the scripts `\connect` to the database they populate):

```bash
psql -U postgres -c "CREATE ROLE safeguard LOGIN PASSWORD 'safeguard' CREATEDB;"
cd insurance-backend/db/init
for f in 0*.sql; do psql -U safeguard -d postgres -f "$f"; done
```

```powershell
psql -U postgres -c "CREATE ROLE safeguard LOGIN PASSWORD 'safeguard' CREATEDB;"
Get-ChildItem db\init\0*.sql | ForEach-Object { psql -U safeguard -d postgres -f $_.FullName }
```

### Checkpoint

```bash
podman exec safeguard-postgres psql -U safeguard -d postgres -c '\l'
```

You should see `insurance_auth`, `insurance_customers`, `insurance_policies`, `insurance_claims`, and `insurance_payments`.

> A `Schema-validation: missing table` error later almost always means the init scripts did not run. Remove the container (or the volume) and start it again.

---

## 4. Build the backend

```bash
cd insurance-backend
mvn -B -DskipTests package
```

This produces one runnable jar per module: `<service>/target/<service>-1.0.0.jar`.

---

## 5. Start the seven services

Open a terminal per service and keep each running (Ctrl+C stops it). Start the six data services and the dashboard first, then the gateway.

> In PowerShell, set `$env:DB_URL` before each `java` command instead of using the `VAR=value command` prefix. The env var lasts for that PowerShell session only. See [section 13.3](#133-start-the-services) for ready-to-paste commands.

```bash
cd insurance-backend

# auth (issues the JWT)
DB_URL=jdbc:postgresql://localhost:5432/insurance_auth \
  java -jar auth-service/target/auth-service-1.0.0.jar --server.port=8081
```

```bash
# customers
DB_URL=jdbc:postgresql://localhost:5432/insurance_customers \
  java -jar customer-service/target/customer-service-1.0.0.jar --server.port=8082
```

```bash
# policies
DB_URL=jdbc:postgresql://localhost:5432/insurance_policies \
  java -jar policy-service/target/policy-service-1.0.0.jar --server.port=8083
```

```bash
# claims
DB_URL=jdbc:postgresql://localhost:5432/insurance_claims \
  java -jar claim-service/target/claim-service-1.0.0.jar --server.port=8084
```

```bash
# payments
DB_URL=jdbc:postgresql://localhost:5432/insurance_payments \
  java -jar payment-service/target/payment-service-1.0.0.jar --server.port=8085
```

```bash
# dashboard (no database)
java -jar dashboard-service/target/dashboard-service-1.0.0.jar --server.port=8086
```

```bash
# gateway, last
java -jar api-gateway/target/api-gateway-1.0.0.jar --server.port=8080
```

`DB_USER` and `DB_PASSWORD` default to `safeguard`, matching the container. If you changed the Postgres credentials, pass them to every service.

The JWT secret defaults to the same value in `auth-service` and `api-gateway`. If you override `JWT_SECRET` for one, set it to the same value for both, or every request returns `401`.

### Background variant

To run everything from one terminal, append `&` and redirect logs:

```bash
cd insurance-backend
mkdir -p logs

DB_URL=jdbc:postgresql://localhost:5432/insurance_auth \
  java -jar auth-service/target/auth-service-1.0.0.jar --server.port=8081 > logs/auth.log 2>&1 &
DB_URL=jdbc:postgresql://localhost:5432/insurance_customers \
  java -jar customer-service/target/customer-service-1.0.0.jar --server.port=8082 > logs/customers.log 2>&1 &
DB_URL=jdbc:postgresql://localhost:5432/insurance_policies \
  java -jar policy-service/target/policy-service-1.0.0.jar --server.port=8083 > logs/policies.log 2>&1 &
DB_URL=jdbc:postgresql://localhost:5432/insurance_claims \
  java -jar claim-service/target/claim-service-1.0.0.jar --server.port=8084 > logs/claims.log 2>&1 &
DB_URL=jdbc:postgresql://localhost:5432/insurance_payments \
  java -jar payment-service/target/payment-service-1.0.0.jar --server.port=8085 > logs/payments.log 2>&1 &
java -jar dashboard-service/target/dashboard-service-1.0.0.jar --server.port=8086 > logs/dashboard.log 2>&1 &
sleep 15
java -jar api-gateway/target/api-gateway-1.0.0.jar --server.port=8080 > logs/gateway.log 2>&1 &

# stop later (same shell session only)
# kill $(jobs -p)
```

Check `logs/<service>.log` if a service exits early.

### Checkpoint

Every port must report `{"status":"UP"}`:

```bash
for p in 8080 8081 8082 8083 8084 8085 8086; do
  printf '%s ' "$p"
  curl -fsS "http://localhost:$p/actuator/health" && echo
done
```

```powershell
8080..8086 | ForEach-Object {
  try { "$_ " + (Invoke-RestMethod "http://localhost:$_/actuator/health").status }
  catch { "$_ DOWN" }
}
```

### Checkpoint: full API

```bash
cd insurance-backend
bash scripts/e2e-api.sh
```

The script is bash, so run it from Git Bash even if you started the services from PowerShell. It logs in, reads every collection, creates and updates a customer, policy, claim, and payment, exercises the status endpoints, and confirms an unauthenticated request returns `401`. It ends with `All end-to-end checks passed.` It creates a few `E2E Tester` rows, which is expected on a development database.

---

## 6. Start the Angular application

```bash
cd insurance-mf
npm install
npm run start:all
```

`start:all` runs the shell and all four remotes at once. Wait for the five `Local:` URLs, then open:

**http://localhost:4200**

Sign in with a demo account:

| Email | Password | Role |
| --- | --- | --- |
| `admin@safeguard.io` | `admin123` | admin |
| `agent@safeguard.io` | `agent123` | agent |
| `customer@safeguard.io` | `customer123` | customer |

All UI text is English. If login succeeds, the shell stores the JWT in `localStorage` under `safeguard.session` and the dashboard loads real counts from `/api/dashboard`.

### Running the projects separately

The shell alone gives you login and the dashboard; `/policies`, `/claims`, `/customers`, and `/payments` need their remotes running because the shell fetches each `remoteEntry.js` at runtime.

```bash
npm run start:shell      # 4200
npm run start:policies   # 4201
npm run start:claims     # 4202
npm run start:customers  # 4203
npm run start:payments   # 4204
```

### Pointing at a different gateway

The API base URL defaults to `http://localhost:8080`. To use another host or port, provide the `API_BASE_URL` token from `shared` in the application providers, or change the default in `projects/shared/src/lib/core/config/api.config.ts`, then restart the dev servers.

### Checkpoint: browser UI

1. Log in as `admin@safeguard.io`.
2. Dashboard shows statistics and the greeting with your name.
3. Open Customers, Policies, Claims, and Payments in the sidebar; each route loads its remote and shows the seeded rows.
4. Browser devtools Network tab: every `/api/*` request is `200` and carries `Authorization: Bearer …`.
5. Browser console is free of errors.

---

## 7. Optional: automated UI smoke test

This drives the shell in headless Chrome over the DevTools protocol. It needs the full stack and all five dev servers running.

```bash
# 1. start a headless Chrome with remote debugging
"/c/Program Files/Google/Chrome/Application/chrome.exe" \
  --headless=new --remote-debugging-port=9222 \
  --user-data-dir="$TEMP/chrome-e2e" &

# 2. run the check
cd insurance-mf
node scripts/verify-e2e.mjs
```

```powershell
# PowerShell
Start-Process "C:\Program Files\Google\Chrome\Application\chrome.exe" -ArgumentList @(
  '--headless=new',
  '--remote-debugging-port=9222',
  "--user-data-dir=$env:TEMP\chrome-e2e"
)
```

On macOS or Linux, launch `google-chrome` (or `chromium`) with the same flags instead of the Windows Chrome path. The output shows the page before and after login, the rendered text on each remote route, every gateway call with its status, and console errors. Adjust `APP_URL` if the shell is not on `4200`.

---

## 8. Optional: run everything in containers

From `insurance-backend`:

```bash
podman compose up --build
```

This builds all seven images with `container/Containerfile`, starts PostgreSQL with the init scripts, and publishes the gateway on `8080` (services on `8081`–`8086`). Then start the Angular dev servers as in step 6. Compose volumes persist the database between runs.

To use Kubernetes manifests instead, see [`insurance-backend/README.md`](insurance-backend/README.md#kubernetes); the gateway is exposed as a NodePort on `30080`.

### Optional: in-memory Angular monolith

`insurance-app/` is the older single-project application with an in-memory API. It needs no backend but also occupies port `4200`, so never run it together with the federation shell:

```bash
cd insurance-app
npm install
npm start
```

---

## 9. Stop everything

- **Angular:** Ctrl+C in the `npm run start:all` terminal.
- **Services:** Ctrl+C in each terminal, or `kill $(jobs -p)` in the shell that backgrounded them.
- **PostgreSQL container:** `podman stop safeguard-postgres` (or `podman compose down`).

---

## 10. Reset to the seeded state

The API and UI smoke tests add rows, and the init scripts only run against an empty data directory.

```bash
# throwaway container
podman rm -f safeguard-postgres
# then repeat step 3

# compose
podman compose down -v
podman compose up -d postgres
```

---

## 11. Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| `Connection refused` on `5432` | PostgreSQL is not running. Start Podman/its machine, then the container. |
| `Schema-validation: missing table …` at startup | Init scripts did not run because the data directory was already populated. Reset the database (step 10). |
| `Port 8080 was already in use` | A service or the gateway is already running, or a service started without `--server.port`. Check the port and stop the other process. |
| Login fails with `401` | Wrong demo credentials, or `auth-service` is down. Confirm `http://localhost:8081/actuator/health`. |
| Every API call returns `401` after login | `JWT_SECRET` differs between `auth-service` and `api-gateway`. Make them identical and restart both. |
| `Failed to fetch dynamically imported module …remoteEntry.js` | The matching remote dev server is not running, or it was started without the CORS headers from `angular.json`. Start all five projects. |
| Dashboard has no numbers | `dashboard-service` is down, or one of the services it aggregates is down. Check ports `8083`–`8086`. |
| CORS/preflight error in the browser | Requests must go to the gateway on `8080`. Its CORS config only allows origins `4200`–`4204`; a different frontend port needs an entry in `api-gateway/src/main/resources/application.yml`. |
| `Port 4200 is already in use` | An old shell (or `insurance-app`) is still running. In Git Bash: `netstat -ano \| grep ':4200 .*LISTENING'`, then `taskkill //PID <pid> //F`. In PowerShell: `Get-NetTCPConnection -LocalPort 4200 -State Listen \| Select-Object -ExpandProperty OwningProcess \| ForEach-Object { Stop-Process -Id $_ -Force }`. |
| `mvn` fails on the Java version | Use JDK 17 or newer; the containers build with 21. |
| PowerShell: `npm.ps1 cannot be loaded because running scripts is disabled` | The execution policy blocks the npm shim. Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, or call `npm.cmd run start:all`. |

---

## 12. Quick reference

```bash
# 1. database
cd insurance-backend && podman compose up -d postgres

# 2. build
mvn -B -DskipTests package

# 3. backend (one terminal per service; see step 5 for exact commands)
java -jar auth-service/target/auth-service-1.0.0.jar --server.port=8081
# … customers 8082, policies 8083, claims 8084, payments 8085, dashboard 8086
java -jar api-gateway/target/api-gateway-1.0.0.jar --server.port=8080

# 4. verify
bash scripts/e2e-api.sh

# 5. frontend
cd ../insurance-mf && npm install && npm run start:all   # http://localhost:4200

# demo login: admin@safeguard.io / admin123
```

---

## 13. PowerShell equivalents (Windows)

This is the native PowerShell 5.1+ version of the Windows-specific steps. Run the commands from the repository root unless a step changes directory. Quoting differs from bash: use single quotes for literal values and backticks (`` ` ``) to continue a line. `podman`, `mvn`, `npm`, and `node` take the same arguments as in the bash sections.

### 13.1 PostgreSQL

```powershell
cd insurance-backend
podman compose up -d postgres

$pg = podman ps -q -f name=postgres | Select-Object -First 1
while (-not (podman exec $pg pg_isready -U safeguard)) { Start-Sleep -Seconds 1 }
```

Throwaway container, for a clean database on every run:

```powershell
podman run -d --name safeguard-postgres `
  -e POSTGRES_USER=safeguard `
  -e POSTGRES_PASSWORD=safeguard `
  -e POSTGRES_DB=postgres `
  -p 5432:5432 `
  -v "${PWD}\db\init:/docker-entrypoint-initdb.d:ro" `
  postgres:17-alpine
```

Native PostgreSQL:

```powershell
psql -U postgres -c "CREATE ROLE safeguard LOGIN PASSWORD 'safeguard' CREATEDB;"
Get-ChildItem db\init\0*.sql | ForEach-Object { psql -U safeguard -d postgres -f $_.FullName }
```

Verify the databases:

```powershell
podman exec safeguard-postgres psql -U safeguard -d postgres -c '\l'
```

### 13.2 Build the backend

```powershell
cd insurance-backend
mvn -B -DskipTests package
```

### 13.3 Start the services

PowerShell has no `VAR=value command` prefix, so assign the environment variable first. Each block assumes its own terminal.

```powershell
# auth
$env:DB_URL = 'jdbc:postgresql://localhost:5432/insurance_auth'
java -jar auth-service/target/auth-service-1.0.0.jar --server.port=8081
```

```powershell
# customers
$env:DB_URL = 'jdbc:postgresql://localhost:5432/insurance_customers'
java -jar customer-service/target/customer-service-1.0.0.jar --server.port=8082
```

```powershell
# policies
$env:DB_URL = 'jdbc:postgresql://localhost:5432/insurance_policies'
java -jar policy-service/target/policy-service-1.0.0.jar --server.port=8083
```

```powershell
# claims
$env:DB_URL = 'jdbc:postgresql://localhost:5432/insurance_claims'
java -jar claim-service/target/claim-service-1.0.0.jar --server.port=8084
```

```powershell
# payments
$env:DB_URL = 'jdbc:postgresql://localhost:5432/insurance_payments'
java -jar payment-service/target/payment-service-1.0.0.jar --server.port=8085
```

```powershell
# dashboard (no database)
Remove-Item Env:DB_URL -ErrorAction SilentlyContinue
java -jar dashboard-service/target/dashboard-service-1.0.0.jar --server.port=8086
```

```powershell
# gateway, last
Remove-Item Env:DB_URL -ErrorAction SilentlyContinue
java -jar api-gateway/target/api-gateway-1.0.0.jar --server.port=8080
```

To override the JWT secret, set `$env:JWT_SECRET` to the same value in **both** the auth-service and gateway terminals before starting them.

Background variant, all from one PowerShell window:

```powershell
cd insurance-backend
New-Item -ItemType Directory -Force logs | Out-Null
$procs = @()

$services = @(
  @{ Name = 'auth-service';     Port = 8081; Db = 'insurance_auth' },
  @{ Name = 'customer-service'; Port = 8082; Db = 'insurance_customers' },
  @{ Name = 'policy-service';   Port = 8083; Db = 'insurance_policies' },
  @{ Name = 'claim-service';    Port = 8084; Db = 'insurance_claims' },
  @{ Name = 'payment-service';  Port = 8085; Db = 'insurance_payments' },
  @{ Name = 'dashboard-service'; Port = 8086; Db = $null }
)

foreach ($svc in $services) {
  if ($svc.Db) { $env:DB_URL = "jdbc:postgresql://localhost:5432/$($svc.Db)" }
  else { Remove-Item Env:DB_URL -ErrorAction SilentlyContinue }
  $procs += Start-Process java -ArgumentList @(
      '-jar', "$($svc.Name)/target/$($svc.Name)-1.0.0.jar", "--server.port=$($svc.Port)"
    ) -RedirectStandardOutput "logs/$($svc.Name).log" `
      -RedirectStandardError "logs/$($svc.Name).err.log" -PassThru -NoNewWindow
}

Start-Sleep -Seconds 15
Remove-Item Env:DB_URL -ErrorAction SilentlyContinue
$procs += Start-Process java -ArgumentList @(
    '-jar', 'api-gateway/target/api-gateway-1.0.0.jar', '--server.port=8080'
  ) -RedirectStandardOutput logs/gateway.log `
    -RedirectStandardError logs/gateway.err.log -PassThru -NoNewWindow

# stop later
# $procs | Stop-Process -Force
```

Check `logs\<service>.log` and `logs\<service>.err.log` if a service exits early.

### 13.4 Health and API checks

```powershell
8080..8086 | ForEach-Object {
  try { "$_ " + (Invoke-RestMethod "http://localhost:$_/actuator/health").status }
  catch { "$_ DOWN" }
}
```

The API smoke test is bash. Run it from Git Bash (`bash scripts/e2e-api.sh`); it tests the same gateway and services.

### 13.5 Angular and UI smoke test

```powershell
cd insurance-mf
npm install
npm run start:all
```

Then open <http://localhost:4200> and log in with `admin@safeguard.io` / `admin123`.

For the automated UI check, start headless Chrome and run the script:

```powershell
Start-Process "C:\Program Files\Google\Chrome\Application\chrome.exe" -ArgumentList @(
  '--headless=new',
  '--remote-debugging-port=9222',
  "--user-data-dir=$env:TEMP\chrome-e2e"
)

node scripts/verify-e2e.mjs
```

### 13.6 Stop, reset, and free ports

```powershell
# background services started in 13.3
$procs | Stop-Process -Force

# database
podman stop safeguard-postgres          # stop, keep data
podman rm -f safeguard-postgres         # throwaway container: remove and re-create for a clean seed
podman compose down -v                  # compose: remove containers and volume
podman compose up -d postgres

# free a port, e.g. 4200
Get-NetTCPConnection -LocalPort 4200 -State Listen |
  Select-Object -ExpandProperty OwningProcess |
  ForEach-Object { Stop-Process -Id $_ -Force }
```

`Get-NetTCPConnection` ships with Windows PowerShell 5.1. If it is unavailable, use `netstat -ano | Select-String ':4200 .*LISTENING'` and then `Stop-Process -Id <pid> -Force`.
