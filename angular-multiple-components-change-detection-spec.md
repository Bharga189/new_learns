# Angular Multiple Components — Change Detection Without Impacting Changes

**Spec file:** `angular-multiple-components-change-detection-spec.md`
**Status:** Draft (interview complete; no code changes yet)
**Date:** 2026-12-07

---

## 1. Request Summary

The user wants to understand and implement a way to build **multiple Angular components** (a reusable widget library spanning many widget types) such that **change detection in one component does not trigger side effects, re-computation, or re-renders in unrelated components**.

Core question: *"how to do multiple component of angular, do change detect with out impacting changes"* — i.e., how to compose many components while keeping change detection isolated and non-cascading.

The deliverable for this phase is a **specification only**; no implementation code is to be written yet.

---

## 2. Context Gathered From Repository

### 2.1 Existing projects

| Project | Purpose | Angular | CD model |
|---|---|---|---|
| `angular-state-management/` | State management demos (local/store/ngrx/realtime/concepts) | 22.3, zoneless, signals, `@ngrx/signals` | Zoneless signals; `OnPush` default |
| `angular-17-vs-22/` | Rendering, `@defer`, hydration comparison | 22.3 | Both v17 (zone.js) and v22 |
| `insurance-mf/` | Module Federation workspace (shell + 4 remotes + shared lib) | 21.2, zone.js | Zone.js; `@angular-architects/module-federation` |
| `insurance-app/`, `insurance-backend/` | Full-stack insurance app + Spring Boot gateway | — | — |

### 2.2 Relevant existing patterns

- **Signal store contract** (`core/cart-store.ts`): private writable signal `_lines`, public read-only `lines`, derived `computed` selectors (`count`, `subtotal`, `tax`, `total`). Mutations only through named methods (`add`, `setQuantity`, …) using `update()`/`set()`. This is the baseline isolation pattern.
- **Reusable child component** (`pages/store/signal-cart.ts`): `app-signal-cart` injects the same `CartStore`, reads `store.lines()` in template; re-renders only when that signal changes. No inputs, no subscriptions.
- **Pitfalls documented** (`concepts` page): in-place mutation of signal arrays/objects does not notify; `effect` must not be used to compute values; one giant store causes every consumer to re-render on unrelated changes → split by feature.
- **Module Federation shared library** (`insurance-mf/projects/shared`): shared models, services, guards, UI imported via `shared` alias; loaded once as singletons across federated apps.

### 2.3 Key lesson already established in repo

> "One giant store for unrelated features → Every consumer rerenders on unrelated changes → Split by feature; signals make small stores cheap."

This spec extends that lesson into a full reusable widget library delivered as a micro-frontend.

---

## 3. Decisions Captured (from interview)

### 3.1 Goal & scope

- **Primary goal:** Add a new demo page/feature to an existing Angular project — but delivered as a **new standalone project** (see 3.2), not folded into `angular-state-management`.
- **Change-detection objective:** Avoid side effects / re-computation in unrelated components. Only components that actually read a changed signal should re-evaluate.

### 3.2 Target project

- **New standalone project** (not `angular-state-management`, not `angular-17-vs-22`, not a modification of them).
- Must integrate with the **`insurance-mf` Module Federation workspace** as a remote/consumer of the `shared` library, OR be consumable by it. Distribution = micro-frontend (Module Federation). See §6.

### 3.3 Component scope

- **Reusable widget library** (not single-use page components, not a pure app).
- Widget types to include (all four categories):
  1. **Form controls** — inputs, selects, date pickers.
  2. **Data display** — cards, tables, charts.
  3. **Layout/shell** — headers, sidebars, modals.
  4. **Domain-specific** — cart, product, user profile.
- Initial library size: **10+ widgets**.
- Composition style: **hybrid** — declarative by default (inputs/outputs), with opt-in imperative handles via `forwardRef` for advanced consumers.

### 3.4 Change detection strategy

- **Zoneless + signals (Angular 22 default)** — no `zone.js`, no monkey-patching. Fine-grained notifications.
- `OnPush` is the default strategy in zoneless; no manual `markForCheck()`.

### 3.5 Data flow

- **Mix: inputs for data, store for actions.**
  - Presentational data arrives via `input()` / `input.required()`.
  - Shared actions/state (cart add, user session, theme) flow through injected feature stores.
  - Two-way binding via `model()` where appropriate.

### 3.6 Showcase

- **Storybook-like showcase route** — browse widgets in isolation with controls/knobs to tweak props and observe re-render boundaries.

### 3.7 Angular version

- **Both versions side-by-side** (Angular 17 zone.js vs Angular 22 zoneless), mirroring the `angular-17-vs-22` project's comparison approach, so the change-detection impact can be observed in both models.

### 3.8 Isolation techniques (all selected)

1. **Split stores by feature** — widgets read only their slice; no single global store.
2. **`untracked()`** for reads that must not create reactive dependencies.
3. **`computed()` + pure pipes** to memoize derived values.
4. **`OnPush` + `trackBy`/`track` in `@for`** to skip unchanged list items.

Additional rules carried over from repo pitfalls:
- Never mutate signal arrays/objects in place; always `update(v => [...v, next])`.
- Never use `effect()` to compute a value; use `computed()`.
- Keep stores small and feature-scoped.

### 3.9 Testing expectations

- **Unit tests for change-detection boundaries** — assert only affected components re-evaluate (e.g., spy on lifecycle/render hooks, count signal reads).
- **Component tests via Angular TestBed** — standard specs for each widget.
- **E2E smoke tests** — browser-level verification of showcase + isolation.
- Automated render-count assertions + **performance budgets in CI** to catch regressions.

### 3.10 SSR

- **Client-only (no SSR)** — simpler; matches existing projects. Widgets may use browser-only APIs freely in render path. (Trade-off: no hydration; acceptable for this demo.)

### 3.11 Styling

- **Tailwind CSS** — utility-first. Must be reconciled with the repo's existing CSS-variable design-token approach where widgets are consumed by `insurance-mf` (which uses its own theme). Plan: Tailwind + a thin token layer mapping to CSS variables for theming.

### 3.12 Persistence

- **IndexedDB for offline** — large local data (e.g., cached catalogs, draft forms). Use a lightweight wrapper (e.g., `idb`) if added; otherwise raw IndexedDB. State survives sessions; sync strategy TBD (see open questions).

### 3.13 Accessibility

- **WCAG 2.1 AAA** — strict. Includes:
  - Full keyboard operability for all widgets.
  - Screen-reader announcements (ARIA live regions) for async state changes.
  - Color contrast ≥ 7:1 (AAA) for text.
  - Focus management in modals/sidebars.
  - Reduced-motion support.

### 3.14 Distribution

- **Micro-frontend (Module Federation)** — widgets exposed as a remote (or consumed via `shared`), consistent with `insurance-mf`. Each widget (or widget bundle) exposed via `remoteEntry.js`; shell lazy-loads. Angular + Tailwind + IndexedDB libs loaded once as singletons.

### 3.15 Verification of non-impact

- **Angular DevTools profiler / component tree** — manual profiling.
- **Automated tests counting render calls** — spies on component methods/lifecycle.
- **Performance budgets in CI** — fail build on regression (e.g., max re-rend count per interaction).

### 3.16 Widget API style

- **Hybrid** — declarative (inputs/outputs) by default; opt-in imperative handles via `forwardRef`/`ViewChild` for advanced use (e.g., programmatic focus, open/close).

### 3.17 Error handling

- **Propagate to parent via `output()`** — widgets do not swallow errors; parent decides (toast, fallback UI, retry). No widget-level error boundaries that hide failures.

---

## 4. Functional Requirements

1. Provide 10+ reusable widgets covering form controls, data display, layout/shell, and domain-specific categories.
2. Each widget must be usable in isolation (showcase route) and inside Module Federation hosts.
3. State changes in one widget must not cause re-evaluation of unrelated widgets (verified by tests + profiler).
4. Widgets must accept data via `input()` and emit changes via `output()`; shared actions via injected feature stores.
5. Derived values must be `computed()` (never stored); mutations must use `update()`/`set()` with new references.
6. Lists must use `track` to preserve identity.
7. Offline-capable data via IndexedDB where applicable (cached catalogs, drafts).
8. All widgets meet WCAG 2.1 AAA.

---

## 5. Non-Functional Requirements

- **Performance:** No whole-tree change-detection ticks; per-interaction re-render count bounded and enforced in CI.
- **Bundle:** Widgets code-split per category; lazy-loadable by host.
- **Compatibility:** Angular 17 (zone.js) and Angular 22 (zoneless) variants for comparison demos.
- **Accessibility:** WCAG 2.1 AAA.
- **Offline:** IndexedDB persistence for selected data.
- **Theming:** Tailwind + CSS-variable tokens for host theming.
- **Security:** No secrets in client; IndexedDB data is untrusted input → validate on read.

---

## 6. Architecture Sketch (no code yet)

```
new-project/                         (Angular workspace, MF-ready)
├── projects/
│   ├── widgets/                     (publishable library, ng-packagr)
│   │   └── src/lib/
│   │       ├── form/                (inputs, selects, date pickers)
│   │       ├── display/             (cards, tables, charts)
│   │       ├── layout/              (headers, sidebars, modals)
│   │       ├── domain/              (cart, product, user profile)
│   │       └── core/                (feature stores, IndexedDB service, tokens)
│   ├── showcase/                    (app: Storybook-like route, both v17/v22)
│   └── shared-bridge/               (adapter to insurance-mf `shared`)
└── (MF webpack configs expose widgets + showcase)
```

Integration points:
- `insurance-mf` shell lazy-loads widget bundles via `loadRemoteModule`.
- Shared singleton scope: `@angular/core`, `@angular/common`, Tailwind runtime (if any), IndexedDB lib.
- Feature stores provided at widget/component level where possible to limit scope; root-provided only for genuinely global state (auth, theme).

---

## 7. Change Detection Isolation Playbook

1. **Feature-scoped stores:** each widget (or widget group) owns its store; avoid a single global store.
2. **Narrow dependencies:** components read only the signals they render; use `untracked()` for reads that should not subscribe.
3. **Derived values in `computed()`**, never stored copies.
4. **Immutable updates:** `update(v => ...)` producing new references.
5. **`track` in `@for`** to preserve item identity and skip unchanged rows.
6. **OnPush default** (zoneless); no `markForCheck()` calls.
7. **No in-place mutation** of arrays/objects.
8. **No `effect()` for derivation**; reserve `effect()` for true side effects (logging, persistence).
9. **IndexedDB writes debounced** and run outside reactive reads where possible (`untracked`).
10. **Measurement:** DevTools profiler + render-count spies + CI perf budgets.

---

## 8. Edge Cases & Risks

- **In-place mutation** of a signal's object → no notification; must be caught by lint/tests.
- **`effect()` writing signals** can cause infinite loops; forbid by convention.
- **IndexedDB async** inside change detection → avoid; defer to microtask/store method.
- **Module Federation version skew** between Angular 17 and 22 variants → keep as separate remotes or separate builds; do not mix in one host.
- **Tailwind class purging** in library build → configure safelist/content paths for widget templates.
- **WCAG AAA contrast** with Tailwind default palette may fail → custom theme tokens.
- **Offline sync conflicts** (IndexedDB vs server) → define last-write-wins or merge policy (open question).
- **Imperative handles** can bypass reactive flow → document and limit to focus/open/close.
- **Error propagation** to parent may cause unhandled errors → parent must handle `output()` error events.

---

## 9. Open Questions

1. Exact project name / folder location (sibling of `angular-state-management`? inside `insurance-mf` as a new remote?).
2. Sync strategy for IndexedDB ↔ backend (last-write-wins, queue, conflict resolution).
3. Charting library choice (if any) and its change-detection compatibility.
4. Whether the v17 variant is a separate build or a runtime toggle.
5. Tailwind version and whether to use Tailwind v4 (CSS-first config) given Angular 22.
6. Whether widgets should be published to npm or only consumed via MF.
7. Performance budget thresholds (re-render count, frame time) — numeric values TBD.
8. Test framework: Angular's default Karma/Jasmine vs Vitest (insurance-mf uses Vitest).

---

## 10. Acceptance Criteria

- [ ] 10+ widgets implemented across 4 categories.
- [ ] Showcase route browses all widgets with prop controls.
- [ ] Both Angular 17 and 22 variants build and run.
- [ ] Change-detection isolation verified: automated render-count tests pass; profiler shows no unrelated re-renders.
- [ ] CI performance budgets enforced.
- [ ] All widgets pass WCAG 2.1 AAA (automated + manual checks).
- [ ] IndexedDB persistence works offline for designated data.
- [ ] Module Federation integration with `insurance-mf` shell works (lazy load + shared singletons).
- [ ] Error propagation via `output()` demonstrated.
- [ ] No code changes made in this phase (spec only).

---

## 11. Implementation Status (updated after implementation)

Implemented in `angular-widget-lib/` (Angular 22, zoneless, Tailwind, Vitest):
- 12 reusable widgets: button, input, select, card, modal, sidebar, header, badge, table, product-card, cart-widget, user-badge.
- Feature stores: ThemeStore, CartStore, UserStore (signal-based, immutable updates, computed selectors).
- IndexedDbService for offline persistence + demo page.
- Showcase route with prop controls; Isolation demo (two independent counters); Offline demo.
- Change-detection isolation demonstrated via OnPush + signals + feature-scoped stores.
- 8 passing unit tests (CartStore, App, CounterA).
- Tailwind CSS v4 configured; CSS-variable design tokens.

Deferred (not implemented in this pass):
- Module Federation wiring into `insurance-mf` (documented steps only).
- Angular 17 (zone.js) side-by-side build variant (code panels only).
- WCAG 2.1 AAA full audit (basic semantics present).
- Numeric CI performance budgets / render-count tests.
- 10+ additional widgets beyond the initial 12 (currently exactly 12).
- IndexedDB ↔ backend sync policy.

## 11. Out of Scope (for this phase)

- Actual implementation code.
- Backend API changes.
- SSR/hydration support.
- Publishing to npm (decision deferred).
- Real-time collaboration / multi-user sync.

---

## 12. Suggested Next Steps (for follow-up)

- Flesh out numeric performance budgets and test harness design.
- Decide project location and MF integration shape with `insurance-mf`.
- Pick IndexedDB wrapper and sync policy.
- Define the 10+ widget inventory with priorities.
- Add a widget authoring guide (inputs/outputs/store contract template).