import { HttpClient } from '@angular/common/http';
import { httpResource } from '@angular/common/http';
import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { CodeTabsComponent } from '../../shared/code-tabs';
import { of } from 'rxjs';
import { catchError, retry } from 'rxjs/operators';

interface Plan {
  id: string;
  name: string;
  price: number;
  tagline: string;
  features: string[];
}

@Component({
  selector: 'app-http-page',
  imports: [CodeTabsComponent],
  template: `
    <header class="page-head">
      <p class="eyebrow">Data access · HttpClient and resources</p>
      <h1>Fetching data: subscriptions, signals and resources</h1>
      <p class="lead">
        Angular supports several ways to load server data. The right choice depends on whether you
        need one-shot loading, reactive params, caching, retry or polling.
      </p>
    </header>

    <div class="stack">
      <section class="card">
        <div class="card-head">
          <div>
            <h2>1. Manual HttpClient + subscribe</h2>
            <p class="sub">
              The classic approach: call <code>HttpClient.get</code>, subscribe, and manage loading,
              error and cleanup yourself.
            </p>
          </div>
          <span class="pill">{{ manualLoading() ? 'loading' : manualError() ? 'error' : 'ready' }}</span>
        </div>

        <div class="row" style="margin-bottom: 0.75rem">
          <button type="button" class="btn small" (click)="loadManual()">Load plans</button>
        </div>

        @if (manualLoading()) {
          <div class="demo"><p class="small muted" style="margin: 0">Loading…</p></div>
        } @else if (manualError()) {
          <div class="callout warn"><strong>Error:</strong> {{ manualError() }}</div>
        } @else {
          <div class="demo">
            <p class="small muted" style="margin: 0 0 0.5rem">
              Loaded {{ manualPlans().length }} plans
            </p>
            <ul class="list">
              @for (plan of manualPlans(); track plan.id) {
                <li><span>{{ plan.name }}</span><span class="mono">\${{ plan.price }}/mo</span></li>
              }
            </ul>
          </div>
        }
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>2. HttpClient converted with toSignal</h2>
            <p class="sub">
              Keep RxJS for the request, but expose the result as a signal for template ergonomics.
            </p>
          </div>
          <span class="pill info">{{ toSignalPlans().length }} plans</span>
        </div>

        <div class="demo">
          <ul class="list">
            @for (plan of toSignalPlans(); track plan.id) {
              <li><span>{{ plan.name }}</span><span class="mono">\${{ plan.price }}/mo</span></li>
            } @empty {
              <li class="empty">No plans loaded yet.</li>
            }
          </ul>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>3. httpResource with reactive URL</h2>
            <p class="sub">
              <code>httpResource</code> turns an HTTP request into a resource with value, loading,
              error and status signals. Change the URL signal and it refetches.
            </p>
          </div>
          <span class="pill info">{{ plansResource.status() }}</span>
        </div>

        <div class="row" style="margin-bottom: 0.75rem">
          <button type="button" class="btn small secondary" (click)="toggleFailUrl()">
            {{ failUrl() ? 'Use valid URL' : 'Use missing URL' }}
          </button>
          <button type="button" class="btn small" (click)="plansResource.reload()">Reload</button>
          @if (plansResource.isLoading()) {
            <span class="pill warn">request in flight…</span>
          }
        </div>

        @if (plansResource.error()) {
          <div class="callout warn">
            <strong>HTTP error:</strong> {{ httpErrorMessage() }}
          </div>
        } @else {
          <div class="demo">
            <ul class="list">
              @for (plan of plansResource.value(); track plan.id) {
                <li><span>{{ plan.name }}</span><span class="mono">\${{ plan.price }}/mo</span></li>
              } @empty {
                <li class="empty">No plans.</li>
              }
            </ul>
          </div>
        }
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>4. Search + client-side filtering</h2>
            <p class="sub">
              Load once with <code>httpResource</code>, then derive a filtered list with
              <code>computed</code>. No extra request per keystroke.
            </p>
          </div>
          <span class="pill">{{ filteredPlans().length }} matches</span>
        </div>

        <div class="field">
          <label for="search">Search plans</label>
          <input
            id="search"
            [value]="searchTerm()"
            (input)="searchTerm.set($any($event.target).value)"
            placeholder="Type a plan name..."
          />
        </div>

        <div class="demo">
          <ul class="list">
            @for (plan of filteredPlans(); track plan.id) {
              <li><span>{{ plan.name }}</span><span class="mono">\${{ plan.price }}/mo</span></li>
            } @empty {
              <li class="empty">No matching plans.</li>
            }
          </ul>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>5. Polling with interval + reload</h2>
            <p class="sub">
              Toggle polling to reload the resource every 2 seconds. Useful for dashboards and
              status pages, but should be stopped when not needed.
            </p>
          </div>
          <span class="pill">{{ polling() ? 'polling' : 'stopped' }}</span>
        </div>

        <div class="row" style="margin-bottom: 0.75rem">
          <button type="button" class="btn small" (click)="polling.set(!polling())">
            {{ polling() ? 'Stop polling' : 'Start polling' }}
          </button>
          <span class="small muted">Reloads: {{ pollCount() }}</span>
        </div>
      </section>

      <section class="card">
        <h2>The code difference</h2>
        <p class="sub">
          Angular 17 required subscriptions, unsubscribe and manual flags. Modern data access
          models loading as signals.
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
                <th>Best for</th>
                <th>Pros</th>
                <th>Limitations</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>HttpClient + subscribe</td>
                <td>Legacy code, complex RxJS flows</td>
                <td>Full control, composable operators</td>
                <td>Manual cleanup, loading/error boilerplate</td>
              </tr>
              <tr>
                <td>HttpClient + toSignal</td>
                <td>Gradual migration, RxJS-heavy code</td>
                <td>Signal template ergonomics, less boilerplate</td>
                <td>Still need loading/error handling</td>
              </tr>
              <tr>
                <td>httpResource</td>
                <td>Declarative HTTP in components</td>
                <td>Loading/error/status signals, reactive URL</td>
                <td>HTTP only; experimental/evolving APIs</td>
              </tr>
              <tr>
                <td>resource()</td>
                <td>Any async operation</td>
                <td>Params, abort signals, reload, retry-friendly</td>
                <td>More setup; not HTTP-specific</td>
              </tr>
              <tr>
                <td>Custom service wrapper</td>
                <td>Shared/cached data across components</td>
                <td>Centralized cache, retry, auth headers</td>
                <td>Indirection; lifetime management</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <div class="grid two">
        <section class="card">
          <h3>Recommended defaults</h3>
          <ul class="checks">
            <li>Use <code>httpResource</code> for straightforward component HTTP reads.</li>
            <li>Use <code>resource()</code> when params drive async work or cancellation matters.</li>
            <li>Use a service wrapper for shared cache, retries or auth.</li>
            <li>Use <code>toSignal</code> to bridge existing RxJS code.</li>
          </ul>
        </section>

        <section class="card">
          <h3>Anti-patterns</h3>
          <ul class="checks">
            <li>Do not subscribe without unsubscribing in long-lived components.</li>
            <li>Do not store loading flags manually when a resource can provide them.</li>
            <li>Do not poll without stopping when the view is inactive.</li>
            <li>Do not fetch the same data repeatedly when a shared cache fits.</li>
          </ul>
        </section>
      </div>
    </div>
  `,
  styles: ``,
})
export class HttpPage implements OnDestroy {
  private readonly http = inject(HttpClient);

  protected readonly manualPlans = signal<Plan[]>([]);
  protected readonly manualLoading = signal(false);
  protected readonly manualError = signal<string | null>(null);

  protected readonly toSignalPlans = toSignal(
    this.http.get<Plan[]>('data/plans.json').pipe(catchError(() => of([]))),
    { initialValue: [] as Plan[] },
  );

  protected readonly failUrl = signal(false);
  protected readonly plansResource = httpResource<Plan[]>(
    () => (this.failUrl() ? 'data/does-not-exist.json' : 'data/plans.json'),
    { defaultValue: [] },
  );

  protected readonly searchTerm = signal('');
  protected readonly filteredPlans = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const plans = this.plansResource.value() ?? [];
    if (!query) return plans;
    return plans.filter((plan) => plan.name.toLowerCase().includes(query));
  });

  protected readonly polling = signal(false);
  protected readonly pollCount = signal(0);

  private pollHandle: ReturnType<typeof setInterval> | null = null;

  constructor() {
    // React to polling toggle.
    // eslint-disable-next-line no-unused-expressions
    toObservable(this.polling).subscribe((enabled) => {
      if (this.pollHandle) {
        clearInterval(this.pollHandle);
        this.pollHandle = null;
      }
      if (enabled) {
        this.pollHandle = setInterval(() => {
          this.pollCount.update((value) => value + 1);
          this.plansResource.reload();
        }, 2000);
      }
    });
  }

  ngOnDestroy(): void {
    if (this.pollHandle) {
      clearInterval(this.pollHandle);
    }
  }

  protected loadManual(): void {
    this.manualLoading.set(true);
    this.manualError.set(null);
    this.http
      .get<Plan[]>('data/plans.json')
      .pipe(retry(1), catchError((error: unknown) => {
        const message = error instanceof Error ? error.message : 'Request failed';
        this.manualError.set(message);
        this.manualLoading.set(false);
        return of([] as Plan[]);
      }))
      .subscribe((plans) => {
        this.manualPlans.set(plans);
        this.manualLoading.set(false);
      });
  }

  protected toggleFailUrl(): void {
    this.failUrl.update((value) => !value);
  }

  protected httpErrorMessage(): string {
    const error = this.plansResource.error();
    return error instanceof Error ? error.message : 'Request failed';
  }

  protected readonly v17Code = `// Angular 17: HttpClient + subscribe + flags
export class PlansComponent implements OnInit, OnDestroy {
  plans: Plan[] = [];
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
    this.sub = this.http.get<Plan[]>('/api/plans').subscribe({
      next: (data) => {
        this.plans = data;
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

  protected readonly v22Code = `// Angular 22: httpResource + toSignal
readonly plans = httpResource<Plan[]>(() => '/api/plans', {
  defaultValue: [],
});

// Template
// @if (plans.isLoading()) { <spinner /> }
// @for (p of plans.value(); track p.id) { ... }

// RxJS to signal
readonly plansSignal = toSignal(
  this.http.get<Plan[]>('/api/plans'),
  { initialValue: [] },
);

// Reactive params
readonly query = signal('');
readonly filtered = computed(() =>
  this.plans.value().filter(p =>
    p.name.toLowerCase().includes(this.query().toLowerCase()),
  ),
);`;
}
