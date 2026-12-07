import { Component } from '@angular/core';
import { CodeTabsComponent } from '../../shared/code-tabs';
import { QuarterlyReportComponent } from './quarterly-report';

@Component({
  selector: 'app-defer-page',
  imports: [CodeTabsComponent, QuarterlyReportComponent],
  template: `
    <header class="page-head">
      <p class="eyebrow">Deferrable views · v17 preview → v18 stable</p>
      <h1>Ship less JavaScript up front</h1>
      <p class="lead">
        <code>&#64;defer</code> turns a portion of a template into a lazily loaded chunk. Instead of
        moving markup into a route or wiring a manual dynamic import, you declare when it should
        load — on interaction, viewport, idle, timer or a custom condition.
      </p>
    </header>

    <div class="stack">
      <section class="card">
        <div class="card-head">
          <div>
            <h2>Trigger on interaction</h2>
            <p class="sub">
              The report below is not downloaded until you click the placeholder. The loading state
              stays visible for at least 700 ms so the transition is observable.
            </p>
          </div>
          <span class="pill info">&#64;defer (on interaction)</span>
        </div>

        @defer (on interaction) {
          <app-quarterly-report />
        } @placeholder (minimum 400ms) {
          <button type="button" class="placeholder-card">
            <span class="placeholder-icon">▶</span>
            <span>
              <strong>Load the quarterly report</strong>
              <span class="small muted">Click anywhere in this placeholder to download the chunk</span>
            </span>
          </button>
        } @loading (minimum 700ms; after 100ms) {
          <div class="skeleton" aria-label="Loading report">
            <div class="skeleton-bars">
              <span></span><span></span><span></span><span></span><span></span><span></span>
            </div>
            <p class="small muted">Fetching the deferred chunk…</p>
          </div>
        } @error {
          <div class="callout warn">The deferred chunk failed to load. Refresh and try again.</div>
        }
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>Trigger on a timer</h2>
            <p class="sub">
              This block starts loading four seconds after the page renders — useful for below-the-fold
              content that should not block the initial view.
            </p>
          </div>
          <span class="pill info">&#64;defer (on timer(4s))</span>
        </div>

        @defer (on timer(4s)) {
          <div class="demo">
            <span class="pill ok">Timer fired</span>
            <p class="small muted" style="margin: 0.6rem 0 0">
              The chunk was requested four seconds after this block entered the page.
            </p>
          </div>
        } @placeholder {
          <div class="demo">
            <span class="pill">Waiting…</span>
            <p class="small muted" style="margin: 0.6rem 0 0">
              Auto-loads four seconds after first render.
            </p>
          </div>
        }
      </section>

      <section class="card">
        <h2>The code difference</h2>
        <p class="sub">
          In Angular 17 the common pattern was a lazy route or a manual <code>import()</code> tied to
          a click handler. Deferred blocks keep the template in place and generate the chunk boundary
          for you.
        </p>
        <app-code-tabs [v17]="v17Code" [v22]="v22Code" />
      </section>

      <div class="grid two">
        <section class="card">
          <h3>Available triggers</h3>
          <ul class="checks">
            <li><code>on idle</code> — when the browser is idle (default)</li>
            <li><code>on viewport</code> — when the placeholder scrolls into view</li>
            <li><code>on interaction</code> — click, focus or key press</li>
            <li><code>on hover</code> — pointer enters the placeholder</li>
            <li><code>on timer(5s)</code> — after a delay</li>
            <li><code>when condition</code> — your own signal or expression</li>
          </ul>
        </section>
        <section class="card">
          <h3>Extras that came later</h3>
          <ul class="checks">
            <li><code>&#64;placeholder</code>, <code>&#64;loading</code> and <code>&#64;error</code> blocks</li>
            <li><code>prefetch on idle</code> to download without rendering</li>
            <li>Separate chunks visible in the network tab</li>
            <li>Incremental hydration uses <code>&#64;defer (hydrate on viewport)</code> (v19+)</li>
          </ul>
          <div class="callout" style="margin-top: 0.8rem">
            <strong>Watch the network tab:</strong> refreshing and clicking the placeholder shows a
            new chunk request for the report component.
          </div>
        </section>
      </div>
    </div>
  `,
  styles: `
    .placeholder-card {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 0.8rem;
      text-align: left;
      background: var(--surface);
      border: 1px dashed var(--border);
      border-radius: 10px;
      color: var(--text);
      font: inherit;
      padding: 1rem;
      cursor: pointer;
    }

    .placeholder-card:hover {
      border-color: var(--accent);
      background: var(--surface-2);
    }

    .placeholder-icon {
      display: grid;
      place-items: center;
      width: 38px;
      height: 38px;
      flex: none;
      border-radius: 50%;
      background: rgba(255, 77, 109, 0.14);
      color: var(--accent);
    }

    .placeholder-card strong {
      display: block;
      font-size: 0.92rem;
    }

    .skeleton {
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--surface);
      padding: 1rem;
    }

    .skeleton-bars {
      display: flex;
      align-items: flex-end;
      gap: 0.6rem;
      height: 100px;
      margin-bottom: 0.6rem;
    }

    .skeleton-bars span {
      flex: 1;
      border-radius: 5px;
      background: linear-gradient(90deg, var(--surface-2), var(--surface-3), var(--surface-2));
      background-size: 200% 100%;
      animation: shimmer 1.2s infinite;
    }

    .skeleton-bars span:nth-child(1) { height: 40%; }
    .skeleton-bars span:nth-child(2) { height: 60%; }
    .skeleton-bars span:nth-child(3) { height: 52%; }
    .skeleton-bars span:nth-child(4) { height: 80%; }
    .skeleton-bars span:nth-child(5) { height: 70%; }
    .skeleton-bars span:nth-child(6) { height: 95%; }

    @keyframes shimmer {
      from { background-position: 200% 0; }
      to { background-position: -200% 0; }
    }
  `,
})
export class DeferPage {
  protected readonly v17Code = `// Angular 17: manual lazy boundary
const routes: Routes = [
  {
    path: 'reports',
    loadComponent: () =>
      import('./reports').then(m => m.ReportsComponent),
  },
];

// Or load on demand inside a click handler
async loadReport() {
  const { ReportsComponent } =
    await import('./reports');
  this.viewContainer.createComponent(ReportsComponent);
}`;

  protected readonly v22Code = `<!-- Angular 22: declarative deferred block -->
@defer (on interaction) {
  <app-quarterly-report />
} @placeholder (minimum 400ms) {
  <button>Load the report</button>
} @loading (minimum 700ms; after 100ms) {
  <app-report-skeleton />
} @error {
  <p>The report failed to load.</p>
}

<!-- Prefetch the chunk while idle, render on viewport -->
@defer (on viewport; prefetch on idle) {
  <app-comments />
} @placeholder {
  <app-comments-skeleton />
}`;
}
