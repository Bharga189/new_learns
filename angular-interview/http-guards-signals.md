# Interceptors, Guards, HttpClient & Signals

Four features that show up together in almost every real Angular app — and in almost every
interview. This guide covers each one, then shows them composed.

Baseline: modern Angular (v17+ APIs, `resource`/`httpResource` stable since **v22**).

---

## 1. HttpClient setup

`HttpClient` is no longer provided by importing `HttpClientModule`. Provide it once in `appConfig`:

```ts
// app.config.ts
import { ApplicationConfig } from '@angular/core';
import { provideHttpClient, withInterceptors, withFetch } from '@angular/common/http';
import { authInterceptor, errorInterceptor } from './core/interceptors';

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(
      withFetch(),                                      // Fetch backend instead of XHR
      withInterceptors([authInterceptor, errorInterceptor]),
    ),
  ],
};
```

Inject and use it. Every method is generic over the response type:

```ts
@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpClient);
  private base = '/api/users';

  list(page = 1) {
    return this.http.get<User[]>(this.base, {
      params: { page, size: 20 },
    });
  }

  get(id: string) {
    return this.http.get<User>(`${this.base}/${id}`);
  }

  create(body: CreateUser) {
    return this.http.post<User>(this.base, body);
  }

  update(id: string, body: Partial<User>) {
    return this.http.put<void>(`${this.base}/${id}`, body);
  }

  remove(id: string) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
```

Useful options:

| Option | Purpose |
|--------|---------|
| `params: {...}` / `new HttpParams()` | Query string, URL-encoded for you |
| `headers: new HttpHeaders()` | Per-request headers |
| `responseType: 'text' \| 'blob' \| 'arrayBuffer'` | Non-JSON payloads |
| `observe: 'response'` | Full `HttpResponse` including status/headers |
| `context: new HttpContext().set(TOKEN, true)` | Metadata consumed by interceptors |
| `reportProgress: true` + `observe: 'events'` | Upload/download progress |

`HttpClient` is cold: nothing happens until you subscribe (or `toSignal`/`httpResource` subscribes
for you). Errors arrive as `HttpErrorResponse` (`status`, `error`, `message`).

```ts
this.userService.list().pipe(
  retry({ count: 2, delay: 500 }),
  timeout(10_000),
  catchError((e: HttpErrorResponse) =>
    of([]).pipe(tap(() => console.error(e.status, e.message)))),
).subscribe(users => this.users.set(users));
```

---

## 2. Interceptors

An interceptor is a function that sits between your code and the network backend. It receives the
`HttpRequest` and a `next` handler, and returns the `Observable<HttpEvent>`.

```
component/service → [interceptor 1] → [interceptor 2] → backend
                            ← response ←
```

### 2.1 The functional form (current API)

```ts
import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).token();

  // never mutate the request — it is immutable
  const authorised = req.clone({
    setHeaders: { Authorization: `Bearer ${token}` },
  });

  return next(authorised);
};
```

Register with `withInterceptors([...])`. The **array order is the request order**; responses flow
back in reverse.

### 2.2 Things every interceptor must respect

| Rule | Why |
|------|-----|
| Clone, never mutate `req` | `HttpRequest` is immutable; mutation silently does nothing |
| Call `next` **at most once** | Two calls = duplicate requests |
| Do not `subscribe` inside | You would break the chain and leak; use RxJS operators |
| Keep it fast and side-effect free | It runs for every request |
| Handle `HttpErrorResponse`, not generic `Error` | Network vs HTTP-status failures differ |
| Guard against infinite loops | e.g. retry-on-401 must skip the refresh endpoint |

### 2.3 Common interceptors

**Base URL / API prefix**

```ts
export const baseUrlInterceptor: HttpInterceptorFn = (req, next) =>
  next(req.clone({ url: environment.apiUrl + req.url }));
```

**Global error handling**

```ts
export const errorInterceptor: HttpInterceptorFn = (req, next) =>
  next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401) inject(Router).navigate(['/login']);
      if (err.status >= 500) inject(ToastService).error('Server error');
      return throwError(() => err);
    }),
  );
```

**Timing/logging**

```ts
export const timingInterceptor: HttpInterceptorFn = (req, next) => {
  const started = performance.now();
  return next(req).pipe(
    finalize(() => console.debug(`${req.method} ${req.url} ${performance.now() - started}ms`)),
  );
};
```

**Skip a request via context**

```ts
export const SKIP_AUTH = new HttpContextToken<boolean>(() => false);

// call site
this.http.get('/public/config', { context: new HttpContext().set(SKIP_AUTH, true) });

// interceptor
if (req.context.get(SKIP_AUTH)) return next(req);
```

**Refresh token, then replay once**

```ts
export const refreshInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      const isAuthCall = req.url.includes('/auth/');
      if (err.status !== 401 || isAuthCall) return throwError(() => err);

      return from(auth.refresh()).pipe(          // shared refresh promise inside the service
        switchMap(() => next(req.clone({
          setHeaders: { Authorization: `Bearer ${auth.token()}` },
        }))),
      );
    }),
  );
};
```

Make `AuthService.refresh()` return a single shared promise (store it in a field), otherwise five
parallel 401s trigger five refreshes.

### 2.4 Ordering

```ts
withInterceptors([baseUrl, auth, retry, error, timing])
```

Request path → `baseUrl → auth → retry → error → timing → backend`
Response path ← `timing → error → retry → auth → baseUrl ← backend`

So: put URL rewriting first, auth before retry (so the retried request carries the new token), and
logging/error handling last so it observes the final outcome.

### 2.5 Legacy class-based interceptors (still asked in interviews)

```ts
@Injectable()
export class LegacyAuthInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    return next.handle(req.clone({ setHeaders: { 'X-App': 'demo' } }));
  }
}

// registration
provideHttpClient(withInterceptorsFromDi());
providers: [{ provide: HTTP_INTERCEPTORS, useClass: LegacyAuthInterceptor, multi: true }]
```

Functional interceptors are the default choice now; class-based ones still exist for code that
needs constructor injection of many services or is shared with older libraries.

---

## 3. Guards

Guards decide whether a navigation may proceed, and can redirect. They are plain functions that run
in the router's **injection context**, so `inject()` works inside them.

### 3.1 The five guard types

| Guard | Type | Question it answers |
|-------|------|---------------------|
| `CanActivateFn` | `(route, state) => ...` | May the user activate this route? |
| `CanActivateChildFn` | `(route, state) => ...` | May the user activate any child route? |
| `CanDeactivateFn<T>` | `(component, currentRoute, currentState, nextState) => ...` | May the user leave this component (unsaved work)? |
| `CanMatchFn` | `(route, segments) => ...` | Should this route definition even match (lazy load)? |
| `ResolveFn<T>` | `(route, state) => ...` | What data should be ready before activation? |

`CanLoadFn` is deprecated — use `CanMatchFn`, which also gates eager routes and works with
`loadChildren`.

### 3.2 Return values

Any guard may return:

- `boolean` — allow/deny synchronously
- `UrlTree` — deny **and redirect** (preferred over calling `router.navigate` and returning false)
- `Promise<boolean | UrlTree>` — async check
- `Observable<boolean | UrlTree>` — async check (router takes the first emission)

```ts
export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isLoggedIn()) return true;

  return router.createUrlTree(['/login'], {
    queryParams: { returnUrl: state.url },
  });
};
```

Returning a `UrlTree` cancels the current navigation cleanly and starts a new one — no race with
the in-flight navigation, unlike `router.navigate(...); return false;`.

### 3.3 Role / feature guard

```ts
export const roleGuard = (allowed: Role[]): CanActivateFn => (route) => {
  const auth = inject(AuthService);
  return allowed.includes(auth.role()) ? true : inject(Router).createUrlTree(['/forbidden']);
};
```

A guard **factory** is just a function returning a `CanActivateFn` — that is how you parameterise a
guard without classes.

### 3.4 `CanMatch` and lazy loading

```ts
export const adminMatch: CanMatchFn = () => inject(AuthService).role() === 'admin';
```

```ts
{ path: 'admin', canMatch: [adminMatch], loadChildren: () => import('./admin/routes') }
```

Because `CanMatch` runs **before the lazy chunk is downloaded**, a denied route costs zero
bandwidth — that is why it replaced `CanLoad`. `CanActivate` runs after the chunk is loaded.

### 3.5 `CanDeactivate` (unsaved changes)

```ts
export const unsavedChangesGuard: CanDeactivateFn<{ isDirty: () => boolean }> = (component) =>
  component.isDirty() ? confirm('Discard unsaved changes?') : true;
```

```ts
{ path: 'edit/:id', component: EditComponent, canDeactivate: [unsavedChangesGuard] }
```

### 3.6 `Resolve` (data before the component exists)

```ts
export const userResolver: ResolveFn<User> = (route) =>
  inject(UserService).get(route.paramMap.get('id')!);
```

```ts
{
  path: 'users/:id',
  resolve: { user: userResolver },
  loadComponent: () => import('./user/user.component').then(m => m.UserComponent),
}
```

Read it with `inject(ActivatedRoute).snapshot.data['user']`, or enable
`withComponentInputBinding()` and receive it as an `@Input`/`input()`.

### 3.7 Where guards sit in a navigation

```mermaid
flowchart TD
    A["Navigation starts"] --> B["CanDeactivate on the component being left"]
    B -- "false / UrlTree" --> Z["Navigation cancelled or redirected"]
    B -- true --> C["Match routes: CanMatch"]
    C -- "false" --> D["Try next candidate route, nothing loaded yet"]
    C -- true --> E["Load lazy chunk if needed"]
    E --> F["CanActivateChild and CanActivate, parent to child"]
    F -- "false / UrlTree" --> Z
    F -- true --> G["Resolvers run, data fetched"]
    G --> H["Component created: constructor → ngOnInit → ..."]
    H --> I["Navigation ends"]
```

Guards run **once per navigation**, not on every change-detection cycle. Reading a signal inside a
guard gives its current value — that is intentional, a guard is a one-shot decision.

### 3.8 Legacy class guards

```ts
@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean | UrlTree {
    return this.auth.isLoggedIn() || this.router.createUrlTree(['/login']);
  }
}
```

Same semantics, constructor injection instead of `inject()`. New code should use functions.

---

## 4. Signals

A signal is a reactive value with a getter and a setter. Reading it inside a `computed`, `effect` or
template registers a dependency; writing it schedules change detection.

```ts
import { signal, computed, effect } from '@angular/core';

const count = signal(0);                       // WritableSignal<number>
const double = computed(() => count() * 2);    // derived, read-only, memoised

count.set(5);
count.update(n => n + 2);                      // 7

effect(() => console.log('count is', count())); // runs once, then on every change
```

### 4.1 The signal API surface

| API | Purpose |
|-----|---------|
| `signal(initial)` | Writable state |
| `computed(fn)` | Derived value, lazily recomputed, memoised |
| `effect(fn)` | Side effect that re-runs when its reads change (runs after render) |
| `input()` / `input.required()` | Signal input — **no `ngOnChanges`** |
| `output()` | Typed event emitter (replaces `@Output() EventEmitter`) |
| `model()` | Two-way bindable input (`[(value)]`) |
| `linkedSignal(fn)` | Writable state derived from other signals that can still be reset/overwritten |
| `untracked(fn)` | Read signals without registering dependencies |
| `toSignal(obs$, opts)` | RxJS → signal (auto-unsubscribes on destroy) |
| `toObservable(sig)` | Signal → RxJS |
| `resource()` / `httpResource()` | Async data as signals (stable in v22) |

### 4.2 Inputs and outputs

```ts
@Component({ selector: 'app-user-card', template: `{{ user().name }}` })
export class UserCardComponent {
  user = input.required<User>();
  selected = output<User>();

  pick() { this.selected.emit(this.user()); }
}
```

Because inputs are signals, react with `computed`/`effect` instead of `ngOnChanges`:

```ts
fullName = computed(() => `${this.user().first} ${this.user().last}`);
```

### 4.3 `linkedSignal` — reset when the source changes

```ts
users = input.required<User[]>();
selectedId = linkedSignal(() => this.users()[0]?.id ?? null);  // reset when users changes
```

### 4.4 `toSignal` — the bridge from HttpClient

```ts
readonly users = toSignal(this.http.get<User[]>('/api/users'), { initialValue: [] });
```

`toSignal` must run in an injection context (field initializer, constructor, or inside `inject()`).
It subscribes immediately and unsubscribes when the component is destroyed — no leak, no
`ngOnDestroy`.

For requests that depend on signals, use `toObservable` + `switchMap`:

```ts
private page = signal(1);

readonly users = toSignal(
  toObservable(this.page).pipe(
    switchMap(p => this.http.get<User[]>('/api/users', { params: { page: p } })),
  ),
  { initialValue: [] },
);
```

### 4.5 `resource()` — async data with state built in

```ts
readonly userId = signal(1);

readonly user = resource({
  params: () => ({ id: this.userId() }),
  loader: ({ params, abortSignal }) =>
    fetch(`/api/users/${params.id}`, { signal: abortSignal }).then(r => r.json() as Promise<User>),
});
```

```html
@if (user.isLoading()) { <p>Loading…</p> }
@else if (user.error()) { <p>Failed: {{ user.error() }}</p> }
@else { <p>{{ user.value().name }}</p> }
```

Changing `userId` re-runs the loader and **aborts** the previous request. No `isLoading` flag, no
manual cancellation, no stale-response race.

### 4.6 `httpResource()` — declarative HTTP, interceptors included

```ts
readonly user = httpResource<User>(() => `/api/users/${this.userId()}`);

// with params
readonly page = signal(1);
readonly list = httpResource<User[]>(() => ({
  url: '/api/users',
  params: { page: this.page() },
}));
```

`httpResource` is built on `HttpClient`, so **every interceptor still applies**, and it also
exposes `.text()`, `.blob()`, `.arrayBuffer()` variants for non-JSON payloads. Because it is a
`WritableResource`, `user.value.set(...)` can optimistically update the cache after a mutation.

---

## 5. Putting all four together

Scenario: an admin area that needs a token on every call, a redirect when the session expires, a
lazy chunk that must not download for non-admins, and a UI that reacts without manual flags.

```ts
// auth.service.ts
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private readonly _session = signal<Session | null>(readSessionFromStorage());

  readonly session = this._session.asReadonly();
  readonly isLoggedIn = computed(() => this._session() !== null);
  readonly role = computed(() => this._session()?.role ?? 'guest');
  readonly token = computed(() => this._session()?.token ?? '');

  login(credentials: Credentials) {
    return this.http.post<Session>('/api/auth/login', credentials).pipe(
      tap(s => { this._session.set(s); saveSession(s); }),
    );
  }

  logout() { this._session.set(null); clearSession(); }

  private refreshing?: Promise<void>;
  refresh(): Promise<void> {
    // one shared refresh for concurrent 401s
    this.refreshing ??= firstValueFrom(this.http.post<Session>('/api/auth/refresh', {}))
      .then(s => { this._session.set(s); })
      .finally(() => { this.refreshing = undefined; });
    return this.refreshing;
  }
}
```

```ts
// app.routes.ts
export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./login/login.component').then(m => m.LoginComponent) },
  {
    path: 'admin',
    canMatch: [adminMatch],              // chunk downloaded only for admins
    canActivate: [authGuard],            // session still valid?
    loadChildren: () => import('./admin/admin.routes').then(m => m.ADMIN_ROUTES),
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    resolve: { profile: profileResolver },
    loadComponent: () => import('./profile/profile.component').then(m => m.ProfileComponent),
  },
  { path: '**', redirectTo: '' },
];
```

```ts
// profile.component.ts
@Component({
  selector: 'app-profile',
  template: `
    @if (profile.isLoading()) { <app-spinner /> }
    @else if (profile.error()) { <app-error [error]="profile.error()" /> }
    @else { <h1>{{ profile.value()!.name }}</h1> }
  `,
})
export class ProfileComponent {
  private route = inject(ActivatedRoute);
  readonly id = signal(this.route.snapshot.paramMap.get('id')!);
  readonly profile = httpResource<Profile>(() => `/api/profiles/${this.id()}`);
}
```

Request path for that screen:

```mermaid
sequenceDiagram
    participant U as User
    participant R as Router
    participant G as Guards
    participant A as AuthService signal
    participant H as HttpClient
    participant I as Interceptors
    participant API as Backend

    U->>R: navigate to /profile
    R->>G: CanMatch / CanActivate
    G->>A: read isLoggedIn()
    A-->>G: true
    G-->>R: allow
    R->>G: resolver (optional)
    R->>H: httpResource GET /profile
    H->>I: auth adds Bearer token
    I->>API: GET /api/profiles/7
    API-->>I: 401 expired
    I->>A: refresh()
    A-->>I: new token
    I->>API: retry with new token
    API-->>H: 200 JSON
    H-->>R: signals updated
    R-->>U: view re-renders automatically
```

---

## 6. Rules of thumb

**Interceptors**
- Functional first; register with `withInterceptors([...])`, order = request order.
- Never mutate the request; `req.clone({...})`.
- Call `next` once, never subscribe inside an interceptor.
- Use `HttpContextToken` to opt out per request (auth, caching, retries).
- Put error handling last, URL rewriting first.

**Guards**
- Return `UrlTree` for redirects, not `router.navigate() + false`.
- Use `CanMatch` for lazy routes, `CanActivate` for permission after load, `CanDeactivate` for
  unsaved work, `Resolve` for data the component cannot render without.
- Guards are one-shot: signals read there are snapshots, not subscriptions.
- Keep them small; put business rules in services and call them.

**Signals**
- `computed` for derivation, `effect` only for side effects (logging, storage, DOM APIs).
- Don't write signals inside `computed`; don't create state inside `effect` without a guard.
- Prefer `input()`/`model()` over `@Input()`; there is no `ngOnChanges` for signal inputs.
- `toSignal` for one-shot HTTP, `httpResource`/`resource` when the request depends on signals.
- With zoneless change detection (default in v22) signals are what schedule the update — an
  un-signalled mutation in a callback may not repaint.

---

## 7. Likely interview questions

1. **What is an HTTP interceptor and when does it run?** A function between `HttpClient` and the
   backend for every request/response; used for auth headers, error handling, retries, caching and
   logging.
2. **Functional vs class-based interceptors?** `HttpInterceptorFn` with `withInterceptors` is the
   modern default (tree-shakable, `inject()`); class-based `HTTP_INTERCEPTORS` with
   `withInterceptorsFromDi()` is the legacy form.
3. **Why clone the request?** `HttpRequest` is immutable; interceptors must return a modified copy.
4. **In what order do interceptors run?** Registration order on the way out, reverse on the way back.
5. **How do you skip an interceptor for one call?** `HttpContext` + a custom `HttpContextToken`.
6. **Difference between `CanActivate` and `CanMatch`?** `CanMatch` decides route matching and runs
   before lazy loading; `CanActivate` runs after the code is loaded, before activation.
7. **How do you redirect from a guard?** Return `router.createUrlTree([...])`; returning `false`
   after `router.navigate` races the current navigation.
8. **How do guards handle async?** Return a `Promise` or an `Observable` of `boolean | UrlTree`.
9. **Are guards reactive?** No — they run once per navigation. Signals read inside are snapshots.
10. **What is a signal?** A reactive value; `computed` derives lazily and memoises, `effect` runs
    side effects after render, and writes notify the scheduler.
11. **How do you turn an `HttpClient` call into a signal?** `toSignal(...)` for static calls;
    `httpResource()` or `resource()` when the URL depends on other signals.
12. **Do interceptors apply to `httpResource`?** Yes — it is a wrapper over `HttpClient`.
13. **How do you avoid duplicate refresh calls on parallel 401s?** Share a single refresh promise in
    the auth service and replay each original request after it resolves.
14. **What changes with zoneless change detection?** Updates must go through signals,
    `markForCheck`, or `async` pipe; hooks and interceptors/guards are unchanged.

---

## 8. Revision card

```
HttpClient   provideHttpClient(withFetch(), withInterceptors([...]))
             typed get/post/put/delete, cold until subscribed, HttpErrorResponse

Interceptor  (req, next) => next(req.clone({...}))   order = array order, reverse on response
             no mutation, next once, no subscribe, HttpContextToken to opt out

Guards       CanMatch (before lazy load) → CanActivateChild/CanActivate (parent→child)
             → Resolve → component created;  CanDeactivate when leaving
             return boolean | UrlTree | Promise | Observable
             redirect with router.createUrlTree([...])

Signals      signal / computed / effect / input / model / linkedSignal
             toSignal for one-shot HTTP, httpResource for reactive HTTP
             signal inputs have no ngOnChanges
```
