# Micro-frontend guide

The application is intentionally structured so that **each business module can become its own deployable micro-frontend** without changing its internal code.

```
┌──────────────────────────────────────────────────────────────┐
│                        Shell (host)                          │
│  layout, auth, navigation, shared singleton services         │
│                                                              │
│  /dashboard   /policies   /claims   /customers   /payments   │
└───────────────┬───────────────┬───────────────┬──────────────┘
                │               │               │
        ┌───────▼──────┐ ┌──────▼───────┐ ┌─────▼────────┐
        │ Policies     │ │ Claims       │ │ Customers    │ …
        │ remote :4201 │ │ remote :4202 │ │ remote :4203 │
        └──────────────┘ └──────────────┘ └──────────────┘
```

## Why these are good remotes

| Module | Route | Service | Shared dependency |
|--------|-------|---------|-------------------|
| Policies | `/policies` | `PoliciesService` | `SharedModule`, `ApiService` |
| Claims | `/claims` | `ClaimsService` | `SharedModule`, `AuthService` |
| Customers | `/customers` | `CustomersService` | `SharedModule` |
| Payments | `/payments` | `PaymentsService` | `SharedModule`, `PermissionService` |
| Dashboard | `/dashboard` | uses `ApiService` | `SharedModule` |

None of the feature folders import from another feature folder. That is the key rule that keeps them independently deployable.

## 1. Install the federation tooling

```bash
npm install --save-dev @angular-architects/module-federation
```

Angular's default builder does not expose webpack configuration. Use `@angular-builders/custom-webpack` (or the schematic above, which wires it for you).

## 2. Remote entry

Create `src/remote-entry.ts` inside the remote application:

```ts
export { PoliciesModule } from './app/features/policies/policies.module';
```

If the remote needs its own root routes, expose a routing module instead:

```ts
export { PoliciesRoutingModule } from './app/features/policies/policies-routing.module';
```

## 3. Remote webpack config

```js
// extra-webpack.config.js (policies remote)
const { ModuleFederationPlugin } = require('webpack').container;
const { sharedMappings } = require('@angular-architects/module-federation/webpack');

module.exports = {
  output: {
    publicPath: 'http://localhost:4201/',
    uniqueName: 'policies',
    scriptType: 'text/javascript'
  },
  optimization: { runtimeChunk: false },
  experiments: { outputModule: true },
  plugins: [
    new ModuleFederationPlugin({
      name: 'policies',
      filename: 'remoteEntry.js',
      exposes: {
        './PoliciesModule': './src/remote-entry.ts'
      },
      shared: {
        '@angular/core': { singleton: true, strictVersion: true, requiredVersion: 'auto' },
        '@angular/common': { singleton: true, strictVersion: true, requiredVersion: 'auto' },
        '@angular/common/http': { singleton: true, strictVersion: true, requiredVersion: 'auto' },
        '@angular/router': { singleton: true, strictVersion: true, requiredVersion: 'auto' },
        '@angular/forms': { singleton: true, strictVersion: true, requiredVersion: 'auto' },
        rxjs: { singleton: true, strictVersion: true, requiredVersion: 'auto' }
      }
    })
  ]
};
```

Repeat for each remote with a different `name`, port and `exposes` key.

## 4. Shell webpack config

```js
// extra-webpack.config.js (shell)
const { ModuleFederationPlugin } = require('webpack').container;

module.exports = {
  output: { uniqueName: 'shell', publicPath: 'auto' },
  optimization: { runtimeChunk: false },
  experiments: { outputModule: true },
  plugins: [
    new ModuleFederationPlugin({
      remotes: {
        policies: 'http://localhost:4201/remoteEntry.js',
        claims: 'http://localhost:4202/remoteEntry.js',
        customers: 'http://localhost:4203/remoteEntry.js',
        payments: 'http://localhost:4204/remoteEntry.js'
      },
      shared: {
        '@angular/core': { singleton: true, strictVersion: true },
        '@angular/common': { singleton: true, strictVersion: true },
        '@angular/common/http': { singleton: true, strictVersion: true },
        '@angular/router': { singleton: true, strictVersion: true },
        '@angular/forms': { singleton: true, strictVersion: true },
        rxjs: { singleton: true, strictVersion: true }
      }
    })
  ]
};
```

## 5. Load a remote route in the shell

```ts
import { loadRemoteModule } from '@angular-architects/module-federation';

{
  path: 'policies',
  loadChildren: () =>
    loadRemoteModule({
      type: 'module',
      remoteEntry: 'http://localhost:4201/remoteEntry.js',
      exposedModule: './PoliciesModule'
    }).then((m) => m.PoliciesModule)
}
```

Or use a manifest (recommended for runtime configuration):

```json
// public/module-federation.manifest.json
{
  "policies": "http://localhost:4201/remoteEntry.js",
  "claims": "http://localhost:4202/remoteEntry.js",
  "customers": "http://localhost:4203/remoteEntry.js",
  "payments": "http://localhost:4204/remoteEntry.js"
}
```

```ts
// main.ts
import { setManifest } from '@angular-architects/module-federation';

setManifest('./module-federation.manifest.json')
  .then(() => import('./bootstrap'))
  .catch((err) => console.error(err));
```

## 6. Shared singletons

The shell should own the long-lived services:

- `AuthService` – one session for all remotes.
- `ApiService` – one data store; remotes call the same API.
- `NotificationService` – one toast queue.
- `PermissionService` – one role map.

Mark Angular and RxJS packages as `singleton: true`. If each remote bundles its own Angular, you will get duplicate DI containers, duplicate router instances and broken change detection.

`SharedModule` can be:

1. **Published as a library** (`ng-packagr`) and consumed by all remotes — the cleanest option; or
2. **Shared through Module Federation** with `singleton: false` for presentational components — simpler for a demo, but watch for style duplication.

This repository uses option 1 conceptually: the shared components have no feature imports and can be moved to a library without edits.

## 7. Suggested deployment layout

| App | Port (dev) | Path (prod) |
|-----|-----------|-------------|
| Shell | 4200 | `/` |
| Policies | 4201 | `/policies/` |
| Claims | 4202 | `/claims/` |
| Customers | 4203 | `/customers/` |
| Payments | 4204 | `/payments/` |

Serve each remote with its own `publicPath`, and configure the shell's manifest per environment (dev/staging/prod).

## 8. Checklist before extracting a module

- [ ] No imports from other `features/*` folders.
- [ ] Feature service only depends on `core`.
- [ ] Routes are relative and use `RouterModule.forChild`.
- [ ] Shared UI comes from `SharedModule`.
- [ ] All Angular/RxJS packages are shared as singletons.
- [ ] Remote has a unique `output.uniqueName` and correct `publicPath`.
- [ ] Shell fallback route still works if a remote is offline.
