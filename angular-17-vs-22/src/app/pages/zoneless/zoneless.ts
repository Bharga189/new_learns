import { Component, computed, signal } from '@angular/core';
import { CodeTabsComponent } from '../../shared/code-tabs';

@Component({
  selector: 'app-zoneless-page',
  imports: [CodeTabsComponent],
  template: `
    <header class="page-head">
      <p class="eyebrow">Change detection · experimental v18 → default v21</p>
      <h1>No zone.js, no surprises</h1>
      <p class="lead">
        For years zone.js patched browser APIs to tell Angular when something might have changed.
        Angular 18 made zoneless experimental, v20 moved it to developer preview, and v21 made it the
        default for new applications. v22 also made <code>OnPush</code> the default strategy. This
        page runs without zone.js right now.
      </p>
    </header>

    <div class="stack">
      <section class="card">
        <div class="card-head">
          <div>
            <h2>Signal-driven stopwatch</h2>
            <p class="sub">
              The interval callback writes a signal. Angular schedules change detection from the
              signal graph — nothing patches <code>setInterval</code>.
            </p>
          </div>
          <span class="pill" [class.ok]="!zoneLoaded">{{ zoneLoaded ? 'zone.js detected' : 'no zone.js' }}</span>
        </div>

        <div class="grid two" style="align-items: center">
          <div class="demo stopwatch">
            <span class="time mono">{{ formatted() }}</span>
            <div class="row">
              <button type="button" class="btn" (click)="toggle()">
                {{ running() ? 'Pause' : 'Start' }}
              </button>
              <button type="button" class="btn ghost" (click)="reset()">Reset</button>
            </div>
            <p class="small muted" style="margin: 0.6rem 0 0">
              Updates every 100 ms via <code>setInterval</code> + <code>signal.set</code>.
            </p>
          </div>

          <div class="demo">
            <p class="demo-label">How rendering is triggered</p>
            <ol class="steps">
              <li><code>setInterval</code> fires</li>
              <li>A writable signal is updated</li>
              <li>Angular marks dependent views dirty</li>
              <li>The scheduler renders that component tree</li>
            </ol>
            <div class="callout" style="margin-top: 0.7rem">
              With zone.js, every macrotask was a potential change-detection trigger. Here the
              trigger is explicit.
            </div>
          </div>
        </div>
      </section>

      <section class="card">
        <h2>The code difference</h2>
        <p class="sub">
          In Angular 17 you had to opt into zone.js in the build and bootstrap with a change-detection
          provider. From v21, a new app simply has no zone.js dependency.
        </p>
        <app-code-tabs [v17]="v17Code" [v22]="v22Code" />
      </section>

      <div class="grid three">
        <section class="card tight">
          <h3>Smaller bundle</h3>
          <p class="small muted" style="margin: 0">
            No zone.js runtime and no patched browser APIs. The savings show up in the initial
            bundle before your app code loads.
          </p>
        </section>
        <section class="card tight">
          <h3>Clearer async</h3>
          <p class="small muted" style="margin: 0">
            Signal writes are the update boundary. There is no guessing which event or timeout
            triggered a render pass.
          </p>
        </section>
        <section class="card tight">
          <h3>OnPush by default</h3>
          <p class="small muted" style="margin: 0">
            v22 components default to <code>OnPush</code>. The old default is now called
            <code>Eager</code> and must be requested explicitly.
          </p>
        </section>
      </div>

      <div class="callout warn">
        <strong>Migration caveat:</strong> code that mutates a plain object field and expects a
        re-render will stop updating. Either write to a signal or mark the component
        <code>changeDetection: ChangeDetectionStrategy.Eager</code> as a temporary bridge.
      </div>
    </div>
  `,
  styles: `
    .stopwatch {
      display: flex;
      flex-direction: column;
      gap: 0.7rem;
      align-items: flex-start;
    }

    .time {
      font-size: clamp(2rem, 6vw, 3.2rem);
      font-weight: 750;
      letter-spacing: -0.03em;
      line-height: 1;
    }

    .steps {
      margin: 0;
      padding-left: 1.1rem;
      color: var(--muted);
      font-size: 0.84rem;
    }

    .steps li {
      margin-bottom: 0.25rem;
    }
  `,
})
export class ZonelessPage {
  protected readonly running = signal(false);
  protected readonly elapsedMs = signal(0);
  protected readonly zoneLoaded = typeof (globalThis as { Zone?: unknown }).Zone !== 'undefined';

  protected readonly formatted = computed(() => {
    const total = Math.floor(this.elapsedMs() / 100);
    const minutes = Math.floor(total / 600);
    const seconds = Math.floor((total % 600) / 10);
    const tenths = total % 10;
    return `${minutes.toString().padStart(2, '0')}:${seconds
      .toString()
      .padStart(2, '0')}.${tenths}`;
  });

  private timerId: ReturnType<typeof setInterval> | undefined;

  protected toggle(): void {
    if (this.running()) {
      this.stop();
      return;
    }
    this.running.set(true);
    this.timerId = setInterval(() => {
      this.elapsedMs.update((value) => value + 100);
    }, 100);
  }

  protected reset(): void {
    this.stop();
    this.elapsedMs.set(0);
  }

  private stop(): void {
    if (this.timerId !== undefined) {
      clearInterval(this.timerId);
      this.timerId = undefined;
    }
    this.running.set(false);
  }

  protected readonly v17Code = `// Angular 17: zone.js in the build
// angular.json
"polyfills": ["zone.js"],

// main.ts
bootstrapApplication(App, {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
  ],
});

// Any macrotask could trigger change detection:
setInterval(() => {
  this.count++; // template eventually updates
}, 1000);`;

  protected readonly v22Code = `// Angular 22: zoneless is the default
// angular.json has no "zone.js" polyfill
// package.json has no zone.js dependency

bootstrapApplication(App, {
  providers: [
    provideRouter(routes),
    provideHttpClient(),
    // nothing for change detection
  ],
});

// Signal writes schedule rendering
readonly elapsed = signal(0);

setInterval(() => {
  this.elapsed.update(v => v + 100);
}, 100);

// Components are OnPush by default in v22.
// To opt back into the old behavior:
// changeDetection: ChangeDetectionStrategy.Eager`;
}
