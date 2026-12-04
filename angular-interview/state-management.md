# State Management: Options and When to Use Each

Angular has no single blessed state container. It has a **scale**: a signal inside a component, a
service that exposes signals, a signal store library, and finally Redux-style NgRx. Picking the
wrong end of that scale is the most common architectural mistake in Angular codebases — and a
favourite interview topic.

Baseline: modern Angular (standalone APIs, signals, `resource`/`httpResource` stable since **v22**).

---

## 1. The spectrum at a glance

| Option | Scope | Boilerplate | Devtools / time travel | Reach for it when |
|--------|-------|-------------|------------------------|-------------------|
| **Component signal** `signal()` | One component | None | No | State no one else needs: form draft, toggle, hover, local counter |
| **Service with signals** | Feature or app | Low | No | Shared state with a small API: cart, session, filters, wizard |
| **Signal store library** (`@ngrx/signals`) | Feature or app | Medium | Yes (Redux DevTools via `@ngrx/store-devtools` for store) | Several features share it, you want one uniform shape, entities, hooks, RxJS methods |
| **Classic NgRx Store** (Redux) | App-wide | High | Yes, full | Large team, strict event log, undo/redo, many effects, state changed from everywhere |
| **`resource` / `httpResource`** | Server data | Very low | No | The state is really "data from the server" plus loading/error |
| **Query cache** (TanStack Query, etc.) | Server data | Low | Yes (its own devtools) | Heavy caching, background refetch, invalidation, offline |
| **Router params / URL** | Navigation | None | Browser | The state should survive reload and be shareable as a link |
| **`localStorage` / `sessionStorage`** | Per browser | Low | No | Preferences, theme, draft persistence across reloads |

Two rules that answer most questions before any library is involved:

1. **Server state is not client state.** Caching, refetching and invalidation belong to an HTTP
   layer (`httpResource`, query cache), not to a Redux store.
2. **Derived state is not state.** If you can compute it from existing signals, use `computed()` —
   never store a second copy that has to be kept in sync.

---

## 2. Level 1 — local component state

```ts
@Component({
  selector: 'app-counter',
  template: `
    <button (click)="dec()">-</button>
    <span>{{ count() }}</span>
    <button (click)="inc()">+</button>
  `,
})
export class CounterComponent {
  readonly count = signal(0);
  inc() { this.count.update(n => n + 1); }
  dec() { this.count.update(n => Math.max(0, n - 1)); }
}
```

Use it when the value dies with the component and nobody else reads it. This is not a "toy"
solution — most state in a well-factored app is local. A component that owns its state is easier
to test and cannot cause cross-screen bugs.

**Signals to move up a level:** a second component needs it, a sibling needs it, or you find
yourself passing it through three `input()`s that do not use it ("prop drilling").

---

## 3. Level 2 — a service that exposes signals

The workhorse. Private writable signals, public read-only ones, `computed()` for derivatives,
methods as the only mutation path.

```ts
// cart.store.ts
import { Injectable, computed, signal } from '@angular/core';

export interface CartLine {
  productId: string;
  name: string;
  price: number;
  qty: number;
}

@Injectable({ providedIn: 'root' })
export class CartStore {
  private readonly _lines = signal<CartLine[]>([]);
  private readonly _coupon = signal<string | null>(null);

  // public surface: read-only
  readonly lines = this._lines.asReadonly();
  readonly coupon = this._coupon.asReadonly();

  // derived: never stored
  readonly count = computed(() => this._lines().reduce((n, l) => n + l.qty, 0));
  readonly subtotal = computed(() => this._lines().reduce((s, l) => s + l.price * l.qty, 0));
  readonly total = computed(() => this.subtotal() * (this._coupon() ? 0.9 : 1));

  add(line: Omit<CartLine, 'qty'>, qty = 1): void {
    this._lines.update(lines => {
      const existing = lines.find(l => l.productId === line.productId);
      return existing
        ? lines.map(l => (l.productId === line.productId ? { ...l, qty: l.qty + qty } : l))
        : [...lines, { ...line, qty }];
    });
  }

  remove(productId: string): void {
    this._lines.update(lines => lines.filter(l => l.productId !== productId));
  }

  applyCoupon(code: string | null): void {
    this._coupon.set(code);
  }

  clear(): void {
    this._lines.set([]);
    this._coupon.set(null);
  }
}
```

Consumers just read signals, so they work with `OnPush` and zoneless change detection for free:

```ts
@Component({
  selector: 'app-cart-badge',
  template: `<span>{{ cart.count() }} items — {{ cart.total() | currency }}</span>`,
})
export class CartBadgeComponent {
  readonly cart = inject(CartStore);
}
```

Why this is enough for most apps:

- **Encapsulation** — `asReadonly()` means components cannot call `.set()` behind the store's back.
- **Testability** — `new CartStore()` or `TestBed.inject(CartStore)` with no framework mocking.
- **Granular reactivity** — `computed()` only recomputes what changed; no selector memoisation
  boilerplate.
- **Lazy loading** — provide it at a route instead of `'root'` and it dies with the route.

**Watch out for:** a single `AppStateService` with twenty signals and no boundaries. Split by
feature (`CartStore`, `SessionStore`, `CatalogFiltersStore`) and keep the API small.

---

## 4. Level 3 — a signal store library (`@ngrx/signals`)

`signalStore()` gives the hand-rolled store a **standard shape** without Redux: state,
derived values, methods and lifecycle hooks composed as features. No actions, no reducers.

```ts
// todos.store.ts
import { computed, inject } from '@angular/core';
import {
  patchState, signalStore, withComputed, withHooks, withMethods, withState,
} from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { tapResponse } from '@ngrx/operators';
import { pipe, switchMap, tap } from 'rxjs';

export interface Todo { id: string; title: string; done: boolean; }
type Filter = 'all' | 'open' | 'done';

interface TodosState {
  todos: Todo[];
  filter: Filter;
  loading: boolean;
  error: string | null;
}

const initialState: TodosState = { todos: [], filter: 'all', loading: false, error: null };

export const TodosStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),

  withComputed(({ todos, filter }) => ({
    visible: computed(() =>
      todos().filter(t =>
        filter() === 'all' ? true : filter() === 'done' ? t.done : !t.done)),
    openCount: computed(() => todos().filter(t => !t.done).length),
  })),

  withMethods((store, api = inject(TodosApi)) => ({
    setFilter(filter: Filter) {
      patchState(store, { filter });
    },
    load: rxMethod<void>(pipe(
      tap(() => patchState(store, { loading: true, error: null })),
      switchMap(() => api.list().pipe(
        tapResponse({
          next: todos => patchState(store, { todos, loading: false }),
          error: (e: Error) => patchState(store, { error: e.message, loading: false }),
        }),
      )),
    )),
    toggle(id: string) {
      patchState(store, {
        todos: store.todos().map(t => (t.id === id ? { ...t, done: !t.done } : t)),
      });
    },
  })),

  withHooks({
    onInit(store) { store.load(); },
  }),
);
```

```ts
@Component({
  selector: 'app-todos',
  template: `
    @for (todo of store.visible(); track todo.id) {
      <label>
        <input type="checkbox" [checked]="todo.done" (change)="store.toggle(todo.id)" />
        {{ todo.title }}
      </label>
    }
    <p>{{ store.openCount() }} open</p>
  `,
})
export class TodosComponent {
  readonly store = inject(TodosStore);
}
```

Feature cheat sheet:

| Feature | Adds |
|---------|------|
| `withState({...})` | State; each key becomes a `Signal` on the store |
| `withComputed(fn)` | `computed()` values derived from existing state |
| `withMethods(fn)` | Functions; the only sanctioned way to mutate |
| `withProps(fn)` | Non-state properties, e.g. injected dependencies |
| `withHooks({onInit, onDestroy})` | Init/teardown in an injection context |
| `withEntities<T>()` | `ids`, `entityMap`, `entities` plus `addEntity`, `updateEntity`, `setAllEntities` … |
| `rxMethod<T>(pipe(...))` | RxJS pipeline driven by a signal, a value, or nothing |
| `patchState(store, ...)` | Shallow/partial update, or a function of the previous state |

Choose it when the hand-rolled store starts being copy-pasted: every feature needs
`loading`/`error`, entity collections, or async methods. You keep plain signals at the consumer
side, so migration from level 2 is mechanical.

**Cost:** a dependency, a learning curve for reviewers, and a prescribed shape. It is not worth it
for one screen with three values.

---

## 5. Level 4 — classic NgRx Store (Redux)

Actions describe *what happened*, reducers compute the next state purely, effects handle side
effects, selectors read state. Every change is an event in a log.

```ts
// todos.actions.ts
export const TodosActions = createActionGroup({
  source: 'Todos',
  events: {
    'Load': emptyProps(),
    'Loaded Success': props<{ todos: Todo[] }>(),
    'Loaded Failure': props<{ error: string }>(),
    'Toggled': props<{ id: string }>(),
  },
});

// todos.reducer.ts
export const todosFeature = createFeature({
  name: 'todos',
  reducer: createReducer(
    initialState,
    on(TodosActions.loadedSuccess, (s, { todos }) => ({ ...s, todos, loading: false })),
    on(TodosActions.toggled, (s, { id }) => ({
      ...s,
      todos: s.todos.map(t => (t.id === id ? { ...t, done: !t.done } : t)),
    })),
  ),
});

// todos.selectors.ts
export const selectOpenCount = createSelector(
  todosFeature.selectTodos,
  todos => todos.filter(t => !t.done).length,
);

// todos.effects.ts
@Injectable()
export class TodosEffects {
  private actions$ = inject(Actions);
  private api = inject(TodosApi);

  load$ = createEffect(() =>
    this.actions$.pipe(
      ofType(TodosActions.load),
      switchMap(() =>
        this.api.list().pipe(
          map(todos => TodosActions.loadedSuccess({ todos })),
          catchError((e: Error) => of(TodosActions.loadedFailure({ error: e.message }))),
        ),
      ),
    ),
  );
}
```

**It earns its keep when:** many teams touch the same state, you need a full audit of events,
undo/redo or replay, or the business logic is genuinely an event workflow. `@ngrx/store-devtools`
gives time travel that no signal store matches out of the box.

**It costs:** 4–6 files per feature, ceremony for trivial updates, and a store that becomes a
god-object if you put server caches, UI flags and form drafts in it. NgRx itself now recommends
`@ngrx/signals` for local/feature state, so classic Store is increasingly an app-wide choice, not
a default.

`@ngrx/component-store` sits in between: a class-based store with `select`, `updater`, `effect`,
scoped to a component subtree. It predates signals; new code should prefer `signalStore`.

---

## 6. Server state: `resource`, `httpResource`, query caches

Most "state management" in a CRUD app is really **fetching**. Signals made this a first-class
Angular concern:

```ts
@Component({
  selector: 'app-user-detail',
  template: `
    @if (user.isLoading()) { <app-spinner /> }
    @else if (user.error()) { <p>Failed: {{ user.error()!.message }}</p> }
    @else { <h1>{{ user.value()!.name }}</h1> }
  `,
})
export class UserDetailComponent {
  private route = inject(ActivatedRoute);
  readonly id = toSignal(this.route.paramMap.pipe(map(p => p.get('id')!)), { requireSync: true });

  // refetches automatically whenever id() changes
  readonly user = httpResource<User>(() => `/api/users/${this.id()}`);
}
```

`httpResource` returns a `ResourceRef` with `value()`, `status()`, `isLoading()`, `error()`,
`reload()`, and (v22) `hasValue()`. It gives you:

- automatic cancellation when the request signal changes,
- loading/error states without boolean soup,
- no subscription to leak,
- SSR-friendly transfer of the resolved value.

Use it for **read** paths. For mutations, call `HttpClient` from a store method and then
`reload()` or patch the cached value — a resource is not a write queue.

When you need **cache lifetime control** (stale-while-revalidate, background refetch on focus,
optimistic updates across routes, garbage collection), a dedicated query cache such as TanStack
Query for Angular is a better fit than hand-rolling it, and it works fine beside signals.

Rule of thumb: *if the only reason the state exists is that the server has it, don't put it in a
store.*

---

## 7. URL, forms and persistence

These are state stores too — often the cheapest correct answer.

```ts
// URL as the source of truth for filters: shareable, survives reload, back button works
readonly filters = computed(() => ({
  q: this.route.snapshot.queryParamMap.get('q') ?? '',
  page: Number(this.route.snapshot.queryParamMap.get('page') ?? 1),
}));
```

| Kind | Where it belongs | Notes |
|------|------------------|-------|
| Current route / id | Router params | Never duplicate into a store; derive with `toSignal(paramMap)` |
| Filters, pagination, tabs | Query params | Shareable links, back/forward works for free |
| Form draft | Component signal, or a `form()` / `FormGroup` | Form value is state; keep it local until submit |
| Theme, language | Service signal + `localStorage` | Hydrate once at startup, write on change |
| Auth token | Service, memory + refresh cookie | Not `localStorage` if you can avoid it (XSS) |
| Offline queue | IndexedDB inside a service | Out of scope for a store library |

---

## 8. Choosing: flowchart

```mermaid
flowchart TD
    A[New piece of state] --> B{Used by more than one<br/>component or route?}
    B -- No --> C[signal in the component]
    B -- Yes --> D{Is it data the server owns?}
    D -- Yes --> E{Read-mostly?}
    E -- Yes --> F[httpResource / resource<br/>refetch on signal change]
    E -- No, complex cache --> G[Query cache<br/>TanStack Query]
    D -- No --> H{Many features, entities,<br/>uniform loading/error?}
    H -- No --> I[Injectable store:<br/>signals + computed + methods]
    H -- Yes --> J{Large team, event log,<br/>undo/redo, time travel?}
    J -- No --> K[NgRx SignalStore]
    J -- Yes --> L[NgRx Store + Effects]
    C --> M{Needs to survive navigation<br/>or be shared later?}
    M -- Yes --> I
    M -- No --> N[Keep it local]
    I --> O{Should it survive reload?}
    O -- Yes --> P[URL params or localStorage]
    O -- No --> Q[Done]
```

ASCII version for plain Markdown readers:

```
shared? ──no──> component signal ──needs to survive navigation?──no──> keep local
   │                                            └──yes──> service store
  yes
   └── server-owned? ──yes──> read-mostly? ──yes──> httpResource
          │                        └──complex cache──> query cache
          no
          └── many features/entities? ──no──> service store
                    └──yes──> need audit log / undo? ──no──> NgRx SignalStore
                                                          └──yes──> NgRx Store
```

---

## 9. Same feature, four ways

A counter, to show what each level costs:

| Level | Code | Lines |
|-------|------|-------|
| Component signal | `count = signal(0)` | 1 |
| Service store | `_count` + `count` + `inc()` | 6 |
| `signalStore` | `signalStore(withState({count:0}), withMethods(...))` | 8 |
| NgRx Store | action + reducer + selector + dispatch | ~35 |

The point is not that NgRx is bad; it is that the price must buy something. For a counter it buys
nothing. For a checkout flow with audit requirements it buys a lot.

---

## 10. Anti-patterns to name in an interview

- **Storing derived values.** `total` in a field next to `lines` drifts apart. Use `computed()`.
- **Exposing writable signals from a store.** Anyone can bypass validation; return
  `asReadonly()` and expose intent-named methods.
- **A global store for ephemeral UI state.** A sidebar toggle in a root store means every test
  must set it up. Keep it in the component.
- **Syncing two stores with an `effect`.** If A must always mirror B, they are one store.
- **`subscribe()` inside components** to feed a local field. Use `toSignal()` or the `async` pipe.
- **Duplicating router state.** `currentUserId` in a store that is also in the URL will eventually
  disagree with the URL.
- **Putting HTTP responses in NgRx as a cache.** You then hand-write invalidation, deduplication
  and cancellation that `httpResource`/query caches already do.
- **One store per component "for consistency".** Ceremony without benefit; `signal()` is the
  consistent choice.

---

## 11. Rules of thumb

- Start local, promote only when a second consumer appears. **Migration cost is low; over-design
  cost is permanent.**
- Use one store per **feature boundary**, not one per app and not one per component.
- The store's public API should read like a use case: `checkout()`, `applyCoupon()`, not
  `setState()`.
- Keep server data in `httpResource`/query cache; keep workflows and client state in the store.
- Signal stores compose: a `CheckoutStore` may inject `CartStore` and `SessionStore` and derive
  from their signals. Prefer composition over one big state object.
- Whatever you pick, **the component template should not care**. Reading `store.count()` is the
  same shape everywhere, which is what makes swapping levels cheap.

---

## 12. Likely interview questions

1. **Do you need NgRx in Angular?** No. Signals plus a service cover most apps; NgRx pays off with
   large teams, complex event flows, or audit/undo requirements.
2. **When would you choose `signalStore` over a hand-written service?** When several features
   repeat the same shape (state + computed + loading/error + async methods) or need entities and
   lifecycle hooks — standardisation and reuse, not raw capability.
3. **Where does server data belong?** In `httpResource`/`resource` or a query cache, not in a
   client store, so caching, cancellation and invalidation are handled once.
4. **What is wrong with copying `items` into `filteredItems`?** It is derived state; it can go
   stale. `computed()` is memoised and cannot disagree with the source.
5. **How do you keep a store testable?** Public read-only signals, mutations only through methods,
   dependencies injected (not imported), and no HTTP call hidden in a getter.
6. **How do you share state between lazy routes?** Provide the store at the route that owns it, or
   at root if it must outlive navigation; scope providers deliberately.
7. **What belongs in the URL?** Anything a user would expect to survive a reload or paste into
   chat: filters, page, selected tab, entity id.
8. **How do signals and NgRx coexist?** `@ngrx/signals` is built on signals; classic Store exposes
   selectors that you can bridge with `toSignal(store.select(sel))`.
9. **What is the risk of a single global store?** It becomes a shared mutable dumping ground:
   unclear ownership, test setup bloat, and any change risks unrelated screens.
10. **How do you handle optimistic updates?** Apply the change to state immediately, call the API,
    roll back (or refetch) on error — easiest inside a store method, not in a component.

---

## 13. One-line revision card

```
local signal → service with signals → NgRx signalStore → NgRx Store
server data  → httpResource / query cache   (not a store)
URL          → route params & query params  (not a store)
rule         → derive with computed, mutate with methods, promote late
```
