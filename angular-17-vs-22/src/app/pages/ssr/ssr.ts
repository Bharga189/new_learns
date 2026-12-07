import { Component } from '@angular/core';
import { CodeTabsComponent } from '../../shared/code-tabs';

@Component({
  selector: 'app-ssr-page',
  imports: [CodeTabsComponent],
  template: `
    <header class="page-head">
      <p class="eyebrow">Hybrid rendering · hydration stable v17 → incremental default v22</p>
      <h1>Render on the server, hydrate only what matters</h1>
      <p class="lead">
        Angular 17 graduated hydration from developer preview and made SSR a first-class option in
        <code>ng new</code>. Since then, incremental hydration became stable (v20) and then enabled by
        default (v22): deferred blocks can hydrate on interaction instead of downloading and
        executing all their code at startup.
      </p>
    </header>

    <div class="stack">
      <div class="grid three">
        <section class="card tight">
          <h3>SSR</h3>
          <p class="small muted" style="margin: 0">
            Renders the requested route on the server and sends HTML immediately. Best for
            personalized, request-time content.
          </p>
        </section>
        <section class="card tight">
          <h3>Prerender (SSG)</h3>
          <p class="small muted" style="margin: 0">
            Generates HTML at build time. Best for marketing pages, docs and other content that does
            not change per request.
          </p>
        </section>
        <section class="card tight">
          <h3>Client-side</h3>
          <p class="small muted" style="margin: 0">
            The default single-page mode. Best for dashboards behind a login where SEO and first paint
            are less critical.
          </p>
        </section>
      </div>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>Hydration timeline</h2>
            <p class="sub">What changed between v17 and v22.</p>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Version</th><th>Hydration status</th><th>What it means</th></tr>
            </thead>
            <tbody>
              <tr>
                <td>v17</td>
                <td><code>provideClientHydration()</code> stable</td>
                <td>Server HTML is reused instead of re-rendered; event replay becomes available.</td>
              </tr>
              <tr>
                <td>v18</td>
                <td>i18n hydration, Material support, event replay</td>
                <td>Hydration works with translated apps and Angular Material components.</td>
              </tr>
              <tr>
                <td>v19</td>
                <td>Incremental hydration — developer preview</td>
                <td><code>&#64;defer</code> blocks can declare a hydration trigger.</td>
              </tr>
              <tr>
                <td>v20</td>
                <td>Incremental hydration stable, route render modes</td>
                <td>Choose SSR, prerender or client rendering per route.</td>
              </tr>
              <tr>
                <td>v22</td>
                <td>Incremental hydration on by default</td>
                <td><code>provideClientHydration()</code> includes it; opt out with
                  <code>withNoIncrementalHydration()</code>.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="card">
        <h2>The code difference</h2>
        <p class="sub">
          Server bootstrap is similar; the browser-side configuration and the template-level
          hydration triggers are what evolved.
        </p>
        <app-code-tabs [v17]="v17Code" [v22]="v22Code" />
      </section>

      <section class="card">
        <h2>Route-level rendering modes</h2>
        <p class="sub">
          Since v20 the server route config can mix modes in one application. The example below is the
          shape of the generated <code>app.routes.server.ts</code>.
        </p>
        <app-code-tabs [v17]="v17Routes" [v22]="v22Routes" />
      </section>

      <div class="callout warn">
        <strong>About this showcase:</strong> it was generated with <code>--ssr=false</code>, so there
        is no live server-rendering demo here. The examples above are the Angular 22 APIs, and the
        rest of the site demonstrates the client-side features directly.
      </div>

      <div class="grid two">
        <div class="callout success">
          <strong>Why incremental hydration helps:</strong> below-the-fold widgets do not hydrate
          until they are needed, cutting the JavaScript executed during startup and improving
          interaction metrics.
        </div>
        <div class="callout">
          <strong>Trade-off:</strong> more configuration and a server runtime. Start with prerendering
          static routes and add SSR where request-time data is required.
        </div>
      </div>
    </div>
  `,
})
export class SsrPage {
  protected readonly v17Code = `// Angular 17: server + browser bootstrap
// main.server.ts
bootstrapApplication(App, {
  providers: [provideServerRendering()],
});

// app.config.ts (browser)
export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideClientHydration(withEventReplay()),
  ],
};

// angular.json
"server": "src/main.server.ts",
"ssr": { "entry": "server.ts" }

// ng new my-app --ssr`;

  protected readonly v22Code = `// Angular 22: incremental hydration is on by default
export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideClientHydration(),
    // Adds event replay; incremental hydration
    // is already included by default.
  ],
};

// Opt out if you need the old behavior
provideClientHydration(withNoIncrementalHydration());

// Template: hydrate only when visible
@defer (hydrate on viewport) {
  <app-reviews-widget />
}

// Other hydration triggers:
// hydrate on idle | interaction | hover | timer(3s)
// hydrate when isLoggedIn()`;

  protected readonly v17Routes = `// Angular 17: one mode for the whole app
bootstrapApplication(App, {
  providers: [
    provideServerRendering(),
    provideClientHydration(),
  ],
});

// Prerender static pages at build time with
// ng build --prerender (or the builder config).
// Route-specific modes are not available yet.`;

  protected readonly v22Routes = `// Angular 22: app.routes.server.ts
import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    path: '',
    renderMode: RenderMode.Prerender,
  },
  {
    path: 'pricing',
    renderMode: RenderMode.Prerender,
  },
  {
    path: 'account/**',
    renderMode: RenderMode.Client,
  },
  {
    path: 'products/:id',
    renderMode: RenderMode.Server,
  },
  {
    path: '**',
    renderMode: RenderMode.Server,
  },
];`;
}
