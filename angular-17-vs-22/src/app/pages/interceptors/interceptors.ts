import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { CodeTabsComponent } from '../../shared/code-tabs';
import {
  InterceptorDemoService,
  InterceptorLogEntry,
} from '../../core/interceptors/interceptor-demo.service';

interface Plan {
  id: string;
  name: string;
  price: number;
}

@Component({
  selector: 'app-interceptors-page',
  imports: [CodeTabsComponent],
  template: `
    <header class="page-head">
      <p class="eyebrow">HTTP pipeline · interceptors</p>
      <h1>Custom interceptors: transform, observe and retry requests</h1>
      <p class="lead">
        Interceptors sit between <code>HttpClient</code> and the network. They can add headers,
        log timing, retry failures, cache responses and normalize errors without changing call sites.
      </p>
    </header>

    <div class="stack">
      <section class="card">
        <div class="card-head">
          <div>
            <h2>1. Toggle interceptor behavior</h2>
            <p class="sub">
              These flags are read by functional interceptors at request time, so you can experiment
              without reconfiguring the app.
            </p>
          </div>
          <span class="pill">{{ demo.logs().length }} log entries</span>
        </div>

        <div class="grid two">
          <label class="row small" style="gap: 0.5rem">
            <input type="checkbox" [checked]="demo.authEnabled()" (change)="demo.authEnabled.set($any($event.target).checked)" />
            Auth interceptor (add Bearer token)
          </label>
          <label class="row small" style="gap: 0.5rem">
            <input type="checkbox" [checked]="demo.loggingEnabled()" (change)="demo.loggingEnabled.set($any($event.target).checked)" />
            Logging interceptor (timing + status)
          </label>
          <label class="row small" style="gap: 0.5rem">
            <input type="checkbox" [checked]="demo.retryEnabled()" (change)="demo.retryEnabled.set($any($event.target).checked)" />
            Retry interceptor (retry once)
          </label>
          <label class="row small" style="gap: 0.5rem">
            <input type="checkbox" [checked]="demo.cacheEnabled()" (change)="demo.cacheEnabled.set($any($event.target).checked)" />
            Cache interceptor (cache plans GET)
          </label>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>2. Make requests and inspect the pipeline</h2>
            <p class="sub">
              Fetch the local plans file or a missing URL. Watch the log to see which interceptors ran.
            </p>
          </div>
          <span class="pill info">{{ loading() ? 'loading' : 'ready' }}</span>
        </div>

        <div class="row" style="margin-bottom: 0.75rem">
          <button type="button" class="btn small" (click)="fetchPlans()">Fetch plans</button>
          <button type="button" class="btn small secondary" (click)="fetchMissing()">Fetch missing URL</button>
          <button type="button" class="btn small ghost" (click)="demo.clearLogs()">Clear logs</button>
          <button type="button" class="btn small ghost" (click)="demo.clearCache()">Clear cache</button>
        </div>

        @if (loading()) {
          <div class="demo"><p class="small muted" style="margin: 0">Request in flight…</p></div>
        } @else if (error()) {
          <div class="callout warn"><strong>Error:</strong> {{ error() }}</div>
        } @else if (plans().length) {
          <div class="demo">
            <p class="small muted" style="margin: 0 0 0.5rem">Returned {{ plans().length }} plans</p>
            <ul class="list">
              @for (plan of plans(); track plan.id) {
                <li><span>{{ plan.name }}</span><span class="mono">\${{ plan.price }}/mo</span></li>
              }
            </ul>
          </div>
        }

        <div class="demo" style="margin-top: 0.75rem">
          <p class="demo-label">
            Cache: {{ demo.cachedCount() }} cached · {{ demo.cacheHit() ? 'last request was cache hit' : 'last request hit network' }}
          </p>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>3. Interceptor log</h2>
            <p class="sub">
              Newest first. Shows request, response, cache and error events produced by the pipeline.
            </p>
          </div>
          <button type="button" class="btn small ghost" (click)="demo.clearLogs()">Clear</button>
        </div>

        <ul class="log">
          @for (entry of demo.logs(); track entry.id) {
            <li>
              <span class="muted small">{{ entry.at }}</span>
              <strong style="color: var(--text)">{{ entry.phase }}</strong>
              {{ entry.message }}
            </li>
          } @empty {
            <li class="empty">No interceptor activity yet.</li>
          }
        </ul>
      </section>

      <section class="card">
        <h2>The code difference</h2>
        <p class="sub">
          Angular moved from class-based interceptors registered with a multi-provider to functional
          interceptors passed to <code>withInterceptors</code>.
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
                <td>Functional interceptor</td>
                <td>New Angular code</td>
                <td>Simple, tree-shakable, uses inject()</td>
                <td>Runs for every HttpClient request</td>
              </tr>
              <tr>
                <td>Class-based interceptor</td>
                <td>Legacy Angular apps</td>
                <td>Familiar DI class pattern</td>
                <td>More boilerplate, multi-provider registration</td>
              </tr>
              <tr>
                <td>Auth header interceptor</td>
                <td>Attaching tokens/tenant headers</td>
                <td>Centralized, no call-site changes</td>
                <td>Must handle token refresh and 401 separately</td>
              </tr>
              <tr>
                <td>Retry interceptor</td>
                <td>Transient network failures</td>
                <td>Improves resilience</td>
                <td>Can amplify load; not for 4xx validation errors</td>
              </tr>
              <tr>
                <td>Cache interceptor</td>
                <td>Repeated identical GETs</td>
                <td>Reduces network traffic</td>
                <td>Stale data; invalidation complexity</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <div class="grid two">
        <section class="card">
          <h3>Recommended defaults</h3>
          <ul class="checks">
            <li>Prefer functional interceptors in new code.</li>
            <li>Keep interceptors small and side-effect aware.</li>
            <li>Order interceptors deliberately: cache early, logging outermost.</li>
            <li>Use interceptors for cross-cutting concerns, not business logic.</li>
          </ul>
        </section>

        <section class="card">
          <h3>Anti-patterns</h3>
          <ul class="checks">
            <li>Do not perform heavy computation in an interceptor.</li>
            <li>Do not retry non-idempotent mutations blindly.</li>
            <li>Do not cache authenticated responses without user scoping.</li>
            <li>Do not hide errors that callers need to handle.</li>
          </ul>
        </section>
      </div>
    </div>
  `,
  styles: `
    .log {
      list-style: none;
      margin: 0.4rem 0 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      min-height: 4rem;
      max-height: 260px;
      overflow: auto;
    }

    .log li {
      font-family: var(--mono);
      font-size: 0.76rem;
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
export class InterceptorsPage {
  private readonly http = inject(HttpClient);
  protected readonly demo = inject(InterceptorDemoService);

  protected readonly plans = signal<Plan[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected fetchPlans(): void {
    this.loading.set(true);
    this.error.set(null);
    this.http.get<Plan[]>('data/plans.json').subscribe({
      next: (plans) => {
        this.plans.set(plans);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(error instanceof Error ? error.message : 'Request failed');
        this.loading.set(false);
      },
    });
  }

  protected fetchMissing(): void {
    this.loading.set(true);
    this.error.set(null);
    this.http.get<unknown>('data/does-not-exist.json').subscribe({
      next: () => {
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(error instanceof Error ? error.message : 'Request failed');
        this.loading.set(false);
      },
    });
  }

  protected readonly v17Code = `// Angular 17: class-based interceptor
@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<any>, next: HttpHandler) {
    const auth = req.clone({
      setHeaders: { Authorization: 'Bearer ' + token },
    });
    return next.handle(auth);
  }
}

// Registration
providers: [
  {
    provide: HTTP_INTERCEPTORS,
    useClass: AuthInterceptor,
    multi: true,
  },
]`;

  protected readonly v22Code = `// Angular 22: functional interceptor
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token();
  if (token) {
    req = req.clone({
      setHeaders: { Authorization: \`Bearer \${token}\` },
    });
  }
  return next(req);
};

// Registration
provideHttpClient(
  withInterceptors([authInterceptor, loggingInterceptor]),
)`;
}
