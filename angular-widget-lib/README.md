# Angular Widget Library

A reusable, change-detection-isolated widget library built with Angular 22 (zoneless, signals),
Tailwind CSS, and Vitest. Demonstrates how multiple components can coexist without one's
change detection impacting another.

## Run

```bash
PATH="/d/repos/new_learns/.tooling/node:$PATH" npm install
PATH="/d/repos/new_learns/.tooling/node:$PATH" npm start
```

Open http://localhost:4200 → redirects to `/showcase`.

## Routes

- `/showcase` — all 12 widgets with prop controls.
- `/isolation` — two independent counters; incrementing A does not run B's effect.
- `/offline` — IndexedDB draft persistence.

## Scripts

- `npm start` — dev server.
- `npm run build` — production build.
- `npm test` — Vitest unit tests.

## Structure

```
src/app/
  core/        theme.store.ts, cart.store.ts, user.store.ts, indexed-db.service.ts
  widgets/     ui/, display/, domain/ (12 components, OnPush)
  demo/        counter-a/b for isolation
  pages/       showcase, isolation, offline
```

## Change-detection isolation rules

1. Feature-scoped stores; widgets read only their slice.
2. `computed()` for derived state; never stored copies.
3. Immutable updates via `update()`/`set()`.
4. `track` in `@for` loops.
5. OnPush default (zoneless); no `markForCheck()`.
6. `untracked()` for non-reactive reads.

## Deferred

See `angular-multiple-components-change-detection-spec.md` §11 for deferred items:
Module Federation wiring, Angular 17 variant, WCAG AAA audit, CI perf budgets, sync policy.