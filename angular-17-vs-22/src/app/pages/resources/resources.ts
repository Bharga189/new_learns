import { httpResource } from '@angular/common/http';
import { Component, resource, signal } from '@angular/core';
import { CodeTabsComponent } from '../../shared/code-tabs';

interface Plan {
  id: string;
  name: string;
  price: number;
  tagline: string;
  features: string[];
}

interface Customer {
  id: string;
  name: string;
  email: string;
  plan: string;
  customerSince: number;
}

function delay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    });
  });
}

@Component({
  selector: 'app-resources-page',
  imports: [CodeTabsComponent],
  template: `
    <header class="page-head">
      <p class="eyebrow">Async reactivity · experimental v19 → stable v22</p>
      <h1>Async data as a signal</h1>
      <p class="lead">
        <code>resource()</code> wraps any async operation in the signal graph;
        <code>httpResource()</code> does the same for HTTP through <code>HttpClient</code>, including
        interceptors. Both are stable in Angular 22. You get value, loading, error and status
        signals without writing <code>subscribe</code> or manual flags.
      </p>
    </header>

    <div class="stack">
      <section class="card">
        <div class="card-head">
          <div>
            <h2>httpResource: fetch a static JSON file</h2>
            <p class="sub">
              This actually requests <code>data/plans.json</code> through the Angular HTTP stack.
              Reload to run the request again.
            </p>
          </div>
          <span class="pill info">{{ plans.status() }}</span>
        </div>

        <div class="row" style="margin-bottom: 0.8rem">
          <button type="button" class="btn secondary small" (click)="plans.reload()">
            Reload plans
          </button>
          @if (plans.isLoading()) {
            <span class="pill warn">request in flight…</span>
          }
        </div>

        @if (plans.error()) {
          <div class="callout warn">Could not load plans.json. Try reloading.</div>
        } @else {
          <div class="grid three">
            @for (plan of plans.value(); track plan.id) {
              <div class="plan">
                <div class="row between">
                  <strong>{{ plan.name }}</strong>
                  <span class="mono">\${{ plan.price }}/mo</span>
                </div>
                <p class="small muted" style="margin: 0.2rem 0 0.5rem">{{ plan.tagline }}</p>
                <ul class="checks">
                  @for (feature of plan.features; track feature) {
                    <li>{{ feature }}</li>
                  }
                </ul>
              </div>
            }
          </div>
        }
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>resource(): params drive the loader</h2>
            <p class="sub">
              Selecting a customer changes the <code>params</code> signal, which automatically
              restarts the loader with a 900 ms simulated latency. Enable the failure switch to see
              the error state.
            </p>
          </div>
          <span class="pill info">{{ customer.status() }}</span>
        </div>

        <div class="row" style="margin-bottom: 0.75rem">
          @for (option of customers; track option.id) {
            <button
              type="button"
              class="btn small"
              [class.secondary]="selectedCustomer() !== option.id"
              (click)="selectedCustomer.set(option.id)"
            >
              {{ option.name }}
            </button>
          }
          <button type="button" class="btn ghost small" (click)="customer.reload()">Retry</button>
        </div>

        <label class="row small muted" style="gap: 0.4rem; margin-bottom: 0.8rem">
          <input
            type="checkbox"
            [checked]="simulateFailure()"
            (change)="simulateFailure.set($any($event.target).checked)"
          />
          Simulate a 503 error
        </label>

        @if (customer.isLoading()) {
          <div class="demo">
            <div class="skeleton-line"></div>
            <div class="skeleton-line short"></div>
            <p class="small muted" style="margin: 0.5rem 0 0">Loading customer…</p>
          </div>
        } @else if (customer.error()) {
          <div class="callout warn">
            <strong>Loader failed:</strong> {{ errorMessage() }}
          </div>
        } @else if (customer.hasValue()) {
          <div class="demo">
            <p class="demo-label">Loaded value</p>
            @let user = customer.value();
            <div class="customer-grid">
              <div><span>Name</span><strong>{{ user.name }}</strong></div>
              <div><span>Email</span><strong>{{ user.email }}</strong></div>
              <div><span>Plan</span><strong>{{ user.plan }}</strong></div>
              <div><span>Customer since</span><strong>{{ user.customerSince }}</strong></div>
            </div>
          </div>
        }
      </section>

      <section class="card">
        <h2>The code difference</h2>
        <p class="sub">
          Angular 17 meant subscribing, unsubscribing and maintaining loading/error booleans by
          hand. Resources model all of it as signals.
        </p>
        <app-code-tabs [v17]="v17Code" [v22]="v22Code" />
      </section>

      <div class="grid three">
        <div class="callout success">
          <strong>params</strong><br />A reactive computation. Change a signal it reads and the
          loader restarts.
        </div>
        <div class="callout success">
          <strong>abortSignal</strong><br />Pass it to <code>fetch</code> so stale requests cancel
          automatically.
        </div>
        <div class="callout success">
          <strong>reload()</strong><br />Re-runs the loader while keeping the previous value visible
          during <code>reloading</code>.
        </div>
      </div>
    </div>
  `,
  styles: `
    .plan {
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--surface);
      padding: 0.8rem;
    }

    .plan .checks li {
      font-size: 0.76rem;
      margin-bottom: 0.2rem;
    }

    .customer-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.6rem;
    }

    .customer-grid > div {
      display: flex;
      flex-direction: column;
    }

    .customer-grid span {
      color: var(--faint);
      font-size: 0.68rem;
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }

    .customer-grid strong {
      font-size: 0.9rem;
    }

    .skeleton-line {
      height: 12px;
      border-radius: 4px;
      margin-bottom: 0.4rem;
      background: linear-gradient(90deg, var(--surface-2), var(--surface-3), var(--surface-2));
      background-size: 200% 100%;
      animation: pulse 1.2s infinite;
    }

    .skeleton-line.short {
      width: 55%;
    }

    @keyframes pulse {
      from { background-position: 200% 0; }
      to { background-position: -200% 0; }
    }
  `,
})
export class ResourcesPage {
  protected readonly customers: Customer[] = [
    { id: 'c-101', name: 'Ava Patel', email: 'ava@example.com', plan: 'Scale', customerSince: 2021 },
    { id: 'c-102', name: 'Liam Chen', email: 'liam@example.com', plan: 'Growth', customerSince: 2023 },
    { id: 'c-103', name: 'Noah Silva', email: 'noah@example.com', plan: 'Starter', customerSince: 2025 },
  ];

  protected readonly selectedCustomer = signal('c-101');
  protected readonly simulateFailure = signal(false);

  protected readonly plans = httpResource<Plan[]>(() => 'data/plans.json', {
    defaultValue: [],
  });

  protected readonly customer = resource({
    params: () => ({
      id: this.selectedCustomer(),
      fail: this.simulateFailure(),
    }),
    loader: async ({ params, abortSignal }) => {
      await delay(900, abortSignal);
      if (params.fail) {
        throw new Error('503 Service Unavailable — simulated by the demo');
      }
      const found = this.customers.find((entry) => entry.id === params.id);
      if (!found) {
        throw new Error('Customer not found');
      }
      return found;
    },
  });

  protected errorMessage(): string {
    const error = this.customer.error();
    return error instanceof Error ? error.message : 'Unknown error';
  }

  protected readonly v17Code = `// Angular 17: HttpClient + manual flags
export class CustomerList implements OnInit, OnDestroy {
  customers: Customer[] = [];
  loading = false;
  error?: string;
  private sub?: Subscription;

  constructor(private http: HttpClient) {}

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading = true;
    this.error = undefined;
    this.sub?.unsubscribe();
    this.sub = this.http.get<Customer[]>('/api/customers')
      .subscribe({
        next: (data) => {
          this.customers = data;
          this.loading = false;
        },
        error: (err) => {
          this.error = err.message;
          this.loading = false;
        },
      });
  }

  ngOnDestroy() {
    this.sub?.unsubscribe();
  }
}`;

  protected readonly v22Code = `// Angular 22: httpResource + resource
readonly customers =
  httpResource<Customer[]>(() => '/api/customers', {
    defaultValue: [],
  });

// Template
// @if (customers.isLoading()) { <spinner /> }
// @for (c of customers.value(); track c.id) { ... }

// Any async operation with reactive params
readonly selectedId = signal('c-101');

readonly customer = resource({
  params: () => ({ id: this.selectedId() }),
  loader: async ({ params, abortSignal }) => {
    const res = await fetch(
      \`/api/customers/\${params.id}\`,
      { signal: abortSignal },
    );
    if (!res.ok) throw new Error('Request failed');
    return (await res.json()) as Customer;
  },
});

// customer.value(), customer.isLoading(),
// customer.error(), customer.status(), customer.reload()`;
}
