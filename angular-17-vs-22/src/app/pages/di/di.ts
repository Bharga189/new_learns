import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CodeTabsComponent } from '../../shared/code-tabs';
import { AuthDemoService } from './auth-demo.service';

@Component({
  selector: 'app-di-page',
  imports: [CodeTabsComponent, RouterLink],
  template: `
    <header class="page-head">
      <p class="eyebrow">Standalone & DI · standalone default in v19</p>
      <h1>No NgModule, no constructor boilerplate</h1>
      <p class="lead">
        Angular 17 still defaulted to NgModules, though standalone APIs were available. From v19,
        components are standalone by default. <code>inject()</code> replaces constructor parameters,
        and guards and interceptors are plain functions instead of injectable classes.
      </p>
    </header>

    <div class="stack">
      @if (denied) {
        <div class="callout warn">
          <strong>Blocked by authGuard.</strong> The guard returned a
          <code>UrlTree</code> redirect because you were signed out.
        </div>
      }

      <section class="card">
        <div class="card-head">
          <div>
            <h2>inject() + functional guard</h2>
            <p class="sub">
              Sign in, then open the protected route. Sign out and repeat to watch the guard redirect
              you back here.
            </p>
          </div>
          <span class="pill" [class.ok]="auth.isLoggedIn()">
            {{ auth.isLoggedIn() ? 'signed in' : 'signed out' }}
          </span>
        </div>

        <div class="row">
          <button type="button" class="btn" (click)="auth.toggle()">
            {{ auth.isLoggedIn() ? 'Sign out' : 'Sign in as demo user' }}
          </button>
          <a class="btn secondary" routerLink="/protected">Open /protected →</a>
        </div>

        <div class="demo" style="margin-top: 1rem">
          <p class="demo-label">Activity log (service injected with inject())</p>
          <ul class="log">
            @for (entry of auth.activity(); track entry.id) {
              <li>{{ entry.text }}</li>
            } @empty {
              <li class="empty">No activity yet.</li>
            }
          </ul>
        </div>
      </section>

      <section class="card">
        <h2>The code difference</h2>
        <p class="sub">
          Bootstrapping, dependency lookup, guards and interceptors all became functions. The old
          forms still work, but new code rarely needs them.
        </p>
        <app-code-tabs [v17]="v17Code" [v22]="v22Code" />
      </section>

      <div class="grid two">
        <section class="card">
          <h3>What replaced what</h3>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Angular 17 habit</th>
                  <th>Angular 22 idiom</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><code>NgModule</code> declarations</td>
                  <td>Standalone <code>imports</code> array</td>
                </tr>
                <tr>
                  <td><code>constructor(private http: HttpClient)</code></td>
                  <td><code>inject(HttpClient)</code></td>
                </tr>
                <tr>
                  <td><code>&#64;Injectable</code> guard class</td>
                  <td><code>CanActivateFn</code> function</td>
                </tr>
                <tr>
                  <td><code>HTTP_INTERCEPTORS</code> token</td>
                  <td><code>withInterceptors([...])</code></td>
                </tr>
                <tr>
                  <td><code>&#64;Input()</code> / <code>&#64;Output()</code></td>
                  <td><code>input()</code> / <code>output()</code> / <code>model()</code></td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section class="card">
          <h3>Signal-based component APIs</h3>
          <ul class="checks">
            <li><code>input()</code> and <code>input.required()</code> (v17.1 preview, v19 stable)</li>
            <li><code>output()</code> instead of <code>EventEmitter</code></li>
            <li><code>model()</code> for two-way bindings</li>
            <li><code>viewChild()</code> / <code>contentChild()</code> signal queries</li>
            <li>No decorators, no lifecycle hook needed for input changes</li>
          </ul>
          <div class="callout" style="margin-top: 0.8rem">
            <strong>Still true:</strong> services remain the default place for shared state — the
            difference is that the service exposes signals instead of subjects.
          </div>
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
      gap: 0.25rem;
      min-height: 4rem;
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
export class DiPage {
  protected readonly auth = inject(AuthDemoService);
  protected readonly denied = inject(ActivatedRoute).snapshot.queryParamMap.has('denied');

  protected readonly v17Code = `// Angular 17: NgModule + constructor injection
@NgModule({
  declarations: [AppComponent, DashboardComponent],
  imports: [BrowserModule, HttpClientModule],
  bootstrap: [AppComponent],
})
export class AppModule {}

@Component({ selector: 'app-dashboard' })
export class DashboardComponent {
  constructor(
    private http: HttpClient,
    private auth: AuthService,
  ) {}
}

// Class-based guard
@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  constructor(private auth: AuthService, private router: Router) {}
  canActivate() {
    return this.auth.isLoggedIn()
      || this.router.createUrlTree(['/login']);
  }
}`;

  protected readonly v22Code = `// Angular 22: bootstrapApplication + inject()
bootstrapApplication(App, {
  providers: [
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor])),
  ],
});

export class DashboardComponent {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
}

// Functional guard
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.isLoggedIn()
    || router.createUrlTree(['/login']);
};

// Route
{
  path: 'protected',
  canActivate: [authGuard],
  loadComponent: () =>
    import('./protected').then(m => m.ProtectedPage),
}`;
}
