import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home-page',
  imports: [RouterLink],
  template: `
    <section class="hero">
      <div class="hero-copy">
        <p class="eyebrow">Angular 17 · November 2023 → Angular 22 · June 2026</p>
        <h1>Six majors later, the framework is barely the same.</h1>
        <p class="lead">
          Angular 17 introduced the biggest template and rendering changes in years. Since then
          Angular shipped signals, stable deferred views, zoneless change detection, signal forms
          and a stable resource API. This site puts the old and new way side by side — with every
          demo running live on Angular 22.3.
        </p>
        <div class="hero-actions">
          <a class="btn" routerLink="/control-flow">Start the tour</a>
          <a class="btn secondary" routerLink="/migration">Jump to migration cheat sheet</a>
        </div>
      </div>

      <div class="hero-card">
        <p class="hero-card-title">Installed in this project</p>
        <div class="version-big">22.3</div>
        <ul class="checks">
          <li>Zoneless change detection (no zone.js dependency)</li>
          <li>OnPush is the default change-detection strategy</li>
          <li>Signal forms and resources are stable APIs</li>
          <li>Incremental hydration ships by default with SSR</li>
          <li>esbuild + Vite dev server, standalone bootstrapping</li>
        </ul>
      </div>
    </section>

    <div class="grid three stats">
      <div class="card tight stat">
        <span class="value">6</span>
        <span class="label">major releases between v17 and v22</span>
      </div>
      <div class="card tight stat">
        <span class="value">0</span>
        <span class="label">zone.js files shipped in this project</span>
      </div>
      <div class="card tight stat">
        <span class="value">3</span>
        <span class="label">APIs stabilized in v22: signal forms, resources, Angular Aria</span>
      </div>
      <div class="card tight stat">
        <span class="value">~90%</span>
        <span class="label">faster runtime reported for built-in control flow vs v16-style loops</span>
      </div>
    </div>

    <div class="grid two" style="align-items: start; margin-top: 1.5rem">
      <section class="card">
        <div class="card-head">
          <div>
            <h2>Release timeline</h2>
            <p class="sub">What mattered in each major, in order.</p>
          </div>
        </div>

        <ol class="timeline">
          <li>
            <span class="when">v17 · Nov 2023</span>
            <h3>New template syntax, deferred views, modern SSR</h3>
            <p>
              Built-in control flow (<code>&#64;if</code>, <code>&#64;for</code>,
              <code>&#64;switch</code>) and deferrable views arrive in developer preview. The
              esbuild-based builder becomes the default and <code>ng new</code> asks about SSR.
            </p>
          </li>
          <li>
            <span class="when">v18 · May 2024</span>
            <h3>Control flow and &#64;defer become stable</h3>
            <p>
              Zoneless change detection lands as experimental. Material 3, event replay and better
              SSR debugging round out the release.
            </p>
          </li>
          <li>
            <span class="when">v19 · Nov 2024</span>
            <h3>Standalone by default, signal APIs stabilize</h3>
            <p>
              <code>standalone: true</code> becomes the default, signal inputs/outputs/queries
              graduate, <code>&#64;let</code> arrives and incremental hydration appears in preview.
            </p>
          </li>
          <li>
            <span class="when">v20 · May 2025</span>
            <h3>Signals mature, resources appear</h3>
            <p>
              <code>effect</code>, <code>linkedSignal</code> and <code>toSignal</code> stabilize.
              Zoneless reaches developer preview, incremental hydration stabilizes, and
              <code>httpResource</code> lands as experimental.
            </p>
          </li>
          <li>
            <span class="when">v21 · Nov 2025</span>
            <h3>Zoneless is default, signal forms preview</h3>
            <p>
              New applications ship without zone.js. Vitest becomes the default test runner,
              signal forms enter developer preview and Angular Aria introduces headless patterns.
            </p>
          </li>
          <li>
            <span class="when">v22 · Jun 2026</span>
            <h3>Everything production-ready</h3>
            <p>
              Signal forms, async resources and Angular Aria are stable. OnPush becomes the default
              strategy, incremental hydration is enabled automatically and the compiler adds new
              template diagnostics.
            </p>
          </li>
        </ol>
      </section>

      <div class="stack">
        <section class="card">
          <h2>How this showcase works</h2>
          <p class="sub">
            Each section has a runnable demo and a code panel that switches between the Angular 17
            way and the Angular 22 way.
          </p>
          <ul class="checks">
            <li>Demos use real framework APIs, not canned screenshots</li>
            <li>The code panel defaults to Angular 22 and has one-click copy</li>
            <li>Every page is lazy-loaded as its own bundle</li>
            <li>No zone.js, no NgModules, no constructor injection</li>
          </ul>
          <div class="callout" style="margin-top: 0.9rem">
            <strong>Version note:</strong> Angular 17 code samples show how the same job was done
            in 2023. They are illustrative — the live implementations all use v22 syntax.
          </div>
        </section>

        <section class="card">
          <h2>Pick a topic</h2>
          <div class="topic-links">
            <a routerLink="/control-flow">Control flow <span>v17 → v18</span></a>
            <a routerLink="/signals">Signals <span>v17 → v20</span></a>
            <a routerLink="/defer">Deferred views <span>v17 → v18</span></a>
            <a routerLink="/resources">Resources <span>v19 → v22</span></a>
            <a routerLink="/forms">Signal forms <span>v21 → v22</span></a>
            <a routerLink="/zoneless">Zoneless <span>v18 → v22</span></a>
          </div>
        </section>
      </div>
    </div>
  `,
  styles: `
    .hero {
      display: grid;
      grid-template-columns: minmax(0, 1.5fr) minmax(280px, 1fr);
      gap: 1.5rem;
      align-items: stretch;
      margin-bottom: 1.5rem;
    }

    .hero-copy {
      padding: 0.5rem 0;
    }

    .eyebrow {
      color: var(--accent);
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.13em;
      text-transform: uppercase;
      margin-bottom: 0.7rem;
    }

    h1 {
      font-size: clamp(2rem, 4.4vw, 3.2rem);
      letter-spacing: -0.035em;
      margin-bottom: 0.7rem;
      max-width: 20ch;
    }

    .lead {
      color: var(--muted);
      max-width: 65ch;
      font-size: 1.02rem;
    }

    .hero-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.6rem;
      margin-top: 1.1rem;
    }

    .hero-card {
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 1.25rem;
      background:
        radial-gradient(400px 160px at 100% 0%, rgba(255, 77, 109, 0.22), transparent 70%),
        var(--surface);
      box-shadow: var(--shadow);
    }

    .hero-card-title {
      color: var(--faint);
      font-size: 0.7rem;
      font-weight: 700;
      letter-spacing: 0.13em;
      text-transform: uppercase;
      margin-bottom: 0.2rem;
    }

    .version-big {
      font-size: 3.2rem;
      font-weight: 800;
      letter-spacing: -0.05em;
      line-height: 1;
      margin-bottom: 0.8rem;
      background: linear-gradient(135deg, #fff, #ff8da1);
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
    }

    .hero-card .checks li {
      font-size: 0.82rem;
      margin-bottom: 0.3rem;
    }

    .stats {
      margin-top: 0.25rem;
    }

    .topic-links {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      margin-top: 0.6rem;
    }

    .topic-links a {
      display: flex;
      justify-content: space-between;
      gap: 0.75rem;
      padding: 0.45rem 0.6rem;
      border-radius: 8px;
      color: var(--muted);
      font-size: 0.86rem;
      border: 1px solid transparent;
    }

    .topic-links a:hover {
      background: var(--surface-2);
      border-color: var(--border);
      color: var(--text);
      text-decoration: none;
    }

    .topic-links a span {
      color: var(--faint);
      font-size: 0.72rem;
      white-space: nowrap;
    }

    @media (max-width: 900px) {
      .hero {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class HomePage {}
