# Angular 17 → 22 Feature Showcase

An interactive Angular application that compares **Angular 17** (November 2023) with the latest
**Angular 22** (June 2026) across every major feature area. Each section has a runnable demo and a
code panel that switches between the v17 approach and the v22 approach.

Built with Angular **22.3**, zoneless change detection, standalone components, Signal Forms and
the stable resource APIs. **No zone.js. No NgModules.**

## Quick start

Angular 22 requires Node `^22.22.3 || ^24.15.0 || >=26`. The repository includes a portable
Node 24.23 runtime under `.tooling/node` (git-ignored) because the machine's default Node is older.

### Git Bash

```bash
cd angular-17-vs-22
PATH="/d/repos/new_learns/.tooling/node:$PATH" npm start -- --port 4300
```

Open <http://localhost:4300>.

### PowerShell

```powershell
cd D:\repos\new_learns\angular-17-vs-22
$env:PATH = "D:\repos\new_learns\.tooling\node;$env:PATH"
npm start -- --port 4300
```

If you already have Node 24.15+ on `PATH`, `npm start` is enough.

### Production build

```bash
PATH="/d/repos/new_learns/.tooling/node:$PATH" npm run build
```

Output goes to `dist/angular-17-vs-22/browser`. The build also proves that the deferred report is
emitted as a separate lazy chunk.

## Live site (GitHub Pages)

<https://bharga189.github.io/new_learns/>

**One-time setup:** open *Settings → Pages* and set **Source** to **GitHub Actions**. The workflow
token cannot create the Pages site itself, so until that switch is on, the `configure-pages` step
fails with `Resource not accessible by integration`.

`.github/workflows/deploy-angular-pages.yml` builds this app with `--base-href=/new_learns/` and
publishes `dist/angular-17-vs-22/browser` to GitHub Pages on every push that touches this folder.
Because Pages is a static host with no rewrite rules, the workflow also copies `index.html` to
`404.html` so deep links such as `/new_learns/signals` still boot the app, and adds `.nojekyll`.

To reproduce the deployed artifact locally:

```bash
cd angular-17-vs-22
MSYS_NO_PATHCONV=1 PATH="/d/repos/new_learns/.tooling/node:$PATH" \
  npm run build -- --base-href=/new_learns/
cd dist/angular-17-vs-22/browser
cp index.html 404.html && touch .nojekyll
```

`MSYS_NO_PATHCONV=1` is required in Git Bash: without it the shell rewrites the leading `/` in
`--base-href=/new_learns/` into a Windows path. Serve the folder under a `/new_learns/` prefix to
match production; opening `index.html` via `file://` will not work.

## What is covered

| Route | Topic | Versions | Live demo |
| --- | --- | --- | --- |
| `/` | Overview and release timeline | 17 → 22 | Timeline |
| `/control-flow` | `@if` / `@for` / `@switch` / `@let` | preview v17, stable v18 | Filterable list rendered with both syntaxes |
| `/signals` | `signal`, `computed`, `effect`, `linkedSignal` | v17, stable v20 | Reactive cart + effect log + dependent city |
| `/standalone` | Standalone bootstrapping, `inject()`, functional guards | default v19 | Sign-in flow and guarded `/protected` route |
| `/defer` | Deferred views and triggers | preview v17, stable v18 | Interaction and timer triggers with loading states |
| `/resources` | `resource()`, `httpResource()` | stable v22 | Real JSON fetch + simulated loader with error state |
| `/forms` | Signal Forms | preview v21, stable v22 | Validated application form with live field state |
| `/zoneless` | Change detection without zone.js, OnPush default | default v21 / v22 | Stopwatch driven by signal writes |
| `/ssr` | SSR, prerendering, incremental hydration | v17 → v22 | Code/config comparison (this app is client-only) |
| `/migration` | API cheat sheet, upgrade path, tooling | 17 → 22 | Tables and snippets |

## Structure

```
src/app/
  app.ts / app.html / app.css     Shell, sidebar navigation, footer
  app.config.ts                   Zoneless defaults + HttpClient + router
  app.routes.ts                   Lazy-loaded pages, guarded route
  shared/code-tabs.ts             v17/v22 code switcher with copy button
  pages/
    home/                         Overview timeline
    control-flow/                 Template syntax comparison
    signals/                      Signal graph demos
    di/                           DI, standalone APIs, functional guard (+ protected page)
    defer/                        Deferred views and the lazy report component
    resources/                    Resource demos
    forms/                        Signal Forms demo
    zoneless/                     Zoneless stopwatch
    ssr/                          Hybrid rendering reference
    migration/                    Upgrade cheat sheet
public/data/plans.json            Data fetched by httpResource
```

## Notes

- The Angular 17 code samples are illustrative: they show how the same task was typically solved in
  2023. All live implementations use v22 syntax.
- This project was generated with `--ssr=false`, so SSR is documented rather than executed here.
- v22 makes `OnPush` the default strategy; the components in this project do not set
  `changeDetection` explicitly.
- The portable Node runtime exists only for this project. Remove `.tooling/` if you install a
  supported Node version system-wide.

## References

- [Angular v22 release](https://blog.angular.dev/announcing-angular-v22-c52bb83a4664)
- [Angular roadmap](https://angular.dev/roadmap)
- [Signal Forms guide](https://angular.dev/guide/forms/signals/overview)
- [Resources guide](https://angular.dev/guide/signals/resource)
- [Zoneless guide](https://angular.dev/guide/zoneless)
