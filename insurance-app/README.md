# 🛡️ SafeGuard Insurance

A complete, modular insurance management application built with **Angular**. It demonstrates a production-shaped architecture where every business area is a self-contained feature module that can also be deployed as an independent **micro-frontend**.

> **Demo accounts**
>
> | Role | Email | Password |
> |------|-------|----------|
> | Admin | `admin@safeguard.io` | `admin123` |
> | Agent | `agent@safeguard.io` | `agent123` |
> | Customer | `customer@safeguard.io` | `customer123` |

---

## 1. What is included

| Area | Capabilities |
|------|--------------|
| **Dashboard** | KPI cards, premium mix chart, policies expiring in 45 days, recent claim activity |
| **Policies** | Search, status/type filters, sorting, pagination, create, edit, detail, renew, cancel |
| **Claims** | Search, status filters, file a claim, claim journey timeline, approve/reject workflow, reviewer notes |
| **Customers** | Search, status filters, create/edit, 360° view with policies, claims, payments and risk metrics |
| **Payments** | Search, status/method filters, record payment, receipt view, print, mark paid, refund |
| **Auth** | Demo login, session persistence, route guard, HTTP bearer interceptor |
| **UI** | Responsive shell, collapsible sidebar, topbar, dark/light theme, toasts, modals, tables, badges, empty states |
| **Reusable code** | Shared module, 11 UI components, 3 directives, 3 pipes, validators, domain models, mock API |

All data is served by an in-memory API (`ApiService`) with realistic latency, so the app runs without a backend. Every feature talks to a feature service, never directly to hard-coded arrays — swapping in `HttpClient` later is a one-file change per module.

---

## 2. Architecture at a glance

```
src/app
├── core/                 # Singleton, app-wide concerns
│   ├── auth/             # AuthService, guards, interceptor
│   ├── services/         # ApiService, storage, theme, notifications, permissions
│   └── models/           # Domain interfaces and enums
├── shared/               # Reusable presentation layer
│   ├── components/       # button, card, badge, table, modal, form-field, …
│   ├── directives/       # highlight, click-outside, autofocus
│   ├── pipes/            # currencyFormat, statusColor, timeAgo
│   └── utils/            # validators, mock seed data
├── layout/               # Shell: sidebar + topbar + router outlet
├── features/             # One folder = one independently deployable module
│   ├── dashboard/
│   ├── policies/
│   ├── claims/
│   ├── customers/
│   ├── payments/
│   └── auth/
├── app-routing.module.ts # Lazy loads every feature module
├── app.module.ts         # Root module + HTTP interceptor
└── app.component.ts      # Router outlet + toast host
```

### Why this shape?

- **Feature isolation** – a feature owns its components, routes and service. Removing `features/claims` only requires removing one lazy route.
- **Shared module** – the design system is declared once and imported by every feature. There is no duplicated button/table/modal code.
- **Core singleton services** – auth, notifications, permissions and the API are `providedIn: 'root'`, so every micro-frontend can share one instance when loaded together.
- **Lazy loading** – each feature is a separate bundle (`loadChildren`), which is also the natural boundary for a remote entry.
- **No framework coupling in shared code** – pipes and validators are pure functions; components only depend on Angular primitives.

---

## 3. Shared module & reusable UI

`SharedModule` declares and exports:

| Type | Name | Purpose |
|------|------|---------|
| Component | `app-button` | Variants (`primary`, `secondary`, `danger`, `ghost`), sizes, loading state |
| Component | `app-card` | Surface with optional title, subtitle and footer projection |
| Component | `app-badge` | Status pill driven by `StatusColorPipe` |
| Component | `app-stat-card` | Dashboard KPI with icon, value and hint |
| Component | `app-data-table` | Column config, sorting, pagination, loading/empty states, row actions |
| Component | `app-modal` | Accessible overlay dialog with size variants |
| Component | `app-form-field` | Label, hint, error and required marker around any control |
| Component | `app-page-header` | Title, subtitle and projected actions |
| Component | `app-empty-state` | Friendly empty placeholder |
| Component | `app-spinner` | Inline loading indicator |
| Component | `app-toast-container` | Global toast host |
| Directive | `appHighlight` | Hover background highlight |
| Directive | `appClickOutside` | Closes dropdowns/menus on outside click |
| Directive | `appAutofocus` | Focuses an element after render |
| Pipe | `currencyFormat` | USD formatting with optional compact mode |
| Pipe | `statusColor` | Maps domain status to badge colour |
| Pipe | `timeAgo` | Human-readable relative dates |

Adding a component is a two-line change: declare it in `SharedModule` and add it to the `exports` array.

---

## 4. Feature highlights

### Dashboard
- Aggregates data in `ApiService.getDashboardStats()` so the UI receives a single view model.
- Shows active policies, open claims, collected payments and customer count.
- Premium mix bars are normalised against the largest product line.
- Expiring policies are calculated from the next 45 days.

### Policies
- Client-side search across policy number and customer name.
- Filters by status and product type.
- `DataTableComponent` provides sorting and pagination without external dependencies.
- Create/edit form uses reactive forms, custom date-range and amount validators, and patches an existing policy by route id.
- Renew extends the end date by one year and reactivates the policy. Cancel is a guarded destructive action.

### Claims
- File a claim by selecting a policy; the customer is derived automatically.
- Claim journey timeline derives its active step from the claim status.
- Users with the `claims.review` permission (admin/agent) can approve or reject.
- Reviewer notes are persisted on the claim record.

### Customers
- 360° view combines policies, claims and payments for one customer.
- Risk snapshot shows active policies, lifetime premium, open claims and a simple claims ratio.
- Create/edit form validates email and phone number.

### Payments
- Record a payment against a policy; the amount defaults to the monthly premium.
- Receipt view can be printed with `window.print()`.
- Admin can refund a paid payment; pending/failed payments can be marked paid.

### Auth & permissions
- `AuthService` stores the session in `localStorage` and exposes `currentUser$`.
- `AuthGuard` protects the shell; `RoleGuard` is available for role-specific routes.
- `PermissionService` maps roles to granular permissions (`policies.create`, `claims.review`, `payments.refund`, …), used by buttons and tables.
- `AuthInterceptor` attaches the bearer token and logs out on `401`.

### UX details
- Dark/light theme persisted in local storage and applied through CSS variables.
- Toast notifications auto-dismiss after four seconds.
- Responsive breakpoints collapse the sidebar into an overlay drawer.
- All tables, cards and forms share the same spacing, radius and colour tokens.

---

## 5. Micro-frontend readiness

Each `features/*` folder is already a micro-frontend candidate because it:

1. owns its routes (`*-routing.module.ts`);
2. owns its service (`*.service.ts`);
3. depends only on `SharedModule` and `core` contracts;
4. has no import from another feature module.

### Extracting a feature as a remote

1. Add `@angular-architects/module-federation` (or use webpack's `ModuleFederationPlugin` with `@angular-builders/custom-webpack`).
2. Expose the feature module from the remote:

```ts
// src/remote-entry.ts
export { PoliciesModule } from './app/features/policies/policies.module';
```

```js
// webpack.config.js (policies remote)
const { ModuleFederationPlugin } = require('webpack').container;

module.exports = {
  output: { publicPath: 'http://localhost:4201/', uniqueName: 'policies' },
  plugins: [
    new ModuleFederationPlugin({
      name: 'policies',
      filename: 'remoteEntry.js',
      exposes: { './PoliciesModule': './src/remote-entry.ts' },
      shared: {
        '@angular/core': { singleton: true, strictVersion: true },
        '@angular/common': { singleton: true, strictVersion: true },
        '@angular/router': { singleton: true, strictVersion: true },
        rxjs: { singleton: true, strictVersion: true }
      }
    })
  ]
};
```

3. Load it from the shell:

```ts
// shell routes
{
  path: 'policies',
  loadChildren: () =>
    loadRemoteModule({
      type: 'manifest',
      remoteName: 'policies',
      exposedModule: './PoliciesModule'
    }).then((m) => m.PoliciesModule)
}
```

4. Configure the shell `webpack.config.js` with a `ModuleFederationPlugin` `remotes` map and a `module-federation.manifest.json`:

```json
{
  "policies": "http://localhost:4201/remoteEntry.js",
  "claims": "http://localhost:4202/remoteEntry.js",
  "customers": "http://localhost:4203/remoteEntry.js",
  "payments": "http://localhost:4204/remoteEntry.js"
}
```

### Sharing state safely

- Mark Angular packages and RxJS as `singleton: true` so remotes reuse the host's DI container.
- Keep `ApiService`, `AuthService`, `NotificationService` and `PermissionService` in `core` and share them as singletons. This is why the modules only depend on interfaces, not on each other.
- Share `SharedModule` as a library (`ng-packagr`) or duplicate it through Module Federation with `singleton: false` for purely presentational components. For design consistency, a shared library is preferred.

A full explanation and copy-paste configs live in [`microfrontend/README.md`](./microfrontend/README.md).

---

## 6. Run it locally

```bash
cd insurance-app
npm install
npm start
```

Open `http://localhost:4200` and sign in with one of the demo accounts.

### Build

```bash
npm run build
```

The production build is emitted to `dist/insurance-app`.

---

## 7. Adding a new feature module

A repeatable four-step recipe:

1. Create `features/risk/` with `risk.module.ts`, `risk-routing.module.ts` and components.
2. Declare the components and import `SharedModule` + `RiskRoutingModule`.
3. Add a lazy route in `app-routing.module.ts`:
   ```ts
   { path: 'risk', loadChildren: () => import('./features/risk/risk.module').then(m => m.RiskModule) }
   ```
4. Add a navigation item in `layout/sidebar/sidebar.component.ts`.

If the feature needs a new domain type, add it to `core/models/insurance.models.ts`; if it needs a new reusable control, add it to `shared`.

---

## 8. Design decisions & trade-offs

| Decision | Why |
|----------|-----|
| NgModules rather than standalone components | The request explicitly asks for a shared module; NgModules also map cleanly to Module Federation remotes. |
| In-memory `ApiService` | The example runs anywhere. Every service returns Observables, so replacing it with `HttpClient` does not change callers. |
| Custom UI components instead of a component library | Keeps the example dependency-free and shows how the design system is composed. |
| CSS variables for theming | One attribute on `<html>` switches the entire palette; no component-level overrides. |
| Client-side filtering/pagination | Appropriate for a demo; the `DataTable` API can be fed server-paged data later. |
| `confirm()` for destructive actions | Simple and explicit in a demo. Swap for `ModalComponent` when a richer confirmation flow is needed. |

---

## 9. Suggested next steps

- Replace `ApiService` with real `HttpClient` endpoints and add `HttpClientTestingModule` tests.
- Add a shared `ng-packagr` library for `shared/` and `core/`.
- Add Module Federation manifests and split the build into shell + four remotes.
- Add E2E tests for the claim approval and payment refund journeys.
- Add a PDF receipt service and email delivery.
- Add server-side pagination and saved filter views.
