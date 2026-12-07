import { DatePipe } from '@angular/common';
import { Component, OnDestroy, signal } from '@angular/core';
import { CodeTabsComponent } from '../../shared/code-tabs';
import { FilterByPipe } from './filter-by.pipe';
import { LiveTimePipe } from './live-time.pipe';
import { RelativeTimePipe } from './relative-time.pipe';
import { TruncatePipe } from './truncate.pipe';

interface DemoItem {
  name: string;
  tag: string;
}

@Component({
  selector: 'app-pipes-page',
  imports: [CodeTabsComponent, DatePipe, TruncatePipe, RelativeTimePipe, LiveTimePipe, FilterByPipe],
  template: `
    <header class="page-head">
      <p class="eyebrow">Pipes · custom transform logic</p>
      <h1>Custom pipes: pure, impure, and when to use them</h1>
      <p class="lead">
        A pipe transforms a value for display. Pure pipes are memoized by input reference;
        impure pipes run on every change-detection cycle. Choose based on whether the result
        depends only on the inputs.
      </p>
    </header>

    <div class="stack">
      <section class="card">
        <div class="card-head">
          <div>
            <h2>1. Pure pipe with arguments</h2>
            <p class="sub">
              <code>truncate</code> formats text for display. Because it is pure, it only
              re-runs when the text or arguments change.
            </p>
          </div>
          <span class="pill info">pure (default)</span>
        </div>

        <div class="field">
          <label for="text">Source text</label>
          <textarea
            id="text"
            rows="3"
            [value]="text()"
            (input)="text.set($any($event.target).value)"
          ></textarea>
        </div>

        <div class="inline-fields">
          <div class="field">
            <label for="limit">Limit: {{ limit() }}</label>
            <input
              id="limit"
              type="range"
              min="10"
              max="120"
              [value]="limit()"
              (input)="limit.set(+$any($event.target).value)"
            />
          </div>
          <div class="field">
            <label for="ellipsis">Ellipsis</label>
            <input
              id="ellipsis"
              [value]="ellipsis()"
              (input)="ellipsis.set($any($event.target).value)"
            />
          </div>
        </div>

        <div class="demo">
          <p class="demo-label">Result</p>
          <p style="margin: 0">{{ text() | truncate:limit():ellipsis() }}</p>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>2. Time pipes: pure with explicit clock vs impure</h2>
            <p class="sub">
              A relative-time result depends on "now". A pure pipe needs the current time as an
              input; an impure pipe can read <code>Date.now()</code> itself but runs every cycle.
            </p>
          </div>
          <span class="pill warn">compare</span>
        </div>

        <div class="demo">
          <p class="small muted" style="margin: 0 0 0.5rem">
            Created: {{ createdAt | date: 'medium' }}
          </p>
          <p style="margin: 0.25rem 0">
            Pure <code>relativeTime:now()</code>: <strong>{{ createdAt | relativeTime:now() }}</strong>
          </p>
          <p style="margin: 0.25rem 0">
            Impure <code>liveTime</code>: <strong>{{ createdAt | liveTime }}</strong>
          </p>
          <p class="small muted" style="margin: 0.75rem 0 0">
            Pure updates because the <code>now</code> signal changes every second. Impure updates
            automatically but costs more change-detection work.
          </p>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>3. Pure filter pipe and mutation pitfall</h2>
            <p class="sub">
              <code>filterBy</code> is pure, so it caches by array reference and term. Mutating the
              same array in place does not create a new reference and the view will not update.
            </p>
          </div>
          <span class="pill danger">pitfall</span>
        </div>

        <div class="field">
          <label for="term">Filter term</label>
          <input
            id="term"
            [value]="term()"
            (input)="term.set($any($event.target).value)"
            placeholder="Type to filter..."
          />
        </div>

        <div class="row">
          <button type="button" class="btn small secondary" (click)="mutateInPlace()">
            Mutate array in place
          </button>
          <button type="button" class="btn small" (click)="replaceArray()">
            Replace with new array
          </button>
          <button type="button" class="btn small ghost" (click)="resetItems()">
            Reset
          </button>
        </div>

        <div class="demo" style="margin-top: 0.75rem">
          <p class="demo-label">
            Filtered: {{ (items() | filterBy:term():'name').length }} of {{ items().length }}
          </p>
          <ul class="list">
            @for (item of items() | filterBy:term():'name'; track item.name) {
              <li>
                <span>{{ item.name }}</span>
                <span class="pill">{{ item.tag }}</span>
              </li>
            } @empty {
              <li class="empty">No matching items.</li>
            }
          </ul>
          <p class="small muted" style="margin: 0.75rem 0 0">
            {{ mutationNote() }}
          </p>
        </div>
      </section>

      <section class="card">
        <h2>The code difference</h2>
        <p class="sub">
          Pipes are mostly the same across versions; the main change is standalone-by-default and
          how they are registered.
        </p>
        <app-code-tabs [v17]="v17Code" [v22]="v22Code" />
      </section>

      <section class="card">
        <h2>Comparison and best fits</h2>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Approach</th>
                <th>Re-runs when</th>
                <th>Best for</th>
                <th>Limitations</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Pure pipe</td>
                <td>Input reference or args change</td>
                <td>Formatting, derivation, filtering small lists</td>
                <td>Misses in-place mutation; stale if time is implicit</td>
              </tr>
              <tr>
                <td>Impure pipe</td>
                <td>Every change-detection cycle</td>
                <td>Live clocks, external mutable state</td>
                <td>Performance cost; can cause jank in large trees</td>
              </tr>
              <tr>
                <td>Pipe with explicit clock arg</td>
                <td>Clock signal changes</td>
                <td>Relative time with controlled updates</td>
                <td>Parent must drive the clock</td>
              </tr>
              <tr>
                <td>Method in component</td>
                <td>Every template evaluation</td>
                <td>One-off, non-reusable logic</td>
                <td>No memoization; harder to test in isolation</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <div class="grid two">
        <section class="card">
          <h3>Recommended defaults</h3>
          <ul class="checks">
            <li>Default to pure pipes; they are memoized and cheap.</li>
            <li>Pass time or external state as an argument instead of making a pipe impure.</li>
            <li>Keep pipes side-effect free and deterministic.</li>
            <li>Prefer signals/computed for stateful derived values inside components.</li>
          </ul>
        </section>

        <section class="card">
          <h3>Anti-patterns</h3>
          <ul class="checks">
            <li>Do not use impure pipes for heavy computation.</li>
            <li>Do not mutate inputs inside a pipe.</li>
            <li>Do not rely on pure pipes to see in-place array mutation.</li>
            <li>Do not put business logic that belongs in a store into a pipe.</li>
          </ul>
        </section>
      </div>
    </div>
  `,
  styles: ``,
})
export class PipesPage implements OnDestroy {
  protected readonly text = signal(
    'Custom pipes keep templates readable by moving formatting and derivation out of the component class.',
  );
  protected readonly limit = signal(48);
  protected readonly ellipsis = signal('…');

  protected readonly createdAt = new Date(Date.now() - 95_000);
  protected readonly now = signal(Date.now());

  protected readonly items = signal<DemoItem[]>([
    { name: 'Angular', tag: 'framework' },
    { name: 'Signals', tag: 'reactivity' },
    { name: 'Pipes', tag: 'templates' },
    { name: 'RxJS', tag: 'streams' },
    { name: 'Zone.js', tag: 'legacy' },
  ]);
  protected readonly term = signal('');
  protected readonly mutationNote = signal(
    'Mutating in place keeps the same array reference, so a pure filter pipe will not refresh.',
  );

  private readonly clock = setInterval(() => this.now.set(Date.now()), 1000);

  ngOnDestroy(): void {
    clearInterval(this.clock);
  }

  protected mutateInPlace(): void {
    this.items().push({ name: `Mutated ${this.items().length + 1}`, tag: 'mutation' });
    this.mutationNote.set(
      'Array mutated in place: reference unchanged, so the pure filter pipe may not reflect it.',
    );
  }

  protected replaceArray(): void {
    this.items.update((current) => [...current, { name: `Added ${current.length + 1}`, tag: 'new-ref' }]);
    this.mutationNote.set('New array reference created, so the pure filter pipe refreshes.');
  }

  protected resetItems(): void {
    this.items.set([
      { name: 'Angular', tag: 'framework' },
      { name: 'Signals', tag: 'reactivity' },
      { name: 'Pipes', tag: 'templates' },
      { name: 'RxJS', tag: 'streams' },
      { name: 'Zone.js', tag: 'legacy' },
    ]);
    this.mutationNote.set('Items reset to the original array reference.');
  }

  protected readonly v17Code = `// Angular 17: explicit standalone flag common
@Pipe({
  name: 'truncate',
  standalone: true,
  pure: true,
})
export class TruncatePipe implements PipeTransform {
  transform(value: unknown, limit = 40, ellipsis = '…'): string {
    const text = value == null ? '' : String(value);
    if (text.length <= limit) return text;
    return text.slice(0, limit).trimEnd() + ellipsis;
  }
}

// Registration in NgModule:
// declarations: [TruncatePipe]
// or standalone component imports: [TruncatePipe]`;

  protected readonly v22Code = `// Angular 22: standalone by default
@Pipe({ name: 'truncate' })
export class TruncatePipe implements PipeTransform {
  transform(value: unknown, limit = 40, ellipsis = '…'): string {
    const text = value == null ? '' : String(value);
    if (text.length <= limit) return text;
    return text.slice(0, limit).trimEnd() + ellipsis;
  }
}

// Registration in standalone component:
// imports: [TruncatePipe]

// Impure pipe:
@Pipe({ name: 'liveTime', pure: false })
export class LiveTimePipe implements PipeTransform {
  transform(value: Date): string {
    return relativeTime(value, Date.now());
  }
}`;
}
