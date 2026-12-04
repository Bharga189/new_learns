# Taskboard — an Angular end-to-end flow example

A small but complete Angular app that follows one feature from the first line of `main.ts` to a
Playwright test in a browser: **sign in, pass a route guard, load data over HTTP with a token, change
it, reload, sign out.**

It is the runnable companion to the notes in `angular-interview/`. Every step below maps to a real
file in this project.

---

## Run it

```bash
cd angular-interview/e2e-flow
npm install

# terminal 1 — tiny API on http://localhost:3000
npm run api

# terminal 2 — Angular dev server on http://localhost:4200
npm start
```

Open <http://localhost:4200>. Demo credentials:

```
demo@example.com / password
```

`ng serve` proxies `/api` to the Node process (`src/proxy.conf.json`), so the browser only ever talks
to one origin.

---

## The flow, step by step

| # | Step | File | What happens |
|---|------|------|--------------|
| 1 | Boot | `src/main.ts` | `bootstrapApplication(App, appConfig)` starts the root component. |
| 2 | Configure | `src/app/app.config.ts` | `provideHttpClient(withInterceptors([authInterceptor]))` and `provideRouter(routes)`. |
| 3 | Match | `src/app/app.routes.ts` | `''` redirects to `/tasks`; `/tasks` is guarded and lazy-loaded; `/login` is public; `**` falls back to `/tasks`. |
| 4 | Guard | `src/app/core/auth/auth.guard.ts` | Anonymous? Returns a `UrlTree` for `/login?returnUrl=/tasks`, cancelling the navigation. |
| 5 | Sign in | `src/app/features/login/login.ts` | Reactive form → `AuthStore.login()` → `POST /api/login`; a 401 shows the API message inline and stays on the page. |
| 6 | Store | `src/app/core/auth/auth.store.ts` | One private `signal<Session>`; `user`, `token` and `isAuthenticated` are `computed`. Session is mirrored to `localStorage`, so a reload stays signed in. |
| 7 | Attach | `src/app/core/auth/auth.interceptor.ts` | Clones API requests with `Authorization: Bearer <token>`; on a 401 for a token-bearing request it clears the session and redirects to `/login`. |
| 8 | Render | `src/app/features/tasks/tasks.ts` | `httpResource(() => '/api/tasks')` owns loading/error/value/reload for the list. |
| 9 | Update | `src/app/features/tasks/tasks.ts` | Toggling optimistically flips the row in the resource, then reconciles or rolls back after `PATCH /api/tasks/:id`. |
| 10 | Detail | `src/app/features/task-detail/task-detail.ts` | `/tasks/:id` is lazy-loaded, preloaded by `taskResolver`, and guarded by `unsavedChangesGuard` before leaving dirty notes. |
| 11 | Leave | `src/app/app.ts` | `AuthStore.logout()` clears signal + storage; the guard now blocks `/tasks` again. |

### Sequence

```text
Browser                    Angular                        Node API (server/api.mjs)
  │                           │                                  │
  ├─ GET /tasks ─────────────►│ route matches /tasks             │
  │                           ├─ authGuard: not signed in        │
  │◄─ redirect /login?returnUrl=/tasks ──                     │
  │                           │                                  │
  ├─ submit login form ──────►│ AuthStore.login()                │
  │                           ├─ POST /api/login ───────────────►│ check user, issue token
  │                           │◄──────────── { token, user } ────┤ (or 401 + message)
  │                           ├─ session.set() + localStorage    │
  │◄─ navigate /tasks ────────┤                                  │
  │                           │                                  │
  ├─ GET /tasks ─────────────►│ interceptor adds Bearer token    │
  │                           ├─ GET /api/tasks ────────────────►│ validate token, return list
  │                           │◄──────────────── Task[] ─────────┤
  │◄─ list renders ───────────┤ tasks.set() (zoneless CD)        │
  │                           │                                  │
  ├─ click a task ───────────►│ TasksService.setDone()           │
  │                           ├─ PATCH /api/tasks/1 ────────────►│ update in memory
  │                           │◄──────────────── Task ───────────┤
  │◄─ row updates ────────────┤ tasks.update()                   │
  │                           │                                  │
  ├─ reload ─────────────────►│ session read from localStorage   │
  │                           ├─ GET /api/tasks (token still valid)
  │                           │                                  │
  ├─ sign out ───────────────►│ logout() + navigate /login       │
  │                           │                                  │
  ├─ GET /tasks ─────────────►│ guard redirects to /login        │
```

The stale-token variant: if `localStorage` holds a token the API no longer knows (for example after
restarting `npm run api`), step 8 gets a 401, the interceptor clears the session, and the user lands
on `/login` instead of seeing a broken page.

---

## Layout

```text
e2e-flow/
├── server/api.mjs                 # in-memory API: /api/login, /api/tasks, /api/health
├── src/proxy.conf.json            # dev-server proxy: /api → localhost:3000
├── src/main.ts                    # bootstrapApplication
├── src/app/app.config.ts          # providers: HttpClient + interceptor, router
├── src/app/app.routes.ts          # routes, lazy loading, authGuard
├── src/app/app.ts                 # shell: header, sign out, <router-outlet>
├── src/app/core/auth/             # auth.models.ts, auth.store.ts, auth.guard.ts, auth.interceptor.ts
├── src/app/core/tasks/            # tasks.service.ts, task.resolver.ts, unsaved-changes.guard.ts
├── src/app/features/login/        # reactive form + error signal + returnUrl handling
├── src/app/features/tasks/        # httpResource list + optimistic toggle
├── src/app/features/task-detail/  # resolved task, editable notes, CanDeactivate guard
├── src/app/**/*.spec.ts           # Vitest: auth store, interceptor, tasks, task detail
├── e2e/flow.spec.ts               # Playwright: full journey + detail/guard flow in Chrome
└── playwright.config.ts           # starts both servers automatically
```

---

## The API

`server/api.mjs` is dependency-free Node (`node:http`), with every response delayed 120 ms so the
loading state is observable.

| Method | Path | Auth | Response |
|--------|------|------|----------|
| `GET` | `/api/health` | — | `{ "ok": true }` (used by Playwright's readiness check) |
| `POST` | `/api/login` | — | `{ token, user }`, or `401 { message }` |
| `GET` | `/api/tasks` | Bearer | `Task[]`, or `401 { message }` |
| `GET` | `/api/tasks/:id` | Bearer | `Task`, or `404` if missing |
| `PATCH` | `/api/tasks/:id` | Bearer | Updated `Task` (`done` and/or `notes`), `404` if missing |

Tasks live in an array and sessions in a `Map`, both in memory: restarting the API resets the list and
revokes all tokens. That is intentional — it makes the 401 path easy to reproduce.

---

## Tests

```bash
npm test            # Vitest + TestBed, 6 tests
npx playwright test # 2 journeys in real Chrome
```

**Unit** (`src/app/core/auth/auth.spec.ts`, `src/app/features/tasks/tasks.spec.ts`)

- login persists the session and exposes it through the store's signals;
- a stored session is restored, and `logout()` clears signal + `localStorage`;
- the interceptor adds `Authorization: Bearer …`;
- a 401 on a token-bearing request clears the session and navigates to `/login`;
- the tasks component renders API data and shows a retryable error on failure.

**E2E** (`e2e/flow.spec.ts`)

- anonymous `/tasks` → `/login?returnUrl=%2Ftasks`;
- wrong password → inline API error, still on `/login`;
- correct password → dashboard with 5 tasks and the user's email;
- toggle a task → only that row changes; reload → still signed in and still done;
- sign out → storage cleared, guard blocks `/tasks` again;
- a rejected stored token → session cleared and redirected to `/login`.

Playwright uses the Chrome installed on the machine (`channel: 'chrome'`), so no browser download is
needed, and starts the API and dev server itself via `webServer`.

---

## Notes and limits

- Angular **21.2**, zoneless change detection (no `zone.js` in `package.json`), Vitest via
  `@angular/build:unit-test`. Nothing here needs a v22-only API, so the app runs on Node 24.13.
- Auth is deliberately simple: a random token in a `Map`, no JWT, hashing, refresh-token rotation or
  expiry. Do not copy the auth server.
- `returnUrl` is accepted only when it starts with `/`, so `?returnUrl=https://evil.example` cannot
  turn the login page into an open redirect.
- State is not cached across route changes — the list reloads on every visit. Caching options are
  compared in [`../state-management.md`](../state-management.md).
- `.github/workflows/e2e-flow.yml` runs build, unit tests, and Playwright on pushes/PRs touching the project.
- The app was verified locally with `npm run build`, `npm test`, and `npx playwright test`.

---

## Where to read more

- [`../app-bootstrap-flow.md`](../app-bootstrap-flow.md) — bootstrapping, providers, first change
  detection, router startup.
- [`../http-guards-signals.md`](../http-guards-signals.md) — `HttpClient`, interceptors, guard types,
  signals and `resource`.
- [`../state-management.md`](../state-management.md) — when this service store is enough and when to
  reach for NgRx.
- [`../rxjs-signals.md`](../rxjs-signals.md) — `switchMap` vs `mergeMap`, `toSignal`,
  `takeUntilDestroyed`.
- [`../testing.md`](../testing.md) — the testing APIs used in `*.spec.ts`.
