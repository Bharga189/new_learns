# SafeGuard Insurance — Module Federation Workspace

> For the full stack, including PostgreSQL and the Spring Boot services, follow the step-by-step [local run guide](../LOCAL_RUN_GUIDE.md).

This workspace splits the insurance application into a shell host and four independently buildable remotes:

| Project | Role | Dev URL |
| --- | --- | --- |
| `shell` | Host, layout, auth, dashboard | http://localhost:4200 |
| `policies` | Policies remote | http://localhost:4201 |
| `claims` | Claims remote | http://localhost:4202 |
| `customers` | Customers remote | http://localhost:4203 |
| `payments` | Payments remote | http://localhost:4204 |
| `shared` | Shared models, services, guards, UI | library source |

The shell lazy-loads each remote with `loadRemoteModule` from `@angular-architects/module-federation`. Each remote exposes its Angular feature module through `remoteEntry.js` and can also run standalone for development.

## Backend API

All data is loaded from the Spring Boot gateway in `insurance-backend`:

| Concern | Endpoint |
| --- | --- |
| Sign in (JWT) | `POST /api/auth/login` |
| Customers | `GET/POST/PUT /api/customers` |
| Policies | `GET/POST/PUT /api/policies`, `PATCH /api/policies/{id}/status` |
| Claims | `GET/POST /api/claims`, `PATCH /api/claims/{id}/status` |
| Payments | `GET/POST /api/payments`, `PATCH /api/payments/{id}/status` |
| Dashboard | `GET /api/dashboard` |

Start the gateway before the Angular apps, for example with Podman Compose from `insurance-backend`:

```bash
cd ../insurance-backend
podman compose up --build
```

The base URL defaults to `http://localhost:8080` and can be overridden by providing the `API_BASE_URL` injection token from `shared` in your app providers. `AuthService` stores the JWT returned by the auth-service and `AuthInterceptor` attaches it as a bearer token to every gateway request; a `401` signs the user out and redirects to `/auth/login`. The gateway's CORS configuration already allows ports `4200`–`4204`.

## Run

```bash
npm install
npm run start:all
```

Open http://localhost:4200 and sign in with one of the demo accounts:

- `admin@safeguard.io` / `admin123`
- `agent@safeguard.io` / `agent123`
- `customer@safeguard.io` / `customer123`

To run one project at a time:

```bash
npm run start:shell
npm run start:policies
npm run start:claims
npm run start:customers
npm run start:payments
```

## Build

```bash
npm run build:all
```

Each project is emitted to `dist/<project>`.

## Shared code

`projects/shared/src/public-api.ts` is mapped to the TypeScript path alias `shared` in the root `tsconfig.json`. Every host and remote imports models, services, guards, and UI components from `shared`. The webpack configs register `shared` in `sharedMappings`, so Angular and the shared library are loaded once as singletons across the federated applications. This keeps authentication, notifications, theme, and the HTTP API client consistent across remotes.

## How the shell loads a remote

```ts
loadRemoteModule({
  type: 'module',
  remoteEntry: 'http://localhost:4201/remoteEntry.js',
  exposedModule: './PoliciesModule'
}).then((m) => m.PoliciesModule);
```

The remote exposes its module in `projects/<remote>/src/remote-entry.ts` and the webpack config for that project declares the exposure.
