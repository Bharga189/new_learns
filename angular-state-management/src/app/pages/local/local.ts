import { CurrencyPipe } from '@angular/common';
import { Component, computed, effect, linkedSignal, signal } from '@angular/core';
import { CodeTabsComponent } from '../../shared/code-tabs';

type PlanId = 'starter' | 'team' | 'scale';

interface Plan {
  id: PlanId;
  name: string;
  pricePerSeat: number;
  defaultSeats: number;
  blurb: string;
}

interface AddOn {
  id: string;
  name: string;
  price: number;
}

const PLANS: Plan[] = [
  { id: 'starter', name: 'Starter', pricePerSeat: 12, defaultSeats: 3, blurb: 'For small teams' },
  { id: 'team', name: 'Team', pricePerSeat: 24, defaultSeats: 10, blurb: 'Most popular' },
  { id: 'scale', name: 'Scale', pricePerSeat: 39, defaultSeats: 25, blurb: 'SSO and audit' },
];

const ADD_ONS: AddOn[] = [
  { id: 'support', name: 'Priority support', price: 99 },
  { id: 'storage', name: 'Extra storage', price: 29 },
  { id: 'sso', name: 'SAML SSO', price: 49 },
];

@Component({
  selector: 'app-local-state-page',
  imports: [CodeTabsComponent, CurrencyPipe],
  template: `
    <header class="page-head">
      <p class="eyebrow">Layer 1 · Local state · signal → linkedSignal → computed</p>
      <h1>One component, three kinds of state</h1>
      <p class="lead">
        Local state used to be fields plus getters, with <code>ngOnChanges</code> or manual resets
        when something depended on something else. In Angular 22 the distinction is explicit:
        <strong>source</strong> state is a <code>signal</code>, <strong>dependent but editable</strong>
        state is a <code>linkedSignal</code>, and <strong>derived</strong> state is a
        <code>computed</code> that never stores anything.
      </p>
    </header>

    <div class="stack">
      <section class="card">
        <div class="card-head">
          <div>
            <h2>Plan configurator</h2>
            <p class="sub">
              Change the plan and seats follow it — until you pick your own seat count. Totals are
              computed, never assigned.
            </p>
          </div>
          <span class="pill info">live</span>
        </div>

        <div class="grid two">
          <div class="demo">
            <p class="demo-label">Source state</p>
            <div class="segmented" role="group" aria-label="Plan">
              @for (plan of plans; track plan.id) {
                <button
                  type="button"
                  [class.active]="planId() === plan.id"
                  (click)="planId.set(plan.id)"
                >
                  {{ plan.name }}
                </button>
              }
            </div>
            <p class="small muted" style="margin: 0.5rem 0 0.9rem">
              {{ activePlan().blurb }} · {{ activePlan().pricePerSeat | currency: 'USD' }} / seat /
              month
            </p>

            <div class="field">
              <label for="seats">Seats: {{ seats() }} <span class="hint">(linkedSignal)</span></label>
              <input
                id="seats"
                type="range"
                min="1"
                max="50"
                [value]="seats()"
                (input)="seats.set(+$any($event.target).value)"
              />
            </div>
            <p class="small muted" style="margin: -0.4rem 0 0.8rem">
              Plan default is {{ activePlan().defaultSeats }} seats. Switching plan resets the
              override.
            </p>

            <p class="demo-label">More source state</p>
            <div class="addons">
              @for (addOn of addOns; track addOn.id) {
                <label class="check">
                  <input
                    type="checkbox"
                    [checked]="selected().includes(addOn.id)"
                    (change)="toggleAddOn(addOn.id)"
                  />
                  <span>{{ addOn.name }}</span>
                  <span class="muted small">+{{ addOn.price | currency: 'USD' }}</span>
                </label>
              }
            </div>
          </div>

          <div class="demo">
            <p class="demo-label">Derived state</p>
            <div class="totals">
              <div>
                <span>Seats × price</span>
                <strong>{{ seatCost() | currency: 'USD' }}</strong>
              </div>
              <div>
                <span>Add-ons</span>
                <strong>{{ addOnCost() | currency: 'USD' }}</strong>
              </div>
              <div>
                <span>Volume discount</span>
                <strong>-{{ discountPct() }}%</strong>
              </div>
              <div class="grand">
                <span>Monthly</span>
                <strong>{{ monthly() | currency: 'USD' }}</strong>
              </div>
              <div>
                <span>Annual (2 months free)</span>
                <strong>{{ annual() | currency: 'USD' }}</strong>
              </div>
            </div>

            <div class="divider"></div>

            <p class="demo-label">effect() log</p>
            <ul class="log">
              @for (entry of log(); track entry.id) {
                <li>{{ entry.text }}</li>
              } @empty {
                <li class="empty">Change a value to trigger the effect.</li>
              }
            </ul>
          </div>
        </div>
      </section>

      <section class="card">
        <h2>The code difference</h2>
        <p class="sub">
          The v17 version keeps four fields, recomputes totals in getters (or <code>ngOnChanges</code>),
          and resets seats by hand when the plan changes. The v22 version declares the relationships.
        </p>
        <app-code-tabs [v17]="v17Code" [v22]="v22Code" />
      </section>

      <div class="grid three">
        <div class="callout success">
          <strong>signal() — source</strong><br />
          The only writable thing. Everything else reads it.
        </div>
        <div class="callout success">
          <strong>linkedSignal() — synced</strong><br />
          Follows a source, but the user can override it until the source changes again.
        </div>
        <div class="callout success">
          <strong>computed() — derived</strong><br />
          Lazy and memoized. If it can be calculated, it must not be stored.
        </div>
      </div>

      <section class="card">
        <h2>What this replaced in Angular 17</h2>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Need</th>
                <th>Angular 17 approach</th>
                <th>Failure mode it invited</th>
                <th>Angular 22</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>A writable value</td>
                <td>Class field + <code>ChangeDetectorRef.markForCheck()</code></td>
                <td>Forgetting to notify — the view silently goes stale</td>
                <td><code>signal(value)</code></td>
              </tr>
              <tr>
                <td>A total</td>
                <td>Getter (recomputes on every read) or a field updated in several handlers</td>
                <td>Duplicated state drifting out of sync</td>
                <td><code>computed(fn)</code></td>
              </tr>
              <tr>
                <td>A value that follows another</td>
                <td><code>ngOnChanges</code> plus a manual reset, or a setter input</td>
                <td>Forgetting one edge case; reset loops</td>
                <td><code>linkedSignal(&#123; source, computation &#125;)</code></td>
              </tr>
              <tr>
                <td>A side effect on change</td>
                <td>Called from every handler that mutated the field</td>
                <td>Easy to miss a mutation path</td>
                <td><code>effect(fn)</code></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `,
  styles: `
    .segmented {
      display: inline-flex;
      gap: 0.25rem;
      padding: 0.25rem;
      border: 1px solid var(--border);
      border-radius: 999px;
      background: var(--bg);
    }

    .segmented button {
      border: 1px solid transparent;
      background: transparent;
      color: var(--muted);
      font: inherit;
      font-size: 0.82rem;
      font-weight: 650;
      padding: 0.3rem 0.85rem;
      border-radius: 999px;
      cursor: pointer;
    }

    .segmented button:hover {
      color: var(--text);
    }

    .segmented button.active {
      background: var(--surface-3);
      border-color: var(--border);
      color: var(--text);
    }

    .hint {
      color: var(--faint);
      font-weight: 500;
      font-size: 0.72rem;
      font-family: var(--mono);
    }

    .addons {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
    }

    .check {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 0.85rem;
      color: var(--muted);
      cursor: pointer;
    }

    .check .small {
      margin-left: auto;
    }

    .totals {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }

    .totals > div {
      display: flex;
      justify-content: space-between;
      font-size: 0.88rem;
      color: var(--muted);
    }

    .totals .grand {
      color: var(--text);
      font-size: 1.05rem;
      font-weight: 650;
      padding: 0.4rem 0;
      border-top: 1px solid var(--border-soft);
      border-bottom: 1px solid var(--border-soft);
      margin: 0.2rem 0;
    }

    .log {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      min-height: 5rem;
    }

    .log li {
      font-family: var(--mono);
      font-size: 0.72rem;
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
export class LocalStatePage {
  protected readonly plans = PLANS;
  protected readonly addOns = ADD_ONS;

  /** Source state. */
  protected readonly planId = signal<PlanId>('team');
  protected readonly selected = signal<string[]>(['support']);

  /** Follows the plan, stays overridable. */
  protected readonly seats = linkedSignal<PlanId, number>({
    source: this.planId,
    computation: (planId) => PLANS.find((plan) => plan.id === planId)?.defaultSeats ?? 1,
  });

  /** Derived, never stored. */
  protected readonly activePlan = computed(
    () => PLANS.find((plan) => plan.id === this.planId()) ?? PLANS[0],
  );
  protected readonly seatCost = computed(() => this.activePlan().pricePerSeat * this.seats());
  protected readonly addOnCost = computed(() =>
    ADD_ONS.filter((addOn) => this.selected().includes(addOn.id)).reduce(
      (sum, addOn) => sum + addOn.price,
      0,
    ),
  );
  protected readonly discountPct = computed(() =>
    this.seats() >= 25 ? 15 : this.seats() >= 10 ? 8 : 0,
  );
  protected readonly monthly = computed(() => {
    const gross = this.seatCost() + this.addOnCost();
    return round2(gross * (1 - this.discountPct() / 100));
  });
  protected readonly annual = computed(() => round2(this.monthly() * 10));

  protected readonly log = signal<{ id: number; text: string }[]>([]);
  private logId = 0;

  constructor() {
    effect(() => {
      const text = `${this.activePlan().name} · ${this.seats()} seats · monthly ${this.monthly().toFixed(2)} USD`;
      this.log.update((entries) => [{ id: ++this.logId, text }, ...entries.slice(0, 4)]);
    });
  }

  protected toggleAddOn(id: string): void {
    this.selected.update((ids) =>
      ids.includes(id) ? ids.filter((existing) => existing !== id) : [...ids, id],
    );
  }

  protected readonly v17Code = `// Angular 17: fields, getters, manual resets
export class PlanConfigurator implements OnChanges, OnInit {
  planId: PlanId = 'team';
  seats = 10;
  selected: string[] = ['support'];

  // Getters recompute on *every* read,
  // and nothing here tells Angular a field changed
  // unless an event binding or zone.js does it.
  get activePlan() {
    return PLANS.find(p => p.id === this.planId)!;
  }

  get monthly() {
    const gross =
      this.activePlan.pricePerSeat * this.seats + this.addOnCost;
    return gross * (1 - this.discountPct / 100);
  }

  get discountPct() {
    return this.seats >= 25 ? 15 : this.seats >= 10 ? 8 : 0;
  }

  ngOnChanges(changes: SimpleChanges) {
    // Reset seats whenever the plan input changes.
    if (changes['planId']) {
      this.seats = this.activePlan.defaultSeats;
    }
  }

  setPlan(id: PlanId) {
    this.planId = id;
    this.seats = this.activePlan.defaultSeats; // easy to forget
  }
}`;

  protected readonly v22Code = `// Angular 22: declare the relationships
readonly planId = signal<PlanId>('team');
readonly selected = signal<string[]>(['support']);

// Follows the plan, overridable by the user,
// resets automatically when planId changes.
readonly seats = linkedSignal<PlanId, number>({
  source: this.planId,
  computation: (planId) =>
    PLANS.find(p => p.id === planId)?.defaultSeats ?? 1,
});

readonly activePlan = computed(
  () => PLANS.find(p => p.id === this.planId()) ?? PLANS[0],
);
readonly seatCost = computed(
  () => this.activePlan().pricePerSeat * this.seats(),
);
readonly discountPct = computed(
  () => this.seats() >= 25 ? 15 : this.seats() >= 10 ? 8 : 0,
);
readonly monthly = computed(() => {
  const gross = this.seatCost() + this.addOnCost();
  return gross * (1 - this.discountPct() / 100);
});

constructor() {
  effect(() => {
    console.log('monthly is now', this.monthly());
  });
}`;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
