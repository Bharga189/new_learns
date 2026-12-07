import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home-page',
  imports: [RouterLink],
  template: `
    <section class="hero">
      <div class="hero-copy">
        <p class="eyebrow">Angular 17 · November 2023 → Angular 22 · June 2026</p>
        <h1>State management, before the graph and after it.</h1>
        <p class="lead">
          Angular 17 had one answer for every state problem: a service, a
          <code>BehaviorSubject</code>, and an <code>async</code> pipe. Angular 22 has a primitive
          — the signal — and a graph of derived values around it. This project puts both models
          side by side: the same cart, the same realtime feed, built twice.
        </p>
        <div class="hero-actions">
          <a class="btn" routerLink="/local">Start with local state</a>
          <a class="btn secondary" routerLink="/realtime">Watch the live feed</a>
        </div>
      </div>

      <div class="hero-card">
        <p class="hero-card-title">The three questions</p>
        <ul class="qa">
          <li>
            <span>Where does state live?</span>
            <strong>v17: fields, Subjects, stores</strong>
            <strong>v22: signals, wherever they are created</strong>
          </li>
          <li>
            <span>Who derives values?</span>
            <strong>v17: operator chains, getters</strong>
            <strong>v22: <code>computed()</code></strong>
          </li>
          <li>
            <span>Who tells Angular to re-render?</span>
            <strong>v17: zone.js patching every event</strong>
            <strong>v22: the signal graph itself</strong>
          </li>
        </ul>
      </div>
    </section>

    <div class="grid three stats">
      <div class="card tight stat">
        <span class="value">3</span>
        <span class="label">layers covered: local, shared, realtime</span>
      </div>
      <div class="card tight stat">
        <span class="value">0</span>
        <span class="label">manual subscriptions in the v22 implementation</span>
      </div>
      <div class="card tight stat">
        <span class="value">2×</span>
        <span class="label">every demo built with both the 2023 and 2026 model</span>
      </div>
    </div>

    <section class="card" style="margin-top: 1.25rem">
      <div class="card-head">
        <div>
          <h2>What changed, in one table</h2>
          <p class="sub">
            The framework did not remove RxJS — it stopped being the only way to hold state.
          </p>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Concern</th>
              <th>Angular 17 (2023)</th>
              <th>Angular 22 (2026)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Reactive primitive</td>
              <td>RxJS <code>Subject</code> / <code>BehaviorSubject</code></td>
              <td><code>signal()</code> + <code>computed()</code></td>
            </tr>
            <tr>
              <td>Reading state in a template</td>
              <td><code>count$ | async</code> or a manual subscription</td>
              <td><code>count()</code> — a plain function call</td>
            </tr>
            <tr>
              <td>Derived values</td>
              <td><code>combineLatest</code> + <code>map</code>, shared with <code>shareReplay</code></td>
              <td><code>computed()</code> — lazy, memoized, glitch-free</td>
            </tr>
            <tr>
              <td>Change detection</td>
              <td>zone.js patches every async API; <code>OnPush</code> is opt-in</td>
              <td>Zoneless: signals notify exactly the views that read them</td>
            </tr>
            <tr>
              <td>Cleanup</td>
              <td><code>takeUntilDestroyed</code>, <code>async</code> pipe, manual unsubscribe</td>
              <td>Automatically owned by the component or service that created it</td>
            </tr>
            <tr>
              <td>Async data</td>
              <td><code>loading</code> / <code>error</code> / <code>data</code> triples per request</td>
              <td><code>resource()</code> / <code>httpResource()</code> with <code>status</code> + <code>value</code></td>
            </tr>
            <tr>
              <td>Global store</td>
              <td>NgRx + effects, or a service with subjects and selector streams</td>
              <td><code>&#64;ngrx/signals</code>, or the same service holding signals</td>
            </tr>
            <tr>
              <td>Realtime feeds</td>
              <td>Subscribe in <code>ngOnInit</code>, push into a subject, unsubscribe on destroy</td>
              <td>One store owns the socket; the UI reads signals</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <div class="grid two" style="align-items: start; margin-top: 1.25rem">
      <section class="card">
        <h2>How signals reached "default"</h2>
        <p class="sub">State management is the thread that runs through every release.</p>
        <ol class="timeline">
          <li>
            <span class="when">v16 · May 2023</span>
            <h3>Signals appear as a developer preview</h3>
            <p>Reactivity stops depending on zone.js, but nothing in the framework reads them yet.</p>
          </li>
          <li>
            <span class="when">v17 · Nov 2023</span>
            <h3>Signal inputs, <code>&#64;if</code>/<code>&#64;for</code>, defer</h3>
            <p>
              The version in this comparison: standalone components everywhere, RxJS services as
              the standard store, and <code>OnPush</code> as a per-component decision.
            </p>
          </li>
          <li>
            <span class="when">v18 · May 2024</span>
            <h3>Zoneless change detection, experimental</h3>
            <p>An app can now run without zone.js, at the cost of it being a preview flag.</p>
          </li>
          <li>
            <span class="when">v19 · Nov 2024</span>
            <h3>Signal APIs stabilize</h3>
            <p>
              <code>input()</code>, <code>output()</code>, <code>viewChild()</code>,
              <code>linkedSignal</code> and <code>effect</code> become the recommended API surface.
            </p>
          </li>
          <li>
            <span class="when">v20 · May 2025</span>
            <h3><code>toSignal</code>, resources, incremental hydration</h3>
            <p>
              Async state gets a first-class container, and the RxJS bridge becomes a two-line
              conversion instead of a subscription.
            </p>
          </li>
          <li>
            <span class="when">v21 → v22 · 2025–2026</span>
            <h3>Zoneless default, OnPush default, signal forms stable</h3>
            <p>
              New apps ship without zone.js, components default to <code>OnPush</code>, and
              <code>resource()</code> is stable — async state is now a signal, not a stream.
            </p>
          </li>
        </ol>
      </section>

      <div class="stack">
        <section class="card">
          <h2>The four layers of state</h2>
          <p class="sub">Every real app mixes all of them. Each page of this project takes one.</p>
          <div class="layers">
            <a routerLink="/local">
              <span class="layer-tag">1 · Local</span>
              <strong>One component's state</strong>
              <span class="muted small">Fields and getters → <code>signal</code> / <code>computed</code> / <code>linkedSignal</code></span>
            </a>
            <a routerLink="/store">
              <span class="layer-tag">2 · Shared</span>
              <strong>A store many components read</strong>
              <span class="muted small"><code>BehaviorSubject</code> + selectors → signal store service</span>
            </a>
            <a routerLink="/realtime">
              <span class="layer-tag">3 · Realtime</span>
              <strong>State that changes on its own</strong>
              <span class="muted small">RxJS stream + async pipe → signal store owning the socket</span>
            </a>
            <a routerLink="/concepts">
              <span class="layer-tag">4 · Rules</span>
              <strong>Derived vs stored, and change detection</strong>
              <span class="muted small">Concepts, pitfalls and the migration cheat sheet</span>
            </a>
          </div>
        </section>

        <section class="card">
          <h2>Where RxJS still wins</h2>
          <ul class="checks">
            <li>Debouncing, throttling and rich operator pipelines on event streams</li>
            <li>Fan-in of many async sources with cancellation (<code>switchMap</code>)</li>
            <li>Code already written against observables — <code>toSignal()</code> bridges it</li>
          </ul>
          <div class="callout" style="margin-top: 0.9rem">
            <strong>Rule of thumb:</strong> signals hold state, RxJS handles events and streams.
            Converting one into the other is a single call, in either direction.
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
      font-size: clamp(2rem, 4.2vw, 3rem);
      letter-spacing: -0.035em;
      margin-bottom: 0.7rem;
      max-width: 22ch;
    }

    .lead {
      color: var(--muted);
      max-width: 66ch;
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
        radial-gradient(420px 180px at 100% 0%, rgba(139, 92, 246, 0.24), transparent 70%),
        var(--surface);
      box-shadow: var(--shadow);
    }

    .hero-card-title {
      color: var(--faint);
      font-size: 0.7rem;
      font-weight: 700;
      letter-spacing: 0.13em;
      text-transform: uppercase;
      margin-bottom: 0.6rem;
    }

    .qa {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
    }

    .qa li {
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
      padding-bottom: 0.7rem;
      border-bottom: 1px solid var(--border-soft);
    }

    .qa li:last-child {
      border-bottom: none;
      padding-bottom: 0;
    }

    .qa span {
      color: var(--faint);
      font-size: 0.74rem;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      font-weight: 700;
    }

    .qa strong {
      font-size: 0.86rem;
      font-weight: 500;
      color: var(--muted);
    }

    .qa strong:first-of-type {
      color: var(--accent-3);
    }

    .qa strong:last-of-type {
      color: var(--ok);
    }

    .stats {
      margin-top: 0.25rem;
    }

    .layers {
      display: flex;
      flex-direction: column;
      gap: 0.55rem;
      margin-top: 0.7rem;
    }

    .layers a {
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
      padding: 0.65rem 0.75rem;
      border-radius: 10px;
      border: 1px solid var(--border-soft);
      background: var(--surface-2);
      color: var(--text);
    }

    .layers a:hover {
      border-color: var(--border);
      text-decoration: none;
      background: var(--surface-3);
    }

    .layer-tag {
      color: var(--accent);
      font-size: 0.66rem;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
    }

    .layers strong {
      font-size: 0.9rem;
    }

    .timeline p code {
      font-size: 0.8em;
    }

    @media (max-width: 900px) {
      .hero {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class HomePage {}
