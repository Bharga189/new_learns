# RxJS Operators & How They Combine With Signals

Signals and RxJS are not rivals; they solve different halves of the same problem. Signals are
**state** (a current value you read). RxJS is **events over time** (values you compose, cancel,
retry and debounce). Modern Angular is signal-first at the edges and still RxJS in the middle.

Baseline: modern Angular (signals, `toSignal`/`toObservable` from `@angular/core/rxjs-interop`,
`resource`/`rxResource`/`httpResource` stable since **v22**).

---

## 1. The two models

| | Signals | RxJS Observables |
|---|---------|------------------|
| Shape | Always has a value (`signal(0)`) | May emit 0..n values, then complete or error |
| Read | Pull: `count()` | Push: `.subscribe(...)`, `async` pipe |
| Change detection | Tracked automatically, glitch-free | Needs `async` pipe, `toSignal`, or manual `markForCheck` |
| Composition | `computed()`, `effect()`, `linkedSignal()` | ~100 operators: `map`, `switchMap`, `debounceTime`, `retry` … |
| Cancellation | N/A (no subscription) | First-class: unsubscribe, `switchMap`, `takeUntil` |
| Time | Blind to time | Built for time: delay, debounce, throttle, interval, retry |
| Best at | Derived UI state | HTTP, websockets, user input streams, orchestration |

**The rule:** keep state in signals, keep streams in RxJS, and cross the boundary in exactly two
places — `toSignal()` going in, `toObservable()` going out.

```ts
readonly query = signal('');                                   // state (signal)

readonly results = toSignal(                                   // stream → state
  toObservable(this.query).pipe(                               // state → stream
    debounceTime(300),
    distinctUntilChanged(),
    switchMap(q => this.api.search(q)),
  ),
  { initialValue: [] as Result[] },
);
```

---

## 2. The operators that matter

You do not need to memorise the whole API. These cover the vast majority of real Angular code.

| Job | Operators | One-line use |
|-----|-----------|--------------|
| Create | `of`, `from`, `fromEvent`, `interval`, `timer`, `defer` | Start a stream; `defer` for lazy per-subscription work |
| Transform | `map`, `pluck` (legacy), `scan` | Shape values; `scan` accumulates (a reducer over time) |
| Filter | `filter`, `distinctUntilChanged`, `take`, `first`, `takeWhile` | Drop values |
| Rate-limit | `debounceTime`, `throttleTime`, `auditTime`, `sample` | Typing, scroll, resize |
| Flatten | `switchMap`, `mergeMap`, `concatMap`, `exhaustMap` | Map to an inner observable (HTTP) |
| Combine | `combineLatest`, `forkJoin`, `withLatestFrom`, `merge`, `zip`, `startWith` | Join streams |
| Errors | `catchError`, `retry`, `retryWhen`/`retry({count, delay})`, `throwError` | Recover or retry |
| Lifecycle | `takeUntil`, `takeUntilDestroyed`, `finalize` | Teardown |
| Share | `share`, `shareReplay`, `publishReplay` | Multicast one HTTP call |
| Side effects | `tap` | Logging, loading flags — must not transform |
| Scheduling | `observeOn`, `subscribeOn`, `asyncScheduler`, `queueScheduler` | Rarely needed in Angular |

### `scan` — where RxJS beats signals

```ts
// Running total of clicks, as a stream
readonly total$ = this.clicks$.pipe(scan((acc, n) => acc + n, 0));
```

With signals you would write `total.update(t => t + n)` in the handler. `scan` is the operator
form of the same idea and is how Redux reducers are modelled over an action stream.

### `catchError` — keep the outer stream alive

```ts
this.api.save(body).pipe(
  catchError(err => {
    this.toast.error('Save failed');
    return of(null);            // recover: emit a fallback, stream completes normally
  }),
);
```

Returning `throwError(() => err)` re-throws to the caller. Forgetting `catchError` inside a
long-lived pipeline (`switchMap` inner stream) kills the **outer** stream permanently — a classic
bug: one failed search and the search box stops working.

### `shareReplay` — one HTTP call, many subscribers

```ts
readonly config$ = this.http.get<Config>('/api/config').pipe(
  shareReplay({ bufferSize: 1, refCount: true }),
);
```

`refCount: true` drops the cache when the last subscriber leaves. Without it the source stays
subscribed forever (fine for a root singleton, a leak in a component-scoped service).

---

## 3. Choosing the flattening operator

This is the single most-asked RxJS interview question, and the one that causes real bugs.

| Operator | On a new outer value | Use for |
|----------|----------------------|---------|
| `switchMap` | **Cancels** the in-flight inner | Search, typeahead, route param changes, "latest wins" |
| `mergeMap` | Runs all inners **in parallel** | Independent fire-and-forget writes, uploads of separate files |
| `concatMap` | **Queues** inners, one at a time, in order | Sequential saves, ordered animations, event replay where order matters |
| `exhaustMap` | **Ignores** new outer values while busy | Login/signup buttons, "save" spam, refresh tokens |

```ts
// switchMap: typing fast cancels the older request
toObservable(this.query).pipe(
  debounceTime(300),
  distinctUntilChanged(),
  switchMap(q => this.api.search(q)),
);

// concatMap: every click is processed, in order, never overlapping
this.saveClicks$.pipe(
  concatMap(() => this.api.save(this.draft())),
);

// exhaustMap: a double-click cannot start a second login
this.loginClicks$.pipe(
  exhaustMap(() => this.auth.login(this.form.getRawValue())),
);
```

**Decision shortcut:** *Would a stale response be wrong?* → `switchMap`. *Must every event be
handled?* → `concatMap` (order matters) or `mergeMap` (it does not). *Must only one run at a
time?* → `exhaustMap`.

---

## 4. Recipes you will actually write

### 4.1 Typeahead search, signals outside

```ts
readonly results = toSignal(
  toObservable(this.query).pipe(
    debounceTime(300),
    distinctUntilChanged(),
    filter(q => q.trim().length > 1),
    switchMap(q => this.api.search(q).pipe(
      catchError(() => of([])),          // one failed search must not kill the pipeline
    )),
  ),
  { initialValue: [] as Result[] },
);
```

Flow in one line: `signal → observable → debounce → distinct → switchMap(cancel previous) → HTTP`.

### 4.2 Fetch whenever a signal changes (the modern way)

If the only consumer is the template, skip RxJS entirely:

```ts
readonly users = httpResource<User[]>(() => `/api/users?page=${this.page()}`);
```

`httpResource` (or `rxResource` when you need custom operators) already cancels the previous
request when `page()` changes, exposes `isLoading()`/`error()`/`value()`, and reloads with
`reload()`. Use `toObservable` + `switchMap` when you need operators Angular's resource does not
expose (retry policy, custom caching, request de-duplication across components).

### 4.3 Polling with a stop condition

```ts
readonly job = toSignal(
  timer(0, 2000).pipe(
    switchMap(() => this.api.getJob(this.jobId)),
    takeWhile(j => j.status !== 'done', true),   // include the final value
  ),
);
```

`takeWhile(predicate, true)` is the idiomatic "stop when finished, but keep the last emission".
Prefer a signal-driven alternative when you can: `httpResource` with an explicit `reload()` on a
button is easier to test and does not poll a background tab.

### 4.4 Filters combined into one request

```ts
readonly page = signal(1);
readonly sort = signal<'asc' | 'desc'>('asc');

readonly items = httpResource<Item[]>(() => ({
  url: '/api/items',
  params: { page: this.page(), sort: this.sort() },
}));
```

No `combineLatest` needed — the request function reads both signals and re-runs when either
changes. With RxJS it would be:

```ts
combineLatest([toObservable(this.page), toObservable(this.sort)]).pipe(
  switchMap(([page, sort]) => this.api.list({ page, sort })),
);
```

### 4.5 Parallel requests and "all or nothing"

```ts
// forkJoin: wait for all, emit once; fails fast if any fails
readonly dashboard = toSignal(forkJoin({
  user: this.api.me(),
  orders: this.api.orders(),
  alerts: this.api.alerts(),
}));
```

`forkJoin` is the RxJS `Promise.all`. Use `combineLatest` instead when you want intermediate
emissions as each source arrives.

### 4.6 Retry with backoff

```ts
this.api.flaky().pipe(
  retry({ count: 3, delay: (err, n) => timer(1000 * 2 ** n) }),
  catchError(() => of(null)),
);
```

Never `retry()` a non-idempotent POST blindly — retrying a create can duplicate records.

### 4.7 Debounced autosave from a form signal

```ts
private readonly draft = signal<Draft>(emptyDraft);

constructor() {
  toObservable(this.draft).pipe(
    debounceTime(800),
    distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
    concatMap(d => this.api.saveDraft(d).pipe(catchError(() => of(null)))),
  ).subscribe();
}
```

`concatMap` here guarantees saves land in order; `debounceTime` collapses keystrokes.

---

## 5. The four bridges

All from `@angular/core/rxjs-interop` (the last one from `@angular/core`).

### `toSignal(obs$, options)` — observable → signal

```ts
readonly users = toSignal(this.api.users(), { initialValue: [] as User[] });
readonly user  = toSignal(this.route.paramMap.pipe(map(p => p.get('id')!)), { requireSync: true });
```

| Option | Meaning |
|--------|---------|
| `initialValue` | Value before the first emission; makes the signal non-undefined |
| `requireSync: true` | Asserts the source emits synchronously (e.g. `BehaviorSubject`, `paramMap`); throws otherwise |
| `injector` | Pass explicitly when not in an injection context |
| `manualCleanup` | Keep the subscription alive past the injector's lifetime (rare; you own teardown) |

It subscribes **immediately** and unsubscribes when the injection context is destroyed — no
`ngOnDestroy` needed. Without `initialValue` or `requireSync` the type includes `undefined`, which
is the compiler telling you the truth about a cold source.

### `toObservable(sig$)` — signal → observable

```ts
this.selectedId$ = toObservable(this.selectedId);
```

Emits the current value on subscription, then every change. **It emits asynchronously** (on a
microtask, after change detection), not synchronously when you call `.set()`. Two consequences:

- `expect(toObservable(...))` in a test needs a flush/await, not just a `set()`.
- Combining several `toObservable`s can observe intermediate combinations; `debounceTime(0)` or a
  single `computed()` source avoids that.

### `takeUntilDestroyed(destroyRef?)` — teardown inside the pipe

```ts
this.route.queryParamMap.pipe(
  switchMap(params => this.api.search(params.get('q') ?? '')),
  takeUntilDestroyed(),          // needs an injection context (field initializer / constructor)
).subscribe(results => this.results.set(results));
```

Outside an injection context, pass one: `takeUntilDestroyed(this.destroyRef)` where
`destroyRef = inject(DestroyRef)`. This is the modern replacement for `Subject<void>` +
`takeUntil` in `ngOnDestroy`.

### `rxResource({...})` — RxJS inside a resource

```ts
readonly results = rxResource({
  params: () => ({ q: this.query(), page: this.page() }),
  stream: ({ params }) => this.api.search(params.q, params.page).pipe(
    retry({ count: 2 }),
    timeout(10_000),
  ),
});
```

`params` is a function of signals; when it changes the previous stream is unsubscribed and a new
one starts. `stream` receives the resolved params. Use `rxResource` when you want resource
semantics (loading/error/value/reload, SSR transfer) **and** custom operators; use `httpResource`
when it is plain HTTP; use `toSignal` when you do not need the resource wrapper.

---

## 6. Pitfalls that show up in code review

- **Nested `subscribe`.** `subscribe` inside `subscribe` is `switchMap`/`mergeMap` written the
  hard way — and it leaks, because the inner subscription is not tied to the outer one.
- **`subscribe()` in a component with no teardown.** Use `toSignal`, the `async` pipe, or
  `takeUntilDestroyed`.
- **Cold observable subscribed twice.** Two `http.get` calls for one dataset. Fix with
  `shareReplay({ bufferSize: 1, refCount: true })` or by converting once with `toSignal` and
  sharing the signal.
- **`toObservable` read as if synchronous.** It is not; see above.
- **Reading a signal inside an RxJS callback does not track it.** Tracking happens only in
  reactive contexts (`computed`, `effect`, `template`). If you must read a signal inside an
  `effect` without subscribing to it, wrap it in `untracked(() => ...)`.
- **`effect()` used to sync two pieces of state.** Leads to loops and ordering surprises. Use
  `computed()` (derive) or `linkedSignal()` (derive but still writable).
- **`distinctUntilChanged()` before `debounceTime()`** instead of after: you still debounce
  duplicates. Order matters — filter first is fine, but `debounceTime` then `distinctUntilChanged`
  is the usual intent.
- **`switchMap` where a write must not be cancelled.** Clicking "save" then navigating cancels
  the request; use `concatMap`/`mergeMap` or let the store own the call.
- **Forgetting `catchError` on the inner stream.** One error tears down the whole outer pipeline.
- **`async` pipe plus a manual `subscribe` on the same observable.** Two subscriptions, two HTTP
  requests unless shared.

---

## 7. "Do signals replace RxJS?"

No. They overlap on *state*, and signals win there. They do not overlap on *time*, and RxJS wins
there.

| Need | Use |
|------|-----|
| A value the template renders | `signal` / `computed` |
| State derived from other state | `computed` |
| Writable state that resets when a source changes | `linkedSignal` |
| Synchronising with a non-Angular API (canvas, map, localStorage) | `effect` |
| HTTP GET tied to parameters | `httpResource` |
| Typing, dragging, scrolling, websockets | RxJS |
| Cancellation, retry, timeout, debounce | RxJS |
| Combining 3+ async sources with ordering rules | RxJS |
| Queueing writes | RxJS (`concatMap`) or a store |

What signals **did** replace: most `BehaviorSubject` services (`currentUser$` → `currentUser`
signal), `async` pipe bookkeeping for simple state, and `combineLatest` for template-only derivation.

What they did **not** replace: anything where the *history* of values matters.

---

## 8. Testing note

- Marble tests (`TestScheduler`) remain the precise way to test operator chains; they are
  framework-agnostic and work under Vitest.
- For signal bridges, remember `toObservable` is async: use `await fixture.whenStable()` or
  `TestBed.tick()` before asserting.
- Prefer testing the **observable** (`firstValueFrom`, marble) over the component when the logic
  lives in the pipe.
- With Vitest's fake timers, `vi.advanceTimersByTime(300)` drives `debounceTime`; do not mix
  `whenStable()` with fake timers (the zoneless scheduler also uses timers). Call `TestBed.tick()`
  instead.

---

## 9. Likely interview questions

1. **`switchMap` vs `mergeMap` vs `concatMap` vs `exhaustMap`?** Cancel-previous, parallel, queued
   in order, ignore-while-busy. See the table in §3.
2. **How do you connect a signal to a stream and back?** `toObservable(sig)` out,
   `toSignal(obs$, {initialValue})` in; both are tied to the injection context for teardown.
3. **Why is `toObservable` not synchronous?** It batches through Angular's reactive graph and emits
   on a microtask so consumers see consistent values; tests must flush.
4. **How do you avoid leaks without `ngOnDestroy`?** `toSignal`, `async` pipe, and
   `takeUntilDestroyed()` in every long-lived pipe.
5. **How do you debounce a search in modern Angular?** Signal for the query, `toObservable` →
   `debounceTime` → `distinctUntilChanged` → `switchMap` → `toSignal`; or `httpResource` with a
   debounced signal if no operators are needed.
6. **What happens to the outer stream when an inner errors without `catchError`?** It errors and
   completes — the pipeline is dead until re-subscribed.
7. **How do you share one HTTP response between components?** `shareReplay({bufferSize: 1,
   refCount: true})`, or convert once to a signal in a root service and let consumers read it.
8. **When is `combineLatest` the wrong tool?** When one source must not emit until the others have
   (use `withLatestFrom`), or when you need one final value only (use `forkJoin`).
9. **Are signals and RxJS interoperable both ways?** Yes, with the four bridges above; the cost is
   an extra async hop when going signal → observable.
10. **What replaces `BehaviorSubject` in a service?** A `signal` (private writable, public
    `asReadonly()`); keep a `Subject` only when you need an event stream, not a current value.

---

## 10. One-line revision card

```
signal  = state now        → computed, effect, linkedSignal
RxJS    = values over time → map, filter, switchMap, debounceTime, retry, takeUntilDestroyed
bridge  = toObservable(sig) out, toSignal(obs) in, rxResource for both
flatten = switch(cancel) merge(parallel) concat(queue) exhaust(ignore)
rule    = state in signals, time in RxJS
```
