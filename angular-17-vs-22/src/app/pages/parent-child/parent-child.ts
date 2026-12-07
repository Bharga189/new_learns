import {
  Component,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { CodeTabsComponent } from '../../shared/code-tabs';
import {
  ClassicChildComponent,
  ImperativeChildComponent,
  ModelChildComponent,
  SharedStoreChildComponent,
  SignalChildComponent,
} from './children';
import { ParentChildStore } from './parent-child.store';

@Component({
  selector: 'app-parent-child-page',
  imports: [
    CodeTabsComponent,
    ClassicChildComponent,
    SignalChildComponent,
    ModelChildComponent,
    ImperativeChildComponent,
    SharedStoreChildComponent,
  ],
  template: `
    <header class="page-head">
      <p class="eyebrow">Components · parent / child communication</p>
      <h1>How data flows between components</h1>
      <p class="lead">
        Angular gives you several ways to move state between a parent and its children.
        This page runs each one live, then compares them so you can pick the right tool for
        the shape of the problem.
      </p>
    </header>

    <div class="stack">
      <section class="card">
        <div class="card-head">
          <div>
            <h2>1. &#64;Input / &#64;Output (classic)</h2>
            <p class="sub">
              The long-standing contract: parent passes data down with a property binding and
              listens for changes with an event binding. Still fully supported.
            </p>
          </div>
          <span class="pill">Angular 2 → 22</span>
        </div>

        <div class="demo">
          <app-classic-child
            [value]="classicValue()"
            (valueChange)="classicValue.set($event)"
          />
          <p class="small muted" style="margin: 0.75rem 0 0">
            Parent value: <strong style="color: var(--text)">{{ classicValue() }}</strong>
          </p>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>2. Signal inputs and outputs</h2>
            <p class="sub">
              <code>input()</code> and <code>output()</code> expose the same contract as signals.
              Reads are function calls, changes are strongly typed, and no <code>EventEmitter</code>
              or lifecycle hook is required.
            </p>
          </div>
          <span class="pill info">v17.1+ / v19 stable</span>
        </div>

        <div class="demo">
          <app-signal-child
            [value]="signalValue()"
            (valueChange)="signalValue.set($event)"
          />
          <p class="small muted" style="margin: 0.75rem 0 0">
            Parent value: <strong style="color: var(--text)">{{ signalValue() }}</strong>
          </p>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>3. Two-way binding with model()</h2>
            <p class="sub">
              <code>model()</code> is a writable signal that is also an input and an output.
              The parent can use <code>[(value)]</code> and the child can update it directly.
            </p>
          </div>
          <span class="pill info">v17.2+</span>
        </div>

        <div class="demo">
          <app-model-child [(value)]="modelValue" />
          <p class="small muted" style="margin: 0.75rem 0 0">
            Parent value: <strong style="color: var(--text)">{{ modelValue() }}</strong>
            <button
              type="button"
              class="btn ghost small"
              style="margin-left: 0.75rem"
              (click)="modelValue.set(0)"
            >
              Reset from parent
            </button>
          </p>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>4. Imperative access with viewChild()</h2>
            <p class="sub">
              When the parent needs to call a method on the child (reset, focus, play), use a
              signal query instead of <code>&#64;ViewChild</code> plus <code>ngAfterViewInit</code>.
            </p>
          </div>
          <span class="pill info">v17.2+</span>
        </div>

        <div class="demo">
          <app-imperative-child #imp />
          <div class="row" style="margin-top: 0.75rem">
            <button type="button" class="btn small" (click)="imperative()?.bump()">Call bump()</button>
            <button type="button" class="btn small secondary" (click)="imperative()?.reset()">Call reset()</button>
            <button type="button" class="btn small ghost" (click)="imperative()?.flash()">Call flash()</button>
          </div>
          <p class="small muted" style="margin: 0.6rem 0 0">
            Query resolved: <strong style="color: var(--text)">{{ imperative() ? 'yes' : 'no' }}</strong>
          </p>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>5. Shared service / store</h2>
            <p class="sub">
              For siblings or deeply nested trees, lift state into an injectable store. Both
              children below read and write the same signal without any input/output wiring.
            </p>
          </div>
          <span class="pill">Any version</span>
        </div>

        <div class="demo">
          <div class="grid two">
            <app-shared-store-child label="left child" />
            <app-shared-store-child label="right child" />
          </div>
          <div class="row" style="margin-top: 0.75rem">
            <button type="button" class="btn small ghost" (click)="store.reset()">Reset shared store</button>
          </div>
        </div>
      </section>

      <section class="card">
        <h2>The code difference</h2>
        <p class="sub">
          The same increment interaction written the Angular 17 way and the Angular 22 way.
        </p>
        <app-code-tabs [v17]="v17Code" [v22]="v22Code" />
      </section>

      <section class="card">
        <h2>Comparison</h2>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Approach</th>
                <th>Direction</th>
                <th>Best for</th>
                <th>Pros</th>
                <th>Cons</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>&#64;Input / &#64;Output</code></td>
                <td>Parent ↔ child</td>
                <td>Simple, stable APIs and library boundaries</td>
                <td>Universal, explicit, easy to test</td>
                <td>Boilerplate, no signal ergonomics</td>
              </tr>
              <tr>
                <td><code>input() / output()</code></td>
                <td>Parent ↔ child</td>
                <td>Modern component APIs</td>
                <td>Signals, typed, less boilerplate</td>
                <td>Requires v17.1+, migration for old code</td>
              </tr>
              <tr>
                <td><code>model()</code></td>
                <td>Two-way</td>
                <td>Form-like controls and toggles</td>
                <td>Single source of truth, concise</td>
                <td>Overuse hides data flow</td>
              </tr>
              <tr>
                <td><code>viewChild()</code></td>
                <td>Parent → child API</td>
                <td>Focus, reset, play, scroll</td>
                <td>Direct, no events needed</td>
                <td>Couples parent to child implementation</td>
              </tr>
              <tr>
                <td>Shared store</td>
                <td>Any direction</td>
                <td>Siblings and deep trees</td>
                <td>Decoupled, testable, scalable</td>
                <td>Indirection, lifetime management</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <div class="grid two">
        <section class="card">
          <h3>Recommended defaults</h3>
          <ul class="checks">
            <li>Use <code>input()</code> / <code>output()</code> for new code.</li>
            <li>Use <code>model()</code> only for true two-way controls.</li>
            <li>Use <code>viewChild()</code> for imperative child APIs, not state.</li>
            <li>Use a shared store for siblings or cross-cutting state.</li>
            <li>Keep <code>&#64;Input / &#64;Output</code> at public library boundaries if needed.</li>
          </ul>
        </section>

        <section class="card">
          <h3>Anti-patterns</h3>
          <ul class="checks">
            <li>Do not mutate an input directly in the child.</li>
            <li>Do not reach into children for state that should be lifted.</li>
            <li>Do not use two-way binding everywhere; it hides ownership.</li>
            <li>Do not create a store for a single parent-child pair.</li>
          </ul>
        </section>
      </div>
    </div>
  `,
  styles: ``,
})
export class ParentChildPage {
  protected readonly classicValue = signal(0);
  protected readonly signalValue = signal(0);
  protected readonly modelValue = signal(0);
  protected readonly imperative = viewChild(ImperativeChildComponent);

  protected readonly store = inject(ParentChildStore);

  protected readonly v17Code = `// Angular 17: decorators + EventEmitter
@Component({ selector: 'app-child' })
export class ChildComponent {
  @Input() value = 0;
  @Output() valueChange = new EventEmitter<number>();

  bump() {
    this.valueChange.emit(this.value + 1);
  }
}

// Parent template:
// <app-child [value]="value" (valueChange)="value = $event" />

// Two-way via ngModel-style:
// <app-child [(value)]="value" />`;

  protected readonly v22Code = `// Angular 22: signal inputs/outputs + model()
@Component({ selector: 'app-child' })
export class ChildComponent {
  readonly value = input.required<number>();
  readonly valueChange = output<number>();
  readonly valueModel = model(0);

  bump() {
    this.valueChange.emit(this.value() + 1);
    this.valueModel.update(v => v + 1);
  }
}

// Parent template:
// <app-child [value]="value()" (valueChange)="value.set($event)" />
// <app-child [(valueModel)]="value" />

// Imperative access:
// readonly child = viewChild(ChildComponent);
// this.child()?.reset();`;
}
