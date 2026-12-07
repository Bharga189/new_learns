import { Component } from '@angular/core';
import { CodeTabsComponent } from '../../shared/code-tabs';

@Component({
  selector: 'app-migration-page',
  imports: [CodeTabsComponent],
  template: `
    <header class="page-head">
      <p class="eyebrow">Tooling & migration · the practical summary</p>
      <h1>Everything that changed, in one place</h1>
      <p class="lead">
        If you are moving an Angular 17 codebase forward, this is the short version: which APIs to
        replace, which schematics to run, and which defaults changed underneath you. The fundamentals
        — components, templates, DI, routing — are still Angular.
      </p>
    </header>

    <div class="stack">
      <section class="card">
        <div class="card-head">
          <div>
            <h2>API cheat sheet</h2>
            <p class="sub">Old habit on the left, current idiom on the right.</p>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Area</th><th>Angular 17</th><th>Angular 22</th></tr>
            </thead>
            <tbody>
              <tr>
                <td>Organization</td>
                <td><code>NgModule</code> declarations</td>
                <td>Standalone components (default since v19)</td>
              </tr>
              <tr>
                <td>Bootstrap</td>
                <td><code>platformBrowserDynamic()</code></td>
                <td><code>bootstrapApplication()</code></td>
              </tr>
              <tr>
                <td>Templates</td>
                <td><code>*ngIf</code>, <code>*ngFor</code>, <code>[ngSwitch]</code></td>
                <td><code>&#64;if</code>, <code>&#64;for</code>, <code>&#64;switch</code>, <code>&#64;let</code></td>
              </tr>
              <tr>
                <td>State</td>
                <td>RxJS <code>BehaviorSubject</code> + async pipe</td>
                <td><code>signal()</code>, <code>computed()</code>, <code>effect()</code></td>
              </tr>
              <tr>
                <td>Dependent state</td>
                <td>Copy input in <code>ngOnChanges</code></td>
                <td><code>linkedSignal()</code></td>
              </tr>
              <tr>
                <td>Inputs / outputs</td>
                <td><code>&#64;Input()</code>, <code>&#64;Output()</code>, <code>EventEmitter</code></td>
                <td><code>input()</code>, <code>output()</code>, <code>model()</code></td>
              </tr>
              <tr>
                <td>Queries</td>
                <td><code>&#64;ViewChild</code>, <code>&#64;ContentChild</code></td>
                <td><code>viewChild()</code>, <code>contentChild()</code></td>
              </tr>
              <tr>
                <td>DI</td>
                <td>Constructor parameters</td>
                <td><code>inject()</code></td>
              </tr>
              <tr>
                <td>Guards / interceptors</td>
                <td>Injectable classes</td>
                <td>Functions (<code>CanActivateFn</code>, <code>HttpInterceptorFn</code>)</td>
              </tr>
              <tr>
                <td>Lazy UI</td>
                <td>Lazy routes, manual <code>import()</code></td>
                <td><code>&#64;defer</code> blocks</td>
              </tr>
              <tr>
                <td>Data fetching</td>
                <td><code>HttpClient</code> + <code>subscribe</code> + flags</td>
                <td><code>httpResource()</code>, <code>resource()</code></td>
              </tr>
              <tr>
                <td>Forms</td>
                <td>Reactive forms / template-driven forms</td>
                <td>Signal Forms (stable v22)</td>
              </tr>
              <tr>
                <td>Change detection</td>
                <td>zone.js + default strategy</td>
                <td>Zoneless (default v21), OnPush default (v22)</td>
              </tr>
              <tr>
                <td>SSR</td>
                <td>Hydration stable, app-wide mode</td>
                <td>Incremental hydration default, per-route render modes</td>
              </tr>
              <tr>
                <td>Build</td>
                <td>esbuild application builder</td>
                <td>Vite dev server + esbuild (same builder, more features)</td>
              </tr>
              <tr>
                <td>Tests</td>
                <td>Karma + Jasmine</td>
                <td>Vitest is the default for new projects (v21+)</td>
              </tr>
              <tr>
                <td>Accessibility</td>
                <td>CDK / Material</td>
                <td>Angular Aria headless patterns (stable v22)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="card">
        <h2>Upgrade path</h2>
        <p class="sub">
          Angular releases one major at a time; <code>ng update</code> chains the migrations for you.
          Update all <code>&#64;angular/*</code> packages and the CLI together.
        </p>
        <app-code-tabs [v17]="v17Code" [v22]="v22Code" />
        <div class="callout warn" style="margin-top: 0.8rem">
          <strong>Watch for:</strong> v22 turns on OnPush by default and the compiler adds nullish
          coalescing / optional chaining diagnostics. Run the update, then fix template diagnostics
          before deploying.
        </div>
      </section>

      <div class="grid three">
        <section class="card">
          <h3>Build & serve</h3>
          <ul class="checks">
            <li>esbuild-based production builds</li>
            <li>Vite dev server with template HMR (v19+)</li>
            <li>Budget checks for initial bundles and component styles</li>
            <li>SSR and prerendering built into the CLI</li>
          </ul>
        </section>
        <section class="card">
          <h3>Testing</h3>
          <ul class="checks">
            <li>Vitest becomes the new-project default in v21</li>
            <li>TestBed still works with the same fixture APIs</li>
            <li>Signal inputs make component tests simpler</li>
            <li>Angular DevTools profiles zoneless apps</li>
          </ul>
        </section>
        <section class="card">
          <h3>AI & accessibility</h3>
          <ul class="checks">
            <li><code>llms.txt</code> and Angular MCP server for agents</li>
            <li>Angular Aria headless accessible patterns (stable v22)</li>
            <li>Angular Material 3 components</li>
            <li>DevTools and Chrome integration for profiling</li>
          </ul>
        </section>
      </div>

      <section class="card">
        <h2>What did <em>not</em> change</h2>
        <div class="grid two">
          <ul class="checks">
            <li>Components are still classes with templates</li>
            <li>Dependency injection is still hierarchical</li>
            <li>Router concepts (routes, guards, resolvers) remain</li>
            <li>TypeScript-first development and strict mode</li>
          </ul>
          <ul class="checks">
            <li>Template syntax stays HTML + bindings</li>
            <li>Services are still the shared-state layer</li>
            <li>CLI workflows: serve, build, test, generate</li>
            <li>Change detection is still automatic — just signal-driven</li>
          </ul>
        </div>
      </section>
    </div>
  `,
})
export class MigrationPage {
  protected readonly v17Code = `# Angular 17 update routine
ng update @angular/core@18 @angular/cli@18
ng update @angular/core@19 @angular/cli@19
# ...repeat one major at a time...
ng update @angular/core@22 @angular/cli@22

# Optional migrations
ng generate @angular/core:standalone
ng generate @angular/core:control-flow

# Remove zone.js once ready
# - drop "zone.js" from angular.json polyfills
# - remove provideZoneChangeDetection()
# - delete the zone.js dependency`;

  protected readonly v22Code = `# Angular 22: update straight from 21
ng update @angular/core@22 @angular/cli@22

# v22 migrations:
# - adds ChangeDetectionStrategy.Eager where
#   the old default behavior was implied
# - enables new template diagnostics
# - updates incremental hydration config

# Recommended follow-ups
ng generate @angular/core:standalone
ng generate @angular/core:control-flow

# Verify
npm run build
npm test
ng serve

# Inspect bundle composition
ng build --stats-json`;
}
