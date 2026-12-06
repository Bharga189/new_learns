# SafeGuard Insurance — Module Federation Workspace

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

`projects/shared/src/public-api.ts` is mapped to the TypeScript path alias `shared` in the root `tsconfig.json`. Every host and remote imports models, services, guards, and UI components from `shared`. The webpack configs register `shared` in `sharedMappings`, so Angular and the shared library are loaded once as singletons across the federated applications. This keeps authentication, notifications, theme, and the in-memory API data consistent across remotes.

## How the shell loads a remote

```ts
loadRemoteModule({
  type: 'module',
  remoteEntry: 'http://localhost:4201/remoteEntry.js',
  exposedModule: './PoliciesModule'
}).then((m) => m.PoliciesModule);
```

The remote exposes its module in `projects/<remote>/src/remote-entry.ts` and the webpack config for that project declares the exposure.
