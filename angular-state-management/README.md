# Angular State Management — 17 vs 22

A working Angular app that builds the **same three state problems twice**: once the way Angular 17
(November 2023) expected, once the way Angular 22 (June 2026) expects. Every demo is live; nothing
is a screenshot.

Built with Angular **22.3**, zoneless change detection, standalone components, signals and RxJS
interop. The core pages use no state library, so the framework's own signal primitives are visible;
`/ngrx` then rebuilds the same cart with `@ngrx/signals` 22 to show what the library adds.

## The idea in one paragraph

Angular 17 had a single general-purpose answer for state: put it in a service, expose it as a
`BehaviorSubject`, derive with RxJS operators, and read it with `| async`. Angular 22 keeps RxJS but
adds a primitive that the framework itself understands: the signal. A signal holds a value, tells
Angular exactly which consumers read it, and derives new values through `computed`. The practical
consequence is that "did I notify Angular?" disappears as a design question, and "is this source or
derived?" becomes the only one that matters.

## Pages

| Route       | Layer         | What it demonstrates                                                                 |
| ----------- | ------------- | ------------------------------------------------------------------------------------ |
| `/`         | Overview      | The comparison table, the release timeline, the four layers of state                  |
| `/local`    | Local state   | `signal` + `linkedSignal` + `computed` + `effect` vs fields, getters and `ngOnChanges` |
| `/store`    | Shared store  | Two live carts: `BehaviorSubject` + `async` pipe vs a private-signal store            |
| `/ngrx`     | Library store | The same signal cart rebuilt with `@ngrx/signals`, plus a live entity collection      |
| `/realtime` | Realtime      | A simulated live feed owned by a signal store; derived stats, sparklines, event log    |
| `/concepts` | Rules         | Change detection, derived state, async state, store choices, pitfalls, cheat sheet    |

Every concept page has an "Angular 22 / Angular 17" code panel with the two implementations side
by side; `/ngrx` pairs the hand-written `CartStore` with the `@ngrx/signals` version instead.

## Concepts covered

### 1. Local state — source, synced, derived

```ts
readonly planId = signal<PlanId>('team');          // source
readonly selected = signal<string[]>(['support']); // source

readonly seats = linkedSignal({                    // follows the plan, overridable
  source: this.planId,
  computation: (planId) => PLANS.find((p) => p.id === planId)?.defaultSeats ?? 1,
});

readonly monthly = computed(                       // derived, never stored
  () => (this.activePlan().pricePerSeat * this.seats() + this.addOnCost()) * 0.92,
);
```

**Before:** four fields, getters recomputed on every read, a manual reset of `seats` in
`ngOnChanges` *and* in the `setPlan()` handler, and a totals field updated from every mutation path.
The bug this design invites is a stale or duplicated value, not a crash.

### 2. Shared state — the store contract

```ts
@Injectable({ providedIn: 'root' })
export class CartStore {
  private readonly _lines = signal<CartLine[]>([]);   // private + writable
  readonly lines = this._lines.asReadonly();          // public + read-only
  readonly total = computed(() => this.subtotal() + this.tax());
  add(product: Product) { this._lines.update((lines) => addLine(lines, product)); }
}
```

**Before:** `private state = new BehaviorSubject<CartLine[]>([])`, `lines$` with `shareReplay`,
`count$`/`totals$` built with `map`/`combineLatest`, and a `| async` pipe per read. Each pipe is a
subscription; forgetting `shareReplay` duplicates the work, and reading the value outside a template
needs `take(1)` or a stored copy.

Both carts are on `/store` and can be used at the same time — the totals match because the data layer
is identical; only the container changed.

### 3. Realtime state — who owns the feed

```ts
@Injectable({ providedIn: 'root' })
export class RealtimeStore {
  private readonly _quotes = signal<Quote[]>(SEED);
  readonly quotes = this._quotes.asReadonly();
  readonly advancing = computed(() => this._quotes().filter((q) => q.price > q.previous).length);

  connect() { this.timer = setInterval(() => this._quotes.update((q) => q.map(nextTick)), 1000); }
  disconnect() { if (this.timer) clearInterval(this.timer); this.timer = null; }
}
```

**Before:** subscribe in `ngOnInit`, push into a component field, unsubscribe in `ngOnDestroy`,
recompute every derived number by hand (or rebuild them as more streams), and remember `OnPush`.
Leaving the page without unsubscribing leaked the timer.

**Now:** the store owns the interval, the component reads signals, and its only lifecycle code is
one `DestroyRef.onDestroy()` call. Updating four quotes produces one consistent read of every
computed stat instead of four intermediate emissions.

The feed is simulated with `setInterval` so the app is self-contained and deployable as a static
site. Swapping in a `WebSocket` means changing `connect()` only — the UI and every computed stay
untouched.

### 4. Change detection — the reason behind the API change

|                   | Angular 17 (zone.js)                                   | Angular 22 (zoneless)                          |
| ----------------- | ------------------------------------------------------ | ---------------------------------------------- |
| What triggers a render | Patched timers/XHR/promises/events, from the root | A signal write notifies the views that read it |
| `OnPush`          | Opt-in per component, marked by hand                   | Default strategy                               |
| Stale view risk   | Any mutation Angular cannot observe                    | A value that is mutated in place instead of `set` |
| Derived values    | Recomputed by whoever remembered to                    | Marked dirty by the graph, read lazily         |

### 5. Async state

`resource()` / `httpResource()` model `data` + `loading` + `error` as one state machine, where v17
usually meant three fields updated by hand. RxJS is still the right tool for debouncing, retries,
cancellation-heavy pipelines and existing streams; `toSignal()` and `toObservable()` convert in one
call in either direction.

### 6. Choosing a store

1. **Component signal** — one component needs it.
2. **Injectable signal store** — what `/store` uses: private signals, public read-only signals,
   `computed` selectors.
3. **Feature store with methods** — add validation, persistence, toasts.
4. **`@ngrx/signals`** — what `/ngrx` demonstrates: feature-composed stores, entity adapters,
   typed `patchState` writers and reusable store features.
5. **NgRx classic** — teams that need actions, reducers, effects and a full audit trail.

### 7. The same store with `@ngrx/signals`

```ts
export const NgRxCartStore = signalStore(
  { providedIn: 'root' },
  withState<CartState>({ lines: [] }),
  withComputed(({ lines }) => {
    const subtotal = computed(() => subtotalOf(lines()));
    const tax = computed(() => round2(subtotal() * 0.18));
    return { total: computed(() => round2(subtotal() + tax())) };
  }),
  withMethods((store) => ({
    add: (product: Product) =>
      patchState(store, { lines: addLine(store.lines(), product) }),
  })),
);
```

`signalStore` is an assembly function, not a second reactivity model. It creates the same private
writable signals, public read-only signals and `computed` selectors as the hand-written service,
but declares them through features and funnels writes through `patchState`. `/ngrx` runs the
library store and the plain store side by side on the same catalog. `withFeature`, `withHooks`,
`withEntities` and `withLinkedState` are the pieces a plain service has to hand-roll.

### 8. Entities — the catalog as a map

```ts
export const CatalogEntityStore = signalStore(
  { providedIn: 'root' },
  withEntities<Product>(),
  withHooks({
    onInit: (store) => patchState(store, setAllEntities(CATALOG)),
  }),
  withComputed(({ entities, entityMap }) => ({
    count: computed(() => entities().length),
    monitorPrice: computed(() => entityMap()['mon-27']?.price ?? null),
  })),
  withMethods((store) => ({
    addProduct: (product: Product) => patchState(store, addEntity(product)),
    changePrice: (id: string, price: number) =>
      patchState(store, updateEntity<Product>({ id, changes: { price } })),
    removeProduct: (id: string) => patchState(store, removeEntity(id)),
  })),
);
```

`withEntities<Product>()` normalizes the collection into `entities` (array for rendering),
`entityMap` (id → entity lookup) and `ids` (ordered keys). Mutations use the matching entity
updaters rather than rebuilding the array: `addEntity`, `updateEntity`, `removeEntity` and
`setAllEntities`. The live section on `/ngrx` adds a product, patches prices, removes items and
resets from `CATALOG`; the derived count, inventory value and map lookup update with every write.
Those edits belong to the entity collection only — the cart catalogs above keep using the
original `CATALOG` seed.

## What is intentionally *not* here

- **No state library on the concept pages.** Only `/ngrx` installs `@ngrx/signals`; the other pages
  show the framework pattern it formalizes, without a library layer.
- **No real network.** `/realtime` simulates a socket with an interval; the README explains exactly
  where to put a real one.
- **No SSR.** This project is about client state; the sibling `angular-17-vs-22` project covers
  rendering, `@defer` and hydration.

## Run it

Angular 22 needs Node `^22.22.3 || ^24.15.0 || >=26`. This repository includes a portable Node 24
runtime at `.tooling/node` (git-ignored) because the machine default is older.

### Git Bash

```bash
cd angular-state-management
PATH="/d/repos/new_learns/.tooling/node:$PATH" npm install
PATH="/d/repos/new_learns/.tooling/node:$PATH" npm start -- --port 4400
```

### PowerShell

```powershell
cd D:\repos\new_learns\angular-state-management
$env:PATH = "D:\repos\new_learns\.tooling\node;$env:PATH"
npm install
npm start -- --port 4400
```

Open <http://localhost:4400>.

### Production build

```bash
PATH="/d/repos/new_learns/.tooling/node:$PATH" npm run build
```

Output goes to `dist/angular-state-management/browser`. The build emits one lazy chunk per page.

## Structure

```
src/app/
  core/
    catalog.ts            plain data + pure cart helpers
    cart-store.ts         Angular 22 signal store (used by /store right panel)
    ngrx-cart-store.ts    the same cart built with @ngrx/signals (used by /ngrx)
    catalog-entity-store.ts the catalog as a withEntities<Product>() collection
    legacy-cart.service.ts Angular 17 BehaviorSubject store (left panel)
    realtime-store.ts     signal store owning the simulated feed
  pages/
    home/                 overview, comparison table, timeline
    local/                plan configurator (signal / linkedSignal / computed / effect)
    store/                both carts live + SignalCartComponent sharing the store
    ngrx/                 plain vs @ngrx/signals carts, feature-by-feature comparison
    realtime/             live tape, sparklines, interop clocks
    concepts/             rules, tables, pitfalls, cheat sheet
  shared/code-tabs.ts     v22 / v17 code viewer
```

## Verified

- `npm run build` — production build succeeds, all six pages are lazy chunks.
- All six routes render in headless Chrome with **no console errors or exceptions**.
- `/realtime`: auto-connects, status flips to `live`, quotes tick (updates counter advancing),
  derived advances/declines and sparkline paths update.
- `/store`: adding an item in either panel yields identical totals
  (`Subtotal $89.00 / Tax $16.02 / Total $105.02` in both), and the signal cart's quantity controls
  update the shared `CartStore`.
- `/local`: switching plan resets seats to that plan's default (10 → 25 for Scale); overriding the
  slider afterwards updates the annual total while keeping the plan.
- `/ngrx`: adding one keyboard to each cart yields the same totals
  (`Subtotal $89.00 / Tax $16.02 / Total $105.02`), and quantity changes through the
  `@ngrx/signals` methods update its `withComputed` values.
- `/ngrx` entities: the collection seeds to 4 products / `$591.00`; adding the microphone gives
  5 / `$740.00`; a `+$10` patch moves the monitor's `entityMap` lookup to `$339.00`; removing the
  microphone leaves 4 / `$601.00`; reset restores 4 / `$591.00`.
