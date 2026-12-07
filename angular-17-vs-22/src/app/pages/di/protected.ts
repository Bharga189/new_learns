import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthDemoService } from './auth-demo.service';

@Component({
  selector: 'app-protected-page',
  imports: [RouterLink],
  template: `
    <header class="page-head">
      <p class="eyebrow">Guarded route</p>
      <h1>You passed the functional guard</h1>
      <p class="lead">
        This route is protected by <code>authGuard</code>. The guard was a class in Angular 17;
        here it is a two-line function that uses <code>inject()</code>.
      </p>
    </header>

    <section class="card">
      <span class="pill ok">Access granted</span>
      <p style="margin-top: 0.8rem">
        Only signed-in users reach this page. Try signing out and following the link again — the
        guard will redirect you back with a denial message.
      </p>
      <div class="demo">
        <p class="small muted" style="margin: 0">
          Guard log: {{ auth.activity()[0]?.text ?? 'no activity yet' }}
        </p>
      </div>
      <div class="row" style="margin-top: 1rem">
        <a class="btn secondary" routerLink="/standalone">Back to the DI demo</a>
        <button type="button" class="btn ghost" (click)="auth.toggle()">
          {{ auth.isLoggedIn() ? 'Sign out' : 'Sign in' }}
        </button>
      </div>
    </section>
  `,
})
export class ProtectedPage {
  protected readonly auth = inject(AuthDemoService);
}
