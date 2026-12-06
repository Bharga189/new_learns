# Insurance Micro-Frontend Project Guide

## Overview

This repository is an Angular multi-project workspace. It contains a host application (the shell), four separately built micro-frontends (remotes), and a shared Angular library.

| Project | Responsibility | Development URL |
| --- | --- | --- |
| `shell` | Main application, login, dashboard, navigation, and remote loading | `http://localhost:4200/` |
| `policies` | Policies feature | `http://localhost:4201/` |
| `claims` | Claims feature | `http://localhost:4202/` |
| `customers` | Customers feature | `http://localhost:4203/` |
| `payments` | Payments feature | `http://localhost:4204/` |
| `shared` | Reusable models, services, authentication, and UI | Library; no dev server |

Project roots, build targets, custom webpack configuration, and ports are defined in [`angular.json`](./angular.json).

## Application entry point

The shell is the entry point a user normally opens:

1. The browser requests `projects/shell/src/index.html`, which contains the `<app-root>` element.
2. Angular loads [`projects/shell/src/main.ts`](./projects/shell/src/main.ts).
3. `main.ts` dynamically imports [`projects/shell/src/bootstrap.ts`](./projects/shell/src/bootstrap.ts).
4. `bootstrap.ts` bootstraps `AppModule` using `platformBrowserDynamic()`.
5. [`AppModule`](./projects/shell/src/app/app.module.ts) registers the browser modules, router, shared UI, HTTP support, and authentication interceptor.
6. [`AppComponent`](./projects/shell/src/app/app.component.ts) supplies the root router outlet and toast container.
7. [`AppRoutingModule`](./projects/shell/src/app/app-routing.module.ts) selects the page or feature module for the current URL.

The lazy import of `bootstrap.ts` is also useful to the Module Federation build setup: the application bootstrap is kept separate from the initial entry file.

## Shell routes and authentication

The shell routes are configured in [`app-routing.module.ts`](./projects/shell/src/app/app-routing.module.ts):

- `/auth/...` loads the shell's local authentication feature.
- `/` redirects to `/dashboard`.
- `/dashboard` loads the shell's local dashboard module.
- `/policies`, `/claims`, `/customers`, and `/payments` load remote feature modules.
- The main layout route group is protected by `AuthGuard`.

[`AuthGuard`](./projects/shared/src/lib/core/auth/auth.guard.ts) allows navigation when `AuthService` has a user; otherwise it creates a redirect to `/auth/login`. The authentication service uses demo users and browser storage; it is not connected to a production identity provider. The demo credentials are defined in [`auth.service.ts`](./projects/shared/src/lib/core/auth/auth.service.ts).

## How Module Federation connects the applications

Each remote is built as an independent Angular application and publishes an exposed feature module:

1. A user navigates to a shell route such as `/claims`.
2. The shell's router calls `loadRemoteModule()` with the remote's `remoteEntry.js` URL and exposed module name.
3. The remote entry file describes the modules and chunks that the browser can load from that remote.
4. The federation runtime loads the requested exposed module into the shell's Angular application.
5. The feature module adds its child routes and renders in the shell's router outlet.

For claims, the mapping is:

```text
Shell route /claims
  -> http://localhost:4202/remoteEntry.js
  -> exposed module ./ClaimsModule
  -> projects/claims/src/remote-entry.ts
  -> ClaimsModule
  -> ClaimsRoutingModule
```

The remote's exposure is configured in [`projects/claims/webpack.config.js`](./projects/claims/webpack.config.js), and [`remote-entry.ts`](./projects/claims/src/remote-entry.ts) exports `ClaimsModule`. The module imports [`ClaimsRoutingModule`](./projects/claims/src/app/features/claims/claims-routing.module.ts), which maps the feature's child paths to its list, new-claim, and detail components.

The other remotes use the same pattern with their own module names and ports. The shell's route definitions hold the remote URLs and exposed module names. The `remoteEntry.js` files are generated build output, not source files to edit.

This is not iframe embedding. The remote's JavaScript is fetched by the browser and its feature module is loaded into the shell's Angular runtime. The shell's layout remains in place while the remote feature is displayed.

### A remote can also run by itself

Each remote has its own `main.ts`, `bootstrap.ts`, and `RemoteAppModule`. These bootstraps let developers open a remote directly on its own port. For example, [`projects/policies/src/app/remote-app.module.ts`](./projects/policies/src/app/remote-app.module.ts) sets up standalone policies routes.

When the shell loads a remote, it loads the **exposed feature module**, not the remote's standalone root module. This is how the same feature can be developed on its own and then mounted inside the shell.

## Shared library and data

[`projects/shared/src/public-api.ts`](./projects/shared/src/public-api.ts) is the public surface of the `shared` library. It exports:

- Insurance domain models.
- Authentication, guards, and the HTTP interceptor.
- Services such as `ApiService`, storage, notifications, theme, and permissions.
- Reusable UI components, directives, pipes, and validators.

The TypeScript alias `shared` is configured in [`tsconfig.json`](./tsconfig.json). The shell and remote feature modules import shared code using that alias. The federation webpack configuration shares Angular dependencies as singletons and includes the `shared` mapping.

[`ApiService`](./projects/shared/src/lib/core/services/api.service.ts) currently provides in-memory mock data using RxJS `BehaviorSubject`s and observable methods. There is no backend API in this data flow. In the shell, features loaded into the same Angular application can use the shared root-provided services. When a remote is launched by itself, it has its own application runtime and in-memory service instance.

## Run locally

The shell depends on all four remote servers being reachable when their routes are used. Open five terminals from the repository root and run:

```powershell
npx ng serve shell
npx ng serve policies
npx ng serve claims
npx ng serve customers
npx ng serve payments
```

Then open `http://localhost:4200/`. Each remote's `remoteEntry.js` is served from its configured port.

The `start` script in [`package.json`](./package.json) is currently just `ng serve`. Because this workspace has multiple projects and no default project, plain `npm start` does not select the shell. Use `npx ng serve shell` or specify another project explicitly.

## Build

Build the shared library and applications explicitly:

```powershell
npm run build -- shared --configuration development
npm run build -- shell --configuration development
npm run build -- policies --configuration development
npm run build -- claims --configuration development
npm run build -- customers --configuration development
npm run build -- payments --configuration development
```

Build output is written under `dist/` (for example, `dist/shell` and `dist/claims`). Use `--configuration production` for production builds.

## Failure scenarios and troubleshooting

| Symptom | Likely cause | What to check or do |
| --- | --- | --- |
| `ng build` or `ng serve` says it cannot determine a project | The workspace contains multiple projects and no default project is selected. | Supply a project name, such as `npx ng serve shell` or `npm run build -- claims`. |
| Shell loads but a feature route fails | The remote server is stopped, its port is wrong, or its `remoteEntry.js` cannot be fetched. | Start the matching remote and check the URL in the shell route. For claims, check `http://localhost:4202/remoteEntry.js`. |
| `remoteEntry.js` loads but the remote module cannot be found | The exposed module name in the shell route does not match the remote's `exposes` key. | Compare the shell's `exposedModule` value with `exposes` in that remote's `webpack.config.js`, including the `./` prefix. |
| Remote module loads but Angular reports a module/export error | The `remote-entry.ts` export or shell's resolved module property does not match the actual feature module. | Check the remote entry export, the module class name, and the `.then((m) => m.<Module>)` expression in the shell route. |
| A remote builds by itself but fails inside the shell | The exposed feature module, federation config, shared dependency versions, or route integration differs from the standalone bootstrap path. | Confirm the remote exposes its feature module (not only its standalone root), and verify federation `shared` / `sharedMappings` settings and module names. |
| Build reports missing imports or injection-token errors | A source import path or shared-library export is invalid. | Check the import path and ensure symbols used by consumers are exported from `projects/shared/src/public-api.ts`. |
| Build fails during webpack setup with an error involving `tap` | A webpack plugin and the compiler may be using incompatible or duplicated webpack installations. | Check `npm ls webpack --all`, confirm the Angular-compatible custom webpack builder is used by the Angular 21 projects, and deduplicate/reinstall dependencies if the dependency tree is inconsistent. |
| Login succeeds but data changes do not persist after refresh or between standalone remotes | The current API is in-memory mock data, not a persistent backend. | This is expected with `ApiService` as currently implemented. A backend or persistent store is needed for durable shared data. |
| A protected route redirects to login | There is no session in browser storage, or the stored session is invalid/cleared. | Sign in with one of the demo accounts or inspect the session handling in `AuthService` and `StorageService`. |
| Shell starts but navigation to a remote gives no useful fallback page | The remote route uses `loadRemoteModule()` and does not define a route-specific offline/error component. | Check the browser console and remote network request. A dedicated error route or retry UI would need to be added if a user-facing fallback is desired. |

## Related project files

- Workspace and ports: [`angular.json`](./angular.json)
- Shell route and remote URLs: [`projects/shell/src/app/app-routing.module.ts`](./projects/shell/src/app/app-routing.module.ts)
- Shell federation setup: [`projects/shell/webpack.config.js`](./projects/shell/webpack.config.js)
- Claims federation setup: [`projects/claims/webpack.config.js`](./projects/claims/webpack.config.js)
- Shared library exports: [`projects/shared/src/public-api.ts`](./projects/shared/src/public-api.ts)
- Mock API/data service: [`projects/shared/src/lib/core/services/api.service.ts`](./projects/shared/src/lib/core/services/api.service.ts)
