import { Component, inject, input } from '@angular/core';
import { ActivatedRoute, CanActivateFn, ResolveFn, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CodeTabsComponent } from '../../shared/code-tabs';

export const demoGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  return route.queryParamMap.get('allow') === '1'
    ? true
    : router.createUrlTree(['/routing']);
};

export const demoResolver: ResolveFn<{ id: string; loadedAt: string }> = async (route) => {
  await new Promise((resolve) => setTimeout(resolve, 700));
  return {
    id: route.paramMap.get('id') ?? 'overview',
    loadedAt: new Date().toLocaleTimeString(),
  };
};

@Component({
  selector: 'app-routing-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="page-head">
      <p class="eyebrow">Router · navigation and data</p>
      <h1>Routing approaches and real-time examples</h1>
      <p class="lead">
        Angular routing can be declarative in templates, programmatic in components, param-driven,
        guarded, resolved and nested. This shell renders child routes below.
      </p>
    </header>

    <div class="row" style="margin-bottom: 1rem; flex-wrap: wrap">
      <a class="btn small secondary" routerLink="/routing" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Overview</a>
      <a class="btn small secondary" routerLink="/routing/detail/42" routerLinkActive="active">Detail 42</a>
      <a class="btn small secondary" routerLink="/routing/detail/7" routerLinkActive="active">Detail 7</a>
      <a class="btn small secondary" routerLink="/routing/query" [queryParams]="{ q: 'angular' }" routerLinkActive="active">Query</a>
      <a class="btn small secondary" routerLink="/routing/guarded" [queryParams]="{ allow: '1' }" routerLinkActive="active">Guarded (allowed)</a>
      <a class="btn small secondary" routerLink="/routing/guarded" routerLinkActive="active">Guarded (blocked)</a>
      <a class="btn small secondary" routerLink="/routing/resolved" routerLinkActive="active">Resolved</a>
    </div>

    <router-outlet />
  `,
  styles: ``,
})
export class RoutingShellPage {}

@Component({
  selector: 'app-routing-overview',
  imports: [CodeTabsComponent, RouterLink],
  template: `
    <div class="stack">
      <section class="card">
        <div class="card-head">
          <div>
            <h2>1. Declarative navigation</h2>
            <p class="sub">
              <code>routerLink</code> and <code>routerLinkActive</code> keep navigation declarative and
              accessible.
            </p>
          </div>
          <span class="pill info">template</span>
        </div>
        <div class="demo">
          <a class="btn small" routerLink="/routing/detail/99">Open detail 99</a>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>2. Programmatic navigation</h2>
            <p class="sub">
              Use <code>Router.navigate</code> for flows driven by code, such as after a successful submit.
            </p>
          </div>
          <span class="pill">code</span>
        </div>
        <div class="row">
          <button type="button" class="btn small" (click)="goDetail(123)">Navigate to detail 123</button>
          <button type="button" class="btn small secondary" (click)="goQuery('signals')">Set query q=signals</button>
        </div>
      </section>

      <section class="card">
        <h2>The code difference</h2>
        <p class="sub">
          Routing APIs are largely stable; modern Angular prefers functional guards/resolvers and
          component input binding for params.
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
                <td>routerLink</td>
                <td>Menus, cards, links</td>
                <td>Declarative, accessible, active state</td>
                <td>Less dynamic than code navigation</td>
              </tr>
              <tr>
                <td>Router.navigate</td>
                <td>Post-action flows</td>
                <td>Full control, can pass state</td>
                <td>Imperative; harder to trace</td>
              </tr>
              <tr>
                <td>Route params</td>
                <td>Entity detail pages</td>
                <td>Bookmarkable, shareable URLs</td>
                <td>Requires validation and not-found handling</td>
              </tr>
              <tr>
                <td>Query params</td>
                <td>Filters, search, pagination</td>
                <td>Optional, composable state</td>
                <td>Can clutter URLs; needs parsing</td>
              </tr>
              <tr>
                <td>Guards</td>
                <td>Auth, feature flags, dirty checks</td>
                <td>Centralized access control</td>
                <td>Can hide navigation failures if misused</td>
              </tr>
              <tr>
                <td>Resolvers</td>
                <td>Prefetching route data</td>
                <td>Data ready before render</td>
                <td>Delays navigation; can duplicate caching</td>
              </tr>
              <tr>
                <td>Nested routes</td>
                <td>Feature shells and tabs</td>
                <td>Shared layout, lazy loading</td>
                <td>More route configuration</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <div class="grid two">
        <section class="card">
          <h3>Recommended defaults</h3>
          <ul class="checks">
            <li>Use lazy-loaded routes for feature areas.</li>
            <li>Use component input binding for params/query/data.</li>
            <li>Use functional guards and resolvers.</li>
            <li>Keep URLs bookmarkable for shareable state.</li>
          </ul>
        </section>

        <section class="card">
          <h3>Anti-patterns</h3>
          <ul class="checks">
            <li>Do not put large state in route params.</li>
            <li>Do not block navigation with slow resolvers unnecessarily.</li>
            <li>Do not use guards for data loading.</li>
            <li>Do not mutate route params in place; navigate instead.</li>
          </ul>
        </section>
      </div>
    </div>
  `,
  styles: ``,
})
export class RoutingOverviewPage {
  private readonly router = inject(Router);

  protected goDetail(id: number): void {
    this.router.navigate(['/routing', 'detail', id]);
  }

  protected goQuery(value: string): void {
    this.router.navigate(['/routing', 'query'], { queryParams: { q: value } });
  }

  protected readonly v17Code = `// Angular 17: class-based guard/resolver
@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  canActivate(route: ActivatedRouteSnapshot) {
    return inject(AuthService).isLoggedIn()
      || this.router.createUrlTree(['/login']);
  }
}

// Route
{
  path: 'admin',
  canActivate: [AuthGuard],
  resolve: { user: UserResolver },
  loadChildren: () => import('./admin/admin.module').then(m => m.AdminModule),
}`;

  protected readonly v22Code = `// Angular 22: functional guard/resolver + lazy component
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.isLoggedIn() || router.createUrlTree(['/login']);
};

export const userResolver: ResolveFn<User> = (route) => {
  const api = inject(UserApi);
  return api.load(route.paramMap.get('id')!);
};

// Route
{
  path: 'admin',
  canActivate: [authGuard],
  resolve: { user: userResolver },
  loadComponent: () => import('./admin').then(m => m.AdminPage),
}

// Component input binding (withComponentInputBinding)
export class DetailPage {
  readonly id = input.required<string>(); // from /detail/:id
  readonly q = input<string>();           // from ?q=
  readonly data = input<unknown>();       // from resolve
}`;
}

@Component({
  selector: 'app-routing-detail',
  imports: [RouterLink],
  template: `
    <section class="card">
      <div class="card-head">
        <div>
          <h2>Route params: detail/:id</h2>
          <p class="sub">
            The <code>id</code> route parameter is bound directly to the component input.
          </p>
        </div>
        <span class="pill info">id = {{ id() ?? 'none' }}</span>
      </div>

      <div class="row">
        <a class="btn small secondary" [routerLink]="['/routing', 'detail', 1]">id 1</a>
        <a class="btn small secondary" [routerLink]="['/routing', 'detail', 2]">id 2</a>
        <a class="btn small secondary" [routerLink]="['/routing', 'detail', 3]">id 3</a>
      </div>

      <div class="demo" style="margin-top: 0.75rem">
        <p class="small muted" style="margin: 0">
          Current id: <strong style="color: var(--text)">{{ id() ?? 'none' }}</strong>
        </p>
      </div>
    </section>
  `,
  styles: ``,
})
export class RoutingDetailPage {
  readonly id = input<string>();
}

@Component({
  selector: 'app-routing-query',
  imports: [],
  template: `
    <section class="card">
      <div class="card-head">
        <div>
          <h2>Query params: ?q=...</h2>
          <p class="sub">
            Query parameters are bound to inputs and are ideal for filters and search.
          </p>
        </div>
        <span class="pill info">q = {{ q() ?? 'empty' }}</span>
      </div>

      <div class="row">
        <button type="button" class="btn small" (click)="setQ('angular')">q=angular</button>
        <button type="button" class="btn small secondary" (click)="setQ('signals')">q=signals</button>
        <button type="button" class="btn small ghost" (click)="clearQ()">clear q</button>
      </div>
    </section>
  `,
  styles: ``,
})
export class RoutingQueryPage {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly q = input<string>();

  protected setQ(value: string): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: value },
      queryParamsHandling: 'merge',
    });
  }

  protected clearQ(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: null },
      queryParamsHandling: 'merge',
    });
  }
}

@Component({
  selector: 'app-routing-guarded',
  template: `
    <section class="card">
      <div class="card-head">
        <div>
          <h2>Guarded route</h2>
          <p class="sub">
            This route only activates when <code>?allow=1</code> is present. Otherwise the guard
            redirects to the routing overview.
          </p>
        </div>
        <span class="pill ok">allowed</span>
      </div>
      <div class="demo">
        <p class="small muted" style="margin: 0">
          You reached the guarded page. Try the blocked link in the shell to see the redirect.
        </p>
      </div>
    </section>
  `,
  styles: ``,
})
export class RoutingGuardedPage {}

@Component({
  selector: 'app-routing-resolved',
  template: `
    <section class="card">
      <div class="card-head">
        <div>
          <h2>Resolved route data</h2>
          <p class="sub">
            The resolver waits 700 ms before activating this route. The resolved object is bound to
            the <code>data</code> input.
          </p>
        </div>
        <span class="pill info">{{ data()?.loadedAt ?? 'loading...' }}</span>
      </div>
      <div class="demo">
        <p class="small muted" style="margin: 0">
          Resolved id: <strong style="color: var(--text)">{{ data()?.id ?? 'none' }}</strong>
        </p>
        <p class="small muted" style="margin: 0.35rem 0 0">
          Loaded at: <strong style="color: var(--text)">{{ data()?.loadedAt ?? 'pending' }}</strong>
        </p>
      </div>
    </section>
  `,
  styles: ``,
})
export class RoutingResolvedPage {
  readonly data = input<{ id: string; loadedAt: string } | undefined>();
}
