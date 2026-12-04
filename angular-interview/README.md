# Angular Component Lifecycle

A component (or directive) is created, rendered, updated and destroyed by Angular, not by you.
Angular calls a fixed sequence of **lifecycle hooks** along the way; you implement only the ones
you need by adding the method to the class and listing the interface from `@angular/core`.

Everything below applies to standalone components, NgModule declarations and directives alike.

---

## 1. The hooks in execution order

| # | Hook | Interface | Called |
|---|------|-----------|--------|
| 0 | `constructor` | — (not a hook) | Instance created by DI. Inputs are **not** available yet |
| 1 | `ngOnChanges` | `OnChanges` | Before `ngOnInit`, then again on **every** change of an `@Input()` value (reference change) |
| 2 | `ngOnInit` | `OnInit` | Once, after the first `ngOnChanges` |
| 3 | `ngDoCheck` | `DoCheck` | Every change-detection run, right after `ngOnChanges`/`ngOnInit` |
| 4 | `ngAfterContentInit` | `AfterContentInit` | Once, after projected content (`<ng-content>`) is initialized |
| 5 | `ngAfterContentChecked` | `AfterContentChecked` | After every check of projected content |
| 6 | `ngAfterViewInit` | `AfterViewInit` | Once, after the component's own view and child views are initialized |
| 7 | `ngAfterViewChecked` | `AfterViewChecked` | After every check of the component's view |
| 8 | `ngOnDestroy` | `OnDestroy` | Once, just before Angular destroys the component |

Three hooks fire **once** (`ngOnInit`, `ngAfterContentInit`, `ngAfterViewInit`); the rest can fire
many times.

---

## 2. Order of execution

```
constructor
   │
ngOnChanges            (only if the component has inputs)
   │
ngOnInit
   │
ngDoCheck
   │
ngAfterContentInit
   │
ngAfterContentChecked
   │
ngAfterViewInit
   │
ngAfterViewChecked
   │
   ├──────── every change-detection cycle ────────┐
   │  ngOnChanges (only when an input changed)    │
   │  ngDoCheck                                   │
   │  ngAfterContentChecked                       │
   │  ngAfterViewChecked                          │
   └──────────────────────────────────────────────┘
   │
ngOnDestroy
```

Inside one cycle the order is always: **input changes → check the component → check projected
content → check the view**. That ordering is the reason `ngAfterViewInit` can see `@ViewChild`
results while `ngOnInit` cannot.

---

## 3. What each hook is for

### `constructor`
Dependency injection only. Do not read `@Input()`, do not call HTTP, do not touch the DOM.
`@Input()` values are assigned by Angular *after* construction, so they are still `undefined`.

### `ngOnChanges(changes: SimpleChanges)`
Fires whenever an input binding produces a **new value/reference**, before the view is checked.
`SimpleChanges` holds `currentValue`, `previousValue` and `firstChange` per input.

```ts
ngOnChanges(changes: SimpleChanges) {
  if (changes['userId'] && !changes['userId'].firstChange) {
    this.reload(changes['userId'].currentValue);
  }
}
```

Does **not** fire for mutations (`arr.push(...)`), only for a new reference. Does **not** fire for
signal inputs — use `effect()` or `computed()` there.

### `ngOnInit()`
The real "start" method. Best place for setup that depends on inputs: initial data fetch, form
building, subscriptions, timers. Runs once even if there are no inputs (in which case
`ngOnChanges` is skipped).

### `ngDoCheck()`
Custom change detection for things Angular cannot see. Runs on **every** cycle, so it must be
cheap and must not set state without a guard — otherwise you cause an infinite loop or
`ExpressionChangedAfterItHasBeenCheckedError`.

### `ngAfterContentInit()` / `ngAfterContentChecked()`
Content = markup placed **between** your component's tags and rendered through `<ng-content>`.
`@ContentChild` / `@ContentChildren` are populated before `ngAfterContentInit` runs.

### `ngAfterViewInit()` / `ngAfterViewChecked()`
View = the component's own template plus its child components.
`@ViewChild` / `@ViewChildren` and `ElementRef` are available here for the first time — this is
where DOM measurement and third-party widget initialization belong. Not `ngOnInit`.

### `ngOnDestroy()`
Cleanup: unsubscribe, clear intervals/timeouts, remove global listeners, close sockets, cancel
pending requests, detach from stores. Forgetting this is the classic memory-leak interview answer.

---

## 4. Complete example

```ts
import {
  Component, Input, SimpleChanges,
  OnChanges, OnInit, DoCheck,
  AfterContentInit, AfterContentChecked,
  AfterViewInit, AfterViewChecked, OnDestroy,
  ViewChild, ElementRef, inject, ChangeDetectorRef
} from '@angular/core';

@Component({
  selector: 'app-demo',
  standalone: true,
  template: `<p>{{ value }}</p><ng-content />`,
})
export class DemoComponent
  implements OnChanges, OnInit, DoCheck,
             AfterContentInit, AfterContentChecked,
             AfterViewInit, AfterViewChecked, OnDestroy {

  @Input() value = '';
  @ViewChild('box') box?: ElementRef<HTMLDivElement>;

  private cdr = inject(ChangeDetectorRef);

  constructor() { console.log('1 constructor'); }          // DI only

  ngOnChanges(c: SimpleChanges) { console.log('2 ngOnChanges', c); }

  ngOnInit() { console.log('3 ngOnInit'); }                 // inputs ready, view not

  ngDoCheck() { console.log('4 ngDoCheck'); }               // every cycle: keep it cheap

  ngAfterContentInit() { console.log('5 ngAfterContentInit'); }

  ngAfterContentChecked() { console.log('6 ngAfterContentChecked'); }

  ngAfterViewInit() { console.log('7 ngAfterViewInit'); }   // DOM / @ViewChild ready

  ngAfterViewChecked() { console.log('8 ngAfterViewChecked'); }

  ngOnDestroy() { console.log('9 ngOnDestroy'); }           // cleanup everything
}
```

Expected console output on first creation:

```
1 constructor
2 ngOnChanges
3 ngOnInit
4 ngDoCheck
5 ngAfterContentInit
6 ngAfterContentChecked
7 ngAfterViewInit
8 ngAfterViewChecked
```

Later cycles print only `4 / 6 / 8` (plus `2` when the input reference changes); destroying the
component appends `9`.

---

## 5. Rules of thumb that prevent most bugs

- **Constructor vs `ngOnInit`:** constructor = injection; `ngOnInit` = inputs are set, do setup.
- **`ngOnChanges` ≠ deep watch.** New reference triggers it; in-place mutation does not.
- **`@ViewChild` is `undefined` in `ngOnInit`.** It is ready in `ngAfterViewInit` only.
- **Writing state in `ngAfterViewInit`/`ngAfterViewChecked`** can throw
  `ExpressionChangedAfterItHasBeenCheckedError` in dev mode, because the view was already
  checked. Fix the design, or defer with `queueMicrotask` / `setTimeout` /
  `cdr.detectChanges()`.
- **`ngDoCheck` and `ngAfterViewChecked` run constantly.** No HTTP, no heavy loops, no unguarded
  state writes.
- **`ngOnDestroy` is not optional** for subscriptions, timers and listeners. Use
  `takeUntilDestroyed(this.destroyRef)` with RxJS instead of manual `unsubscribe()` where possible.
- **Order of children:** a parent's `ngAfterViewInit` runs **after** its children's
  `ngAfterViewInit`. Child `ngOnInit` runs before parent `ngOnInit` only for view children; the
  reliable rule to remember is "inputs flow down, events flow up".
- **`async` pipe / signals** handle their own teardown — prefer them over manual subscriptions.

---

## 6. Modern Angular additions (interview bonus)

| Feature | Why it matters |
|---------|----------------|
| **Signal inputs** `input()` / `input.required()` | `ngOnChanges` does not fire. Use `effect()` or `computed()` to react |
| **`afterNextRender` / `afterRender`** | Safer than `ngAfterViewInit` for DOM work: runs after the browser paints, and is SSR-safe |
| **`DestroyRef` + `takeUntilDestroyed()`** | Declarative teardown inside DI scope instead of `ngOnDestroy` boilerplate |
| **`ngOnDestroy` on services** | Works when the service is `providedIn: 'root'` only at app teardown; for component-level providers it follows the component |
| **SSR** | `ngOnInit`/`ngOnChanges`/`ngDoCheck` run on the server; DOM/browser APIs must be guarded with `isPlatformBrowser` or moved to `afterNextRender` |
| **Zoneless change detection** | The hooks still exist and still fire; only the trigger for checking changed |

---

## 7. Likely interview questions

1. **Difference between constructor and `ngOnInit`?** Constructor runs at instantiation, before
   inputs exist and before the view exists; it should only inject. `ngOnInit` runs once after
   inputs are bound — the place for initialization logic.
2. **When does `ngOnChanges` fire?** Before `ngOnInit` and on every change to an input's
   reference/value; never on mutation of the same object, never for signal inputs.
3. **Why is `@ViewChild` empty in `ngOnInit`?** The view is not created yet; view queries resolve
   just before `ngAfterViewInit`.
4. **Content vs view hooks?** Content is what the parent projects in (`ng-content`);
   view is the component's own template and children.
5. **How do you avoid memory leaks?** Unsubscribe in `ngOnDestroy`, use `async` pipe,
   `takeUntilDestroyed`, and clear timers/listeners.
6. **What is `ExpressionChangedAfterItHasBeenCheckedError`?** Dev-mode error when a value changes
   after Angular already checked it — usually caused by writing state in a check-phase hook.
7. **Do hooks run on the server with SSR?** Yes (`constructor`, `ngOnChanges`, `ngOnInit`,
   `ngDoCheck`), but browser-only APIs are unavailable until hydration.
8. **What runs when an input changes at runtime?** `ngOnChanges` → `ngDoCheck` →
   `ngAfterContentChecked` → `ngAfterViewChecked` for that component, then its view is checked.

---

## 8. One-line revision card

```
constructor → ngOnChanges → ngOnInit → ngDoCheck →
ngAfterContentInit → ngAfterContentChecked →
ngAfterViewInit → ngAfterViewChecked →
(ngOnChanges?) → ngDoCheck → ngAfterContentChecked → ngAfterViewChecked →
ngOnDestroy
```

---

## See also

- [`app-bootstrap-flow.md`](./app-bootstrap-flow.md) — how the app starts end to end:
  `main.ts` → `bootstrapApplication` → root and child components → first change detection
  → router, with flowcharts and the hook order across the component tree.
- [`http-guards-signals.md`](./http-guards-signals.md) — `HttpClient`, functional interceptors,
  route guards (`CanActivate`, `CanMatch`, `CanDeactivate`, `Resolve`) and signals, including how
  all four compose in one request flow.
- [`state-management.md`](./state-management.md) — the full spectrum from a component `signal()` to
  a service store, NgRx `signalStore` and classic NgRx Store, plus where server state, URL state and
  persistence belong, with a decision flowchart and anti-patterns.
- [`rxjs-signals.md`](./rxjs-signals.md) — the operators that matter, how to choose between
  `switchMap`/`mergeMap`/`concatMap`/`exhaustMap`, and the four bridges (`toSignal`,
  `toObservable`, `takeUntilDestroyed`, `rxResource`) with recipes and pitfalls.
- [`testing.md`](./testing.md) — Vitest setup, `TestBed` anatomy, signal/zoneless change detection
  in tests, `HttpTestingController`, router and guard testing, and component harnesses for CDK and
  Angular Material.
- [`e2e-flow/`](./e2e-flow/README.md) — a runnable Angular 21 project that puts the docs together:
  bootstrap → guarded route → login → bearer-token interceptor → signal store → task dashboard,
  with Vitest specs and a Playwright journey test.
