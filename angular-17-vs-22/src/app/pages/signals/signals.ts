import { CurrencyPipe } from '@angular/common';
import { Component, computed, effect, linkedSignal, signal } from '@angular/core';
import { CodeTabsComponent } from '../../shared/code-tabs';

@Component({
  selector: 'app-signals-page',
  imports: [CodeTabsComponent, CurrencyPipe],
  template: `
    <header class="page-head">
      <p class="eyebrow">Signals · v16 preview → v17 public → v20 stable</p>
      <h1>State that tells Angular what changed</h1>
      <p class="lead">
        Signals give Angular a precise graph of reactive state. <code>computed</code> derives values
        without re-running everything, <code>effect</code> reacts to changes outside templates, and
        <code>linkedSignal</code> (v20) models state that follows another value but can still be
        edited by the user.
      </p>
    </header>

    <div class="stack">
      <section class="card">
        <div class="card-head">
          <div>
            <h2>Reactive cart</h2>
            <p class="sub">
              Quantity and unit price are writable signals. Subtotal, tax and total are computed and
              cache automatically.
            </p>
          </div>
          <span class="pill info">computed</span>
        </div>

        <div class="grid two">
          <div class="demo">
            <div class="field">
              <label for="qty">Quantity: {{ quantity() }}</label>
              <input
                id="qty"
                type="range"
                min="1"
                max="10"
                [value]="quantity()"
                (input)="quantity.set(+$any($event.target).value)"
              />
            </div>
            <div class="field">
              <label for="price">Unit price: {{ unitPrice() | currency: 'USD' }}</label>
              <input
                id="price"
                type="range"
                min="10"
                max="200"
                step="5"
                [value]="unitPrice()"
                (input)="unitPrice.set(+$any($event.target).value)"
              />
            </div>

            <div class="totals">
              <div><span>Subtotal</span><strong>{{ subtotal() | currency: 'USD' }}</strong></div>
              <div><span>Tax (18%)</span><strong>{{ tax() | currency: 'USD' }}</strong></div>
              <div class="grand"><span>Total</span><strong>{{ total() | currency: 'USD' }}</strong></div>
            </div>
          </div>

          <div class="demo">
            <p class="demo-label">effect() log</p>
            <p class="small muted">
              An effect observes the total and records it. Effects are for side effects — not for
              computing state.
            </p>
            <ul class="log">
              @for (entry of log(); track entry.id) {
                <li>{{ entry.text }}</li>
              } @empty {
                <li class="empty">Move a slider to trigger the effect.</li>
              }
            </ul>
            <button type="button" class="btn ghost small" (click)="log.set([])">Clear log</button>
          </div>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>linkedSignal: dependent but editable state</h2>
            <p class="sub">
              The city follows the selected country, but the user can override it. Changing the
              country resets the override.
            </p>
          </div>
          <span class="pill info">v20 stable</span>
        </div>

        <div class="inline-fields">
          <div class="field">
            <label for="country">Country</label>
            <select
              id="country"
              [value]="country()"
              (change)="country.set($any($event.target).value)"
            >
              @for (option of countries; track option) {
                <option [value]="option">{{ option }}</option>
              }
            </select>
          </div>
          <div class="field">
            <label for="city">City</label>
            <select id="city" [value]="city()" (change)="city.set($any($event.target).value)">
              @for (option of citiesFor(country()); track option) {
                <option [value]="option">{{ option }}</option>
              }
            </select>
          </div>
        </div>

        <div class="demo">
          <p class="small muted" style="margin: 0">
            Deliveries to <strong style="color: var(--text)">{{ city() }}, {{ country() }}</strong>
          </p>
          <p class="small" style="margin: 0.4rem 0 0">
            <button type="button" class="btn ghost small" (click)="city.set('Manual override')">
              Override city manually
            </button>
            <button type="button" class="btn ghost small" (click)="country.set('Germany')">
              Change country (resets city)
            </button>
          </p>
        </div>
      </section>

      <section class="card">
        <h2>The code difference</h2>
        <p class="sub">
          Before signals, shared state meant a <code>BehaviorSubject</code>, manual subscriptions and
          getters. Now the graph is declarative and automatically cleaned up.
        </p>
        <app-code-tabs [v17]="v17Code" [v22]="v22Code" />
      </section>

      <div class="grid three">
        <div class="callout success">
          <strong>signal()</strong><br />Writable reactive value. Read by calling it.
        </div>
        <div class="callout success">
          <strong>computed()</strong><br />Derived value. Lazy and memoized until dependencies change.
        </div>
        <div class="callout success">
          <strong>effect()</strong><br />Side effect that re-runs when its dependencies change.
        </div>
      </div>
    </div>
  `,
  styles: `
    .totals {
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
      margin-top: 0.6rem;
      padding-top: 0.7rem;
      border-top: 1px solid var(--border-soft);
    }

    .totals > div {
      display: flex;
      justify-content: space-between;
      font-size: 0.88rem;
      color: var(--muted);
    }

    .totals .grand {
      color: var(--text);
      font-size: 1rem;
      padding-top: 0.3rem;
    }

    .log {
      list-style: none;
      margin: 0.5rem 0 0.7rem;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      min-height: 5.5rem;
    }

    .log li {
      font-family: var(--mono);
      font-size: 0.74rem;
      color: var(--muted);
      border-left: 2px solid var(--accent-2);
      padding-left: 0.5rem;
    }

    .log li.empty {
      border-left-color: var(--border);
      font-family: inherit;
      font-style: italic;
    }
  `,
})
export class SignalsPage {
  protected readonly countries = ['India', 'Germany', 'United States'];
  protected readonly quantity = signal(2);
  protected readonly unitPrice = signal(49);

  protected readonly subtotal = computed(() => this.quantity() * this.unitPrice());
  protected readonly tax = computed(() => Math.round(this.subtotal() * 0.18 * 100) / 100);
  protected readonly total = computed(() => this.subtotal() + this.tax());

  protected readonly log = signal<{ id: number; text: string }[]>([]);
  private logId = 0;

  protected readonly country = signal('India');
  protected readonly city = linkedSignal<string, string>({
    source: this.country,
    computation: (country) =>
      country === 'India' ? 'Pune' : country === 'Germany' ? 'Berlin' : 'Austin',
  });

  constructor() {
    effect(() => {
      const text = `total → ${this.total().toFixed(2)} USD (qty ${this.quantity()})`;
      this.log.update((entries) => [
        { id: ++this.logId, text },
        ...entries.slice(0, 4),
      ]);
    });
  }

  protected citiesFor(country: string): string[] {
    if (country === 'India') return ['Pune', 'Mumbai', 'Bengaluru', 'Manual override'];
    if (country === 'Germany') return ['Berlin', 'Munich', 'Hamburg', 'Manual override'];
    return ['Austin', 'Seattle', 'New York', 'Manual override'];
  }

  protected readonly v17Code = `// Angular 17: RxJS + getters
private quantity = new BehaviorSubject(2);
private unitPrice = new BehaviorSubject(49);

readonly total$ = combineLatest([
  this.quantity,
  this.unitPrice,
]).pipe(
  map(([qty, price]) => qty * price * 1.18),
);

get quantityValue() {
  return this.quantity.value;
}

// Template needs the async pipe:
// {{ total$ | async | currency:'USD' }}`;

  protected readonly v22Code = `// Angular 22: signals
readonly quantity = signal(2);
readonly unitPrice = signal(49);

readonly subtotal = computed(
  () => this.quantity() * this.unitPrice(),
);
readonly total = computed(
  () => this.subtotal() * 1.18,
);

readonly country = signal('India');
readonly city = linkedSignal({
  source: this.country,
  computation: (country) =>
    country === 'India' ? 'Pune' : 'Berlin',
});

constructor() {
  effect(() => {
    console.log('total is now', this.total());
  });
}`;
}
