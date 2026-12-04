# Angular Application Startup: End to End

How a modern Angular app gets from `ng serve` to a rendered, interactive page — where the
lifecycle hooks fire along the way, and what runs before and after them.

Assumes the standalone API (`bootstrapApplication`); the NgModule path is covered in §8.

---

## 0. The whole thing on one page

| Stage | Who does it | What happens |
|-------|-------------|--------------|
| 1. Build | Angular CLI | TypeScript compiled, templates compiled **AOT** into component definitions, bundles emitted |
| 2. Load | Browser | `index.html` parsed, empty `<app-root>` element created, `main.js` executed |
| 3. Platform | `bootstrapApplication` | `PlatformRef`, root injector, `ApplicationRef`, `NgZone`/scheduler created |
| 4. Providers | DI | `appConfig` providers instantiated lazily; `APP_INITIALIZER` functions awaited |
| 5. Root component | `ComponentFactory` | `constructor` → `ngOnChanges`? → `ngOnInit` → `ngDoCheck` → `ngAfterContentInit` → `ngAfterContentChecked` |
| 6. View | Renderer | Child components created in template order, each running its full init hooks |
| 7. View hooks | `ApplicationRef` | Parent `ngAfterViewInit` → `ngAfterViewChecked` (after all children finish) |
| 8. First tick | Change detection | `ApplicationRef.tick()` renders the tree |
| 9. Router | Router initializer | Initial navigation resolves the route, lazy chunk loads, routed component runs the same hook chain |
| 10. Running | Zone / scheduler | Events → `tick()` → `ngDoCheck` / `ngAfterContentChecked` / `ngAfterViewChecked` |
| 11. Teardown | `ApplicationRef.destroy()` | `ngOnDestroy` for the tree, then injector/platform destroyed |

---

## 1. Build time (before the browser is involved)

```mermaid
flowchart LR
    A["angular.json"] --> B["entry: src/main.ts"]
    B --> C["TS compile"]
    C --> D["AOT template compile"]
    D --> E["esbuild bundles"]
    E --> F["dist/browser: index.html + main.js + polyfills.js + styles.css"]
```

`main.ts` is the entry point declared in `angular.json` (`projects.<app>.architect.build.options.main`).
Templates are compiled at build time by default (AOT), so the browser downloads ready-made
component definitions — there is no compiler in a production bundle.

---

## 2. Bootstrap in detail

### 2.1 `main.ts`

```ts
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app';

bootstrapApplication(AppComponent, appConfig)
  .catch(err => console.error(err));
```

```ts
// app.config.ts
import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(),
    // provideClientHydration(),   // SSR
    // provideZonelessChangeDetection(),  // no zone.js
  ],
};
```

### 2.2 Booting the app

```mermaid
flowchart TD
    A["ng build / ng serve"] --> B["Compiled AOT bundles"]
    B --> C["Browser parses index.html"]
    C --> D["Empty app-root element exists, nothing rendered"]
    D --> E["main.js runs → bootstrapApplication AppComponent"]
    E --> F["createPlatform + PlatformRef"]
    F --> G["Root environment injector built from appConfig providers"]
    G --> H["ApplicationRef created, NgZone or NoopNgZone attached"]
    H --> I["APP_INITIALIZER / provideAppInitializer functions run and are awaited"]
    I --> J["Root component created: constructor and DI"]
    J --> K["ngOnChanges skipped — root has no inputs"]
    K --> L["ngOnInit → ngDoCheck → ngAfterContentInit → ngAfterContentChecked"]
    L --> M["View created: DOM inserted into app-root, child components created"]
    M --> N["ngAfterViewInit → ngAfterViewChecked"]
    N --> O["ApplicationRef.tick — first change detection"]
    O --> P["Router initial navigation resolves the active route"]
    P --> Q["Routed component runs the same full hook chain"]
    Q --> R["Interactive app"]
```

Numbered, in the order Angular actually does it:

1. **`bootstrapApplication(rootComponent, config)`** — creates the platform via
   `createPlatform(...)`, unless one already exists (SSR reuses the server platform).
2. **Root injector** — `appConfig.providers` become the root `EnvironmentInjector`.
   Nothing is instantiated yet; providers are lazy.
3. **`ApplicationRef`** — the app-level object that owns views and runs change detection.
4. **`NgZone` / change-detection scheduler** — `provideZoneChangeDetection()` (default) or
   `provideZonelessChangeDetection()`. This decides *what* triggers a tick, not *whether* hooks run.
5. **App initializers** — `provideAppInitializer(fn)` (v19+) or the older `APP_INITIALIZER` token.
   The promise/observable is awaited **before the first render**, which is why config loading is
   done here rather than in `ngOnInit`. The router registers its own initializer here.
6. **`ComponentFactory.create()`** for the root component — DI resolves constructor parameters
   (services are created now), and the host element `<app-root>` is located in the DOM.
7. **Inputs bound** — none for the root component, so `ngOnChanges` does not fire here. It *would*
   fire for a component created with `@Input()` values.
8. **`ngOnInit`** — the first place with injected dependencies and inputs available, but **no view**.
9. **`ngDoCheck`, `ngAfterContentInit`, `ngAfterContentChecked`** — still before the view exists.
10. **View creation** — the renderer builds the template's DOM, creating every child component in
    template order; each child runs its own whole init chain (see §3).
11. **`ngAfterViewInit`, `ngAfterViewChecked`** — now `@ViewChild`, `ElementRef`, and child
    component instances exist.
12. **`ApplicationRef.tick()`** — change detection evaluates bindings and writes the DOM.
13. **Initial navigation** — resolved by the router initializer, so either before the first render
    (`enabledBlocking`) or right after it (`enabledNonBlocking`). A lazy route's chunk is fetched
    here, then the routed component is created and goes through steps 6–11.

`bootstrapApplication` returns a `Promise<ApplicationRef>`; the promise resolves once the app is
bootstrapped, so `await bootstrapApplication(...)` is valid (used in tests and SSR).

---

## 3. Hook order across a component tree

Parent with one child, both with inputs:

```mermaid
sequenceDiagram
    autonumber
    participant A as Angular
    participant P as Parent
    participant C as Child

    A->>P: constructor
    A->>P: ngOnChanges (firstChange)
    A->>P: ngOnInit
    A->>P: ngDoCheck
    A->>P: ngAfterContentInit
    A->>P: ngAfterContentChecked

    Note over A,C: parent view creation starts here — child is instantiated
    A->>C: constructor
    A->>C: ngOnChanges (firstChange)
    A->>C: ngOnInit
    A->>C: ngDoCheck
    A->>C: ngAfterContentInit
    A->>C: ngAfterContentChecked
    A->>C: ngAfterViewInit
    A->>C: ngAfterViewChecked

    Note over A,P: child is fully initialized before the parent's view hooks
    A->>P: ngAfterViewInit
    A->>P: ngAfterViewChecked

    Note over A,P: ApplicationRef.tick() — first render pass
```

The rule that falls out of this:

```
parent constructor / ngOnChanges / ngOnInit / ngDoCheck / ngAfterContent*
      → child constructor … ngAfterViewChecked   (entire child lifecycle)
      → parent ngAfterViewInit / ngAfterViewChecked
```

Useful consequences:

- A parent cannot read `@ViewChild(ChildComponent)` in `ngOnInit` — the child does not exist yet.
- A child cannot read data from the parent's `ngOnInit` result unless it is passed through an
  input binding, because the child is created *after* the parent's `ngOnInit`.
- A parent's `ngAfterViewInit` is the earliest safe moment to measure or call methods on children.

### What is available when

| Moment | Inputs | Injected services | Own view / `@ViewChild` | Projected content |
|--------|--------|-------------------|-------------------------|-------------------|
| `constructor` | ✗ | ✓ | ✗ | ✗ |
| `ngOnChanges` | ✓ (new values) | ✓ | ✗ | ✗ |
| `ngOnInit` | ✓ | ✓ | ✗ | ✗ |
| `ngAfterContentInit` | ✓ | ✓ | ✗ | ✓ |
| `ngAfterViewInit` | ✓ | ✓ | ✓ | ✓ |

---

## 4. The recurring change-detection cycle

After startup the app repeats one loop on every trigger (event, timer, HTTP, signal write,
`markForCheck`, `async` pipe emission):

```mermaid
flowchart LR
    A["Trigger: event / timer / HTTP / signal"] --> B["Scheduler (NgZone or zoneless)"]
    B --> C["ApplicationRef.tick"]
    C --> D["ngOnChanges if an input reference changed"]
    D --> E["ngDoCheck"]
    E --> F["ngAfterContentChecked"]
    F --> G["ngAfterViewChecked"]
    G --> H{"Zone is stable?"}
    H -- "no, another trigger queued" --> C
    H -- "yes" --> I["Idle, waiting for the next trigger"]
```

- `ngOnChanges` is not in every cycle — only when an input reference actually changes.
- `ngOnInit`, `ngAfterContentInit`, `ngAfterViewInit` never run again.
- Writing state inside `ngDoCheck` / `ngAfterViewChecked` without a guard causes an extra cycle
  and, in dev mode, `ExpressionChangedAfterItHasBeenCheckedError`.
- With zoneless change detection the loop is identical; only the trigger mechanism changes
  (signals, `markForCheck`, `async` pipe) — hooks still fire.

---

## 5. Router: where it fits in startup

```mermaid
flowchart TD
    A["bootstrapApplication"] --> B["app initializers"]
    B --> C["RouterInitializer: initial navigation"]
    C --> D["Match URL against routes"]
    D --> E{"Lazy route?"}
    E -- yes --> F["Download route chunk, loadComponent / loadChildren"]
    E -- no --> G["Use eagerly imported component"]
    F --> G
    G --> H["Guards and resolvers run"]
    H --> I["Routed component created inside router-outlet"]
    I --> J["constructor → ngOnChanges → ngOnInit → … → ngAfterViewChecked"]
    J --> K["Navigation ends, app ready"]
```

- The router's initial navigation is registered as an **app initializer**, which is why the first
  routed component can be part of the first render.
- `router-outlet` is just a directive with a `@ViewChild`-like anchor; the routed component is
  created during that outlet's view creation, so the shell component's `ngAfterViewInit` runs
  after the routed component's init when navigation happened during bootstrap.
- Route changes later reuse the same machinery: destroy the old component (`ngOnDestroy`) →
  create the new one (full hook chain).

---

## 6. Destroying the app

`appRef.destroy()` (or destroying the platform) tears down every attached view, running
`ngOnDestroy` on the component tree, then destroys the injector — which runs `ngOnDestroy` on
services and closes `DestroyRef` scopes (`takeUntilDestroyed` fires here).

In an SPA this normally happens only on a full page unload, so it matters mainly for:
micro-frontends that mount/unmount apps, tests (`fixture.destroy()`), and SSR.

---

## 7. Full timeline in one ASCII chart

```
  BUILD            browser
  ─────────────────────────────────────────────────────────────────────────────
  main.ts ──► AOT compile ──► bundles ──► index.html ──► main.js executes
                                                            │
  ┌──────────────────────── RUNTIME ────────────────────────┘
  │
  ├─ platform + PlatformRef created
  ├─ root injector built from appConfig
  ├─ ApplicationRef + NgZone/scheduler created
  ├─ APP_INITIALIZER / provideAppInitializer awaited   ← config, translations, router init
  │
  ├─ ROOT COMPONENT
  │    constructor                 (DI)
  │    ngOnChanges                 (skipped: no inputs)
  │    ngOnInit                    (inputs + services, no view)
  │    ngDoCheck
  │    ngAfterContentInit
  │    ngAfterContentChecked
  │    │
  │    ├─ CHILD COMPONENT (template order, one by one)
  │    │    constructor → ngOnChanges → ngOnInit → ngDoCheck →
  │    │    ngAfterContentInit → ngAfterContentChecked →
  │    │    ngAfterViewInit → ngAfterViewChecked
  │    │
  │    ngAfterViewInit              (@ViewChild ready)
  │    ngAfterViewChecked
  │
  ├─ ApplicationRef.tick()          first render pass
  ├─ router initial navigation ──► routed component (same hook chain)
  │
  └─ RUNNING: trigger → tick → ngOnChanges? / ngDoCheck / ngAfterContentChecked /
              ngAfterViewChecked  … repeat …  destroy → ngOnDestroy
```

---

## 8. The NgModule path (older/legacy apps)

```ts
// main.ts
platformBrowserDynamic()
  .bootstrapModule(AppModule)
  .catch(err => console.error(err));
```

```ts
@NgModule({
  declarations: [AppComponent],
  imports: [BrowserModule, AppRoutingModule],
  bootstrap: [AppComponent],   // tells Angular what to render at startup
})
export class AppModule {}
```

Differences from standalone bootstrap:

| Standalone | NgModule |
|-----------|----------|
| `bootstrapApplication(AppComponent, appConfig)` | `platformBrowserDynamic().bootstrapModule(AppModule)` |
| Root component passed as an argument | Root component named in `bootstrap: [...]` |
| Providers in `appConfig.providers` | Providers in `@NgModule({ providers })` or `forRoot()` |
| No `NgModule` needed | `AppModule` constructor runs during bootstrap |
| Tree-shakable, no `BrowserModule` import required for common directives | Requires `BrowserModule` (or `CommonModule` in lazy modules) |

After the root component is found, everything in §2.2 from step 6 onward is identical.

---

## 9. SSR and hydration (one paragraph each)

**SSR:** `main.server.ts` calls the same `bootstrapApplication`, but on a
`ServerPlatform` — providers run, app initializers run, components run `constructor`,
`ngOnChanges`, `ngOnInit`, `ngDoCheck`, and render to a string. Browser-only APIs are absent, so
DOM work belongs in `afterNextRender` or behind `isPlatformBrowser`.

**Hydration:** `provideClientHydration()` makes the client-side bootstrap *reuse* the
server-rendered DOM instead of recreating it. The hook chain still runs on the client
(`ngOnInit` etc. run twice overall: once on the server, once on the client), and
`afterNextRender` fires after hydration completes — which is why it is the modern substitute for
DOM access in `ngAfterViewInit`.

---

## 10. Where to put startup logic

| Need | Correct place |
|------|---------------|
| Read config / translations before first render | `provideAppInitializer` (v19+) or `APP_INITIALIZER` |
| Set up state that depends on `@Input()` | `ngOnInit` |
| React to an input changing | `ngOnChanges` / `effect()` for signal inputs |
| Wire a third-party widget, measure DOM | `ngAfterViewInit`, or `afterNextRender` for browser-only work |
| Cleanup subscriptions, timers, listeners | `ngOnDestroy` / `takeUntilDestroyed` |
| Global error handling, HTTP interceptors, auth guard | DI providers, not a component hook |

---

## 11. Interview Q&A for the startup flow

1. **What is the entry point of an Angular app?** `main.ts` for the browser build
   (`main.server.ts` for SSR), which calls `bootstrapApplication` (or `bootstrapModule`).
2. **What does `bootstrapApplication` do?** Creates the platform and root injector, builds
   `ApplicationRef`, runs app initializers, instantiates the root component against `<app-root>`,
   and attaches its view for change detection.
3. **In what order do lifecycle hooks run during bootstrap?** Root `constructor` →
   (`ngOnChanges` if inputs) → `ngOnInit` → `ngDoCheck` → `ngAfterContentInit` →
   `ngAfterContentChecked` → children fully initialize → `ngAfterViewInit` → `ngAfterViewChecked`.
4. **Why does the root component have no `ngOnChanges`?** Nothing binds inputs to it; the root is
   created by Angular, not by a parent template.
5. **When does the first change detection run?** After the root component's view is created,
   via `ApplicationRef.tick()`.
6. **Where does routing start?** In an app initializer registered by `provideRouter`, so the first
   route is resolved before/around the first render.
7. **When are services instantiated?** Lazily, on first injection — usually when a component's
   constructor asks for one, i.e. during that component's creation.
8. **What can delay bootstrap?** App initializers (blocking promises), route guards/resolvers for
   the initial URL with `enabledBlocking`, and lazy chunks needed for the first route.
9. **How does zoneless change detection change startup?** Hooks are unchanged; only the trigger to
   run `tick()` changes — signals and explicit `markForCheck`/`async` pipe instead of zone patches.
10. **How do you destroy an Angular app?** `appRef.destroy()` — destroys views (`ngOnDestroy`) and
    the injector (service teardown, `DestroyRef` callbacks).

---

## 12. One-line revision card

```
build (AOT) → index.html → main.ts → bootstrapApplication →
platform + injector + ApplicationRef + zone →
app initializers → root constructor → ngOnChanges? → ngOnInit → ngDoCheck →
ngAfterContentInit → ngAfterContentChecked → children fully init →
ngAfterViewInit → ngAfterViewChecked → tick() → router initial navigation →
running: tick loop → destroy: ngOnDestroy
```

See also: [`README.md`](./README.md) for the hook-by-hook reference.
