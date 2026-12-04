# Angular Testing: TestBed, HttpTestingController & Component Harnesses

Three layers of the same story: **TestBed** builds a component or service in isolation,
**HttpTestingController** replaces the network with something you can assert on, and **component
harnesses** talk to a component through its public, user-facing API instead of its DOM.

Baseline: Angular v21+ where **Vitest is the default and stable unit-test runner**; the APIs below
also work under Karma/Jasmine.

---

## 1. Setup: what runs the tests

| Piece | Default today | Notes |
|-------|---------------|-------|
| Runner | **Vitest** (stable since v21) | `ng test`; `describe`/`it`/`expect`/`vi` are available |
| Builder | `@angular/build:unit-test` | Replaces `@angular/build:karma` in `angular.json` |
| DOM | `jsdom` (or `happy-dom` if installed) | Node, no real browser; browser mode is optional |
| Browser mode | `@vitest/browser-playwright` etc. | For layout/visual behaviour jsdom cannot model |
| Legacy | Karma + Jasmine | Still supported; migration is experimental |

```jsonc
// angular.json — the only thing that matters for this doc
"test": {
  "builder": "@angular/build:unit-test"
}
```

Two migration facts worth knowing:

- `fakeAsync`, `flush`, `tick` (zone version) and `waitForAsync` are **zone.js helpers**. Under
  Vitest they need `zone.js/plugins/vitest-patch` in the test target's `polyfills`. The recommended
  path is native `async`/`await` plus Vitest fake timers (`vi.useFakeTimers()`).
- The `unit-test` builder does not accept build options (`styles`, `assets`, `polyfills`) inline the
  way Karma did; put them on a `testing` build configuration and point `buildTarget` at it.

A spec file is still `*.spec.ts` next to the code:

```ts
// counter.spec.ts
import { CounterComponent } from './counter';

describe('CounterComponent', () => {
  it('starts at zero', () => {
    // ...
  });
});
```

---

## 2. TestBed anatomy

`TestBed` is a per-test Angular environment. Every test gets a fresh injector; `beforeEach` configures
it, `afterEach` (automatic in the CLI setup) tears it down.

```ts
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

describe('GreetingComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GreetingComponent],          // standalone component under test
      providers: [{ provide: Clock, useValue: { now: () => new Date('2026-01-01') } }],
    }).compileComponents();                   // resolves templateUrl/styleUrl
  });

  it('renders the name', () => {
    const fixture = TestBed.createComponent(GreetingComponent);
    fixture.componentRef.setInput('name', 'Ada');   // signal/`@Input` inputs
    fixture.detectChanges();                        // first render

    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Hello, Ada');
  });

  it('reacts to clicks', () => {
    const fixture = TestBed.createComponent(GreetingComponent);
    fixture.detectChanges();

    const button = fixture.debugElement.query(By.css('button'));
    button.nativeElement.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.count()).toBe(1);
  });
});
```

The pieces:

| API | What it does |
|-----|--------------|
| `configureTestingModule({imports, providers, declarations})` | Declares the module scope for this test |
| `.compileComponents()` | Compiles external templates; needed with `templateUrl` (async) |
| `TestBed.createComponent(C)` | Creates host + component instance (`fixture`) |
| `fixture.componentInstance` | The class instance — call methods, read signals |
| `fixture.nativeElement` | The host DOM element |
| `fixture.debugElement` | Debug wrapper: `query(By.css(...))`, `queryAll`, `injector` |
| `fixture.detectChanges()` | Run change detection for this fixture |
| `fixture.whenStable()` | Await pending async work (HTTP, resources, `afterNextRender`) |
| `fixture.componentRef.setInput('x', v)` | Set an input the way a parent would |
| `TestBed.inject(Token)` | Resolve a provider from the test injector |

**Providers are the seam.** Prefer replacing a dependency at the DI boundary over spying on the
component's internals:

```ts
providers: [
  { provide: UserApi, useValue: { list: () => of([{ id: '1', name: 'Ada' }]) } },
]
```

`TestBed.overrideProvider` / `overrideComponent` exist for the cases where you must change an
already-configured module:

```ts
TestBed.overrideComponent(CartComponent, {
  set: { template: `<p>stub</p>`, providers: [{ provide: CartStore, useClass: CartStoreStub }] },
});
```

Use `overrideComponent` sparingly; it lets a test pass against a template that does not exist in
production.

### Testing a service

Most services need no TestBed at all:

```ts
it('adds lines', () => {
  const store = new CartStore();
  store.add({ productId: 'p1', name: 'Pen', price: 2 });
  expect(store.count()).toBe(1);
});
```

Use `TestBed.inject` only when the service needs Angular DI (`HttpClient`, `Router`, another
service, `DestroyRef`).

---

## 3. Signals and zoneless change detection

Zoneless is the default, so **nothing happens automatically** after an async boundary. Drive change
detection explicitly:

```ts
it('updates the total', async () => {
  const fixture = TestBed.createComponent(CartBadgeComponent);
  fixture.detectChanges();

  fixture.componentInstance.cart.add({ productId: 'p1', name: 'Pen', price: 2 });
  await fixture.whenStable();        // or: fixture.detectChanges()
  expect(fixture.nativeElement.textContent).toContain('2');
});
```

| Situation | What to call |
|-----------|--------------|
| After a synchronous `signal.set()` | `fixture.detectChanges()` |
| After HTTP/resource/timer work | `await fixture.whenStable()` |
| Inside fake timers (no zone patching) | `TestBed.tick()` then assert |
| Effects with no component fixture | `TestBed.tick()` (flushes pending effects and CD) |

`TestBed.flushEffects()` is the older effect-only helper; `TestBed.tick()` supersedes it and also
runs change detection. If an `effect()` in a service must run before you assert, `TestBed.tick()` is
the call.

Reading a signal directly never needs change detection:

```ts
expect(store.count()).toBe(2);                 // no fixture, no tick
expect(fixture.componentInstance.total()).toBe(4);
```

---

## 4. Async code and timers

### Native async (the default under Vitest)

```ts
it('loads users', async () => {
  const service = TestBed.inject(UserService);
  const users = await firstValueFrom(service.list());
  expect(users.length).toBe(2);
});
```

### Fake timers for `debounceTime`, `setTimeout`, intervals

```ts
import { vi } from 'vitest';

it('debounces the search', async () => {
  vi.useFakeTimers();
  const fixture = TestBed.createComponent(SearchBox);
  fixture.detectChanges();

  const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
  input.value = 'ada';
  input.dispatchEvent(new Event('input'));

  vi.advanceTimersByTime(299);
  expect(fixture.componentInstance.results()).toEqual([]);

  vi.advanceTimersByTime(1);
  TestBed.tick();                       // let change detection run
  expect(fixture.componentInstance.results().length).toBe(1);

  vi.useRealTimers();                   // in afterEach in real suites
});
```

Do **not** `await fixture.whenStable()` while fake timers are installed: the zoneless scheduler is
itself timer-based, so the promise never resolves and the test times out. Use `TestBed.tick()`.

### Legacy zone helpers (Karma, or Vitest with the patch)

```ts
it('waits for the timer', fakeAsync(() => {
  const fixture = TestBed.createComponent(Clock);
  fixture.detectChanges();
  tick(1000);
  fixture.detectChanges();
  expect(fixture.nativeElement.textContent).toContain('1s');
}));
```

`fakeAsync` also patches `HttpClient` timing, but it does not work with `resource`/`httpResource`
reliably. For new code, native async plus `whenStable()` is the path of least resistance.

---

## 5. HttpTestingController

Replace the real backend, keep the whole `HttpClient` pipeline — interceptors included — and assert
on the requests that were made.

```ts
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController, provideHttpClientTesting,
} from '@angular/common/http/testing';

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),            // must come first
      provideHttpClientTesting(),     // then replace the backend
    ],
  });
});

afterEach(() => {
  TestBed.inject(HttpTestingController).verify();   // no outstanding requests
});
```

### The full round trip

```ts
it('lists users', () => {
  const service = TestBed.inject(UserService);
  const http = TestBed.inject(HttpTestingController);
  let users: User[] | undefined;

  service.list().subscribe(u => (users = u));

  const req = http.expectOne('/api/users?page=1&size=20');
  expect(req.request.method).toBe('GET');
  req.flush([{ id: '1', name: 'Ada' }]);          // respond

  expect(users).toEqual([{ id: '1', name: 'Ada' }]);
  http.verify();
});
```

| API | Purpose |
|-----|---------|
| `expectOne(url)` | Exactly one matching request; fails if 0 or 2+ |
| `expectOne({method, url})` | Match on the request object |
| `expectNone(url)` | Assert nothing was sent (e.g. cache hit) |
| `match(predicate)` | All matching requests, for retries or parallel calls |
| `req.request` | The `HttpRequest`: url, method, body, headers, params, context |
| `req.flush(body, {status, statusText})` | Send a successful response |
| `req.error(new ProgressEvent('error'))` | Simulate a network error (status 0) |
| `http.verify()` | No unexpected, still-open requests |

### Error paths and interceptors

```ts
test('retries once on 401 then gives up', () => {
  const service = TestBed.inject(UserService);
  const http = TestBed.inject(HttpTestingController);

  service.get('1').subscribe({ error: () => {} });

  http.expectOne('/api/users/1').flush('nope', { status: 401, statusText: 'Unauthorized' });
  http.expectOne('/api/users/1').flush({ id: '1', name: 'Ada' });   // retry succeeded
});
```

Because `provideHttpClientTesting()` only swaps the backend, **your interceptors still run**. That
makes `HttpTestingController` the right tool for testing auth headers:

```ts
it('adds the bearer token', () => {
  const service = TestBed.inject(UserService);
  service.get('1').subscribe();

  const req = TestBed.inject(HttpTestingController).expectOne('/api/users/1');
  expect(req.request.headers.get('Authorization')).toBe('Bearer test-token');
  req.flush({ id: '1' });
});
```

### Testing components that use HTTP

```ts
test('renders users', async () => {
  const fixture = TestBed.createComponent(UserListComponent);
  fixture.detectChanges();                       // triggers the request

  const http = TestBed.inject(HttpTestingController);
  http.expectOne('/api/users').flush([{ id: '1', name: 'Ada' }]);

  await fixture.whenStable();                    // resource/`toSignal` settles
  fixture.detectChanges();
  expect(fixture.nativeElement.textContent).toContain('Ada');
});
```

`httpResource` sits on top of `HttpClient`, so `expectOne` + `flush` works the same way; you just
need `whenStable()` (or `TestBed.tick()`) before reading the rendered DOM, because the resource
resolves asynchronously.

---

## 6. Router and guards

Provide a real (memory) router rather than mocking `Router`:

```ts
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [provideRouter([
      { path: 'users/:id', component: UserDetailComponent },
      { path: 'admin', component: AdminComponent, canActivate: [adminGuard] },
    ])],
  });
});

test('shows the user from the route param', async () => {
  const harness = await RouterTestingHarness.create('/users/42');
  const http = TestBed.inject(HttpTestingController);
  http.expectOne('/api/users/42').flush({ id: '42', name: 'Ada' });
  await harness.fixture.whenStable();
  expect(harness.routeNativeElement?.textContent).toContain('Ada');
});
```

| Need | Approach |
|------|----------|
| Navigate to a URL and get the rendered component | `RouterTestingHarness.create('/url')` |
| Assert navigation was blocked | `TestBed.inject(Router).navigate(['/admin'])` resolves `false` |
| Guard logic in isolation | Call `guard(route, state)` directly — functional guards are plain functions |
| Query params in a component | `RouterTestingHarness` + `navigateByUrl('/users?page=2')` |

Functional guards need no TestBed at all:

```ts
test('adminGuard rejects guests', () => {
  const result = TestBed.runInInjectionContext(() =>
    adminGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
  );
  expect(result).toBe(false);
});
```

Avoid `RouterTestingModule` in new code; `provideRouter` plus the harness is the supported path.

---

## 7. Component harnesses

A harness is a class that wraps a component and exposes **what a user can do**, not how the DOM is
built. Angular Material and the CDK ship harnesses; you can write your own for app components.

Why they matter:

- Tests do not break when you change the template's class names or switch the implementation.
- The same test runs under a test bed or a real browser.
- They encode accessibility behaviour (a button harness clicks the real button, waits for animations).

### Using Material harnesses

```ts
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatInputHarness } from '@angular/material/input/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

beforeEach(() => {
  TestBed.configureTestingModule({
    imports: [LoginComponent],
    providers: [provideNoopAnimations()],
  });
});

test('submits the form', async () => {
  const fixture = TestBed.createComponent(LoginComponent);
  const loader = TestbedHarnessEnvironment.loader(fixture);

  const email = await loader.getHarness(MatInputHarness);
  await email.setValue('ada@example.com');

  const save = await loader.getHarness(MatButtonHarness.with({ text: /sign in/i }));
  await save.click();

  expect(fixture.componentInstance.submitted()).toBe(true);
});
```

Loader entry points:

| Call | Use |
|------|-----|
| `TestbedHarnessEnvironment.loader(fixture)` | Harnesses in the fixture's template |
| `TestbedHarnessEnvironment.documentRootLoader(fixture)` | Harnesses in overlays: dialogs, menus, snackbars |
| `loader.getHarness(H)` | Exactly one, throws if missing/ambiguous |
| `loader.getHarnessOrNull(H)` | Optional lookup |
| `loader.getAllHarnesses(H)` | Array, for lists and rows |
| `loader.getHarness(H.with({...}))` | Filter by text, selector, or custom predicate |

### Writing a harness for your own component

```ts
import { ComponentHarness } from '@angular/cdk/testing';

export class RatingHarness extends ComponentHarness {
  static hostSelector = 'app-rating';

  private stars = this.locatorForAll('button.star');
  private value = this.locatorFor('.value');

  async setRating(n: number): Promise<void> {
    const stars = await this.stars();
    await stars[n - 1].click();
  }

  async getValue(): Promise<string> {
    return (await this.value()).text();
  }
}
```

```ts
const rating = await loader.getHarness(RatingHarness);
await rating.setRating(4);
expect(await rating.getValue()).toBe('4');
```

Rules for harnesses: no assertions inside them, no sleeping, `hostSelector` must match exactly one
element, and navigation helpers should use `locatorFor` (throws when missing) or
`locatorForOptional` (returns `null`) rather than querying raw DOM.

**When not to use one:** a single `By.css` in one test does not justify a harness class; a component
used in five specs, or any Material overlay, does.

---

## 8. Testing stores

### Signal store / service store

The store is a plain injectable, so test it directly — no component, no HttpClient mock beyond DI:

```ts
let store: TodosStore;

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [
      TodosStore,
      { provide: TodosApi, useValue: { list: () => of([{ id: '1', title: 'Write', done: false }]) } },
    ],
  });
  store = TestBed.inject(TodosStore);
});

test('load populates the list', async () => {
  store.load();
  await TestBed.inject(ApplicationRef).whenStable();   // or flush the rxMethod with a scheduler
  expect(store.todos().length).toBe(1);
});

test('toggle flips one todo', () => {
  store.toggle('1');
  expect(store.todos()[0].done).toBe(true);
  expect(store.openCount()).toBe(0);
});
```

For `rxMethod` pipelines, the simplest deterministic approach is to pass a value and await stability,
or to swap in a scheduler-driven test. Assertions on state and derived signals stay synchronous.

### Classic NgRx

```ts
import { provideMockStore, MockStore } from '@ngrx/store/testing';

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [provideMockStore({ initialState: { todos: { todos: [], loading: false } } })],
  });
});

test('dispatches load on init', () => {
  const store = TestBed.inject(MockStore);
  const dispatch = vi.spyOn(store, 'dispatch');
  TestBed.createComponent(TodosComponent);
  expect(dispatch).toHaveBeenCalledWith(TodosActions.load());
});

test('renders the selector value', () => {
  const store = TestBed.inject(MockStore);
  store.overrideSelector(selectOpenCount, 3);
  store.refreshState();
  // ...render and assert '3'
});
```

Reducers are pure functions: call them with an action and assert the result, no TestBed needed. Test
effects with `provideMockActions` and a `Subject` of actions.

---

## 9. What to test at which level

| Layer | Tool | Test |
|-------|------|------|
| Pure function / reducer / selector | none | Input → output |
| Service / store | `new Store()` or `TestBed.inject` | State transitions, error paths |
| Component logic + template | `TestBed.createComponent` | Rendered text, emitted outputs, disabled states |
| Component + HTTP | `HttpTestingController` | Request shape, loading/error UI |
| Routing / guards | `RouterTestingHarness`, direct guard call | Navigates or blocks |
| Reusable UI / Material | Harnesses | User-level interaction |
| Whole flow | Playwright / Cypress | Only the paths that must not break |

Test behaviour, not implementation: assert what the user sees or what the public API returns. A test
that asserts `service['_cache'].size` will fail on every refactor and catch nothing.

---

## 10. Common failures and their cause

| Symptom | Cause | Fix |
|---------|-------|-----|
| `NG0303: Can't bind to 'ngIf'` / unknown element | Missing import in `configureTestingModule` | Add the standalone component/directive to `imports` |
| `NullInjectorError: No provider for HttpClient` | `provideHttpClient()` missing | Add it before `provideHttpClientTesting()` |
| `Expected one matching request, found 0` | Component/service never subscribed, or wrong URL/params | Check `detectChanges()`, and log `http.match(() => true)` |
| `Verify failed: 1 request outstanding` | A request was never flushed | Flush it, or expect it explicitly |
| Test hangs/times out with fake timers | `whenStable()` waiting on a timer-based scheduler | Use `TestBed.tick()`; don't await stability under fake timers |
| `ExpressionChangedAfterItHasBeenCheckedError` | State written in a check-phase hook | Move the write to `ngOnInit`/`afterNextRender` |
| DOM unchanged after `signal.set()` | Zoneless: no automatic CD in tests | `detectChanges()` / `await whenStable()` |
| Harness not found | Element is in an overlay, or animations still running | `documentRootLoader`, `provideNoopAnimations()` |
| `Cannot find name 'describe'` under Vitest | Types not picked up | Use the CLI's `tsconfig.spec.json` types, or import from `vitest` |

---

## 11. Likely interview questions

1. **What does TestBed actually do?** Creates a throwaway Angular module/injector per test, so
   components and services get real DI in isolation.
2. **Unit test vs integration test in Angular terms?** Service/store tested alone vs component tested
   with its template (and often a real router or HTTP testing backend).
3. **How do you test a component with `HttpClient`?** `provideHttpClient()` +
   `provideHttpClientTesting()`, subscribe or render, `expectOne(...).flush(...)`, `verify()` in
   `afterEach`.
4. **How do you test an interceptor?** Keep it in the real chain and assert on `req.request.headers`
   or on the number of requests for a retry.
5. **How do you test a guard?** Call the functional guard directly inside
   `TestBed.runInInjectionContext`, or navigate with `RouterTestingHarness` and assert the URL.
6. **Why component harnesses instead of CSS selectors?** They survive template refactors, express
   user intent, and work across environments — plus Material ships them for overlays.
7. **How do you test signals?** Read them directly for state; use `detectChanges()`/`whenStable()`
   for the template; `TestBed.tick()` to flush effects under zoneless.
8. **How do you handle timers and `debounceTime`?** Vitest fake timers plus `TestBed.tick()`, or
   marble tests for the operator chain.
9. **What should not be unit tested?** Framework internals, private fields, exact DOM structure, and
   full user journeys better covered by one end-to-end test.
10. **How do you keep tests fast?** jsdom instead of a browser, no real HTTP, shallow component
    scopes, and stores tested without TestBed where DI is not needed.

---

## 12. One-line revision card

```
TestBed      = throwaway module + injector; createComponent → detectChanges → assert
Signals      = read directly; render needs detectChanges / whenStable / TestBed.tick
HTTP         = provideHttpClient + provideHttpClientTesting → expectOne → flush → verify
Router       = provideRouter + RouterTestingHarness.create('/url')
Harnesses    = TestbedHarnessEnvironment.loader(fixture).getHarness(MatButtonHarness)
Vitest       = default since v21; fake timers need TestBed.tick, not whenStable
```
