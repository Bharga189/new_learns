import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-login',
  standalone: false,
  template: `
    <div class="auth-shell">
      <section class="pitch">
        <div class="brand">🛡️ SafeGuard</div>
        <h1>Insurance operations, beautifully connected.</h1>
        <p>Manage policies, claims, customers and payments from one modular workspace. Each area is independently deployable.</p>
        <ul>
          <li>✅ End-to-end policy lifecycle</li>
          <li>✅ Claim review workflow</li>
          <li>✅ Customer 360 view</li>
          <li>✅ Payments &amp; receipts</li>
        </ul>
        <div class="badge-row">
          <span>Module Federation ready</span>
          <span>Role-based access</span>
        </div>
      </section>

      <section class="login-panel">
        <div class="login-card">
          <h2>Welcome back</h2>
          <p class="muted">Sign in to continue to your workspace.</p>

          <form [formGroup]="form" (ngSubmit)="submit()" class="stack">
            <app-form-field label="Email" for="email" [error]="errorFor('email')">
              <input id="email" type="email" formControlName="email" autocomplete="username" placeholder="you@company.com" />
            </app-form-field>

            <app-form-field label="Password" for="password" [error]="errorFor('password')">
              <input id="password" type="password" formControlName="password" autocomplete="current-password" placeholder="••••••••" />
            </app-form-field>

            <div class="alert error" *ngIf="error">{{ error }}</div>

            <app-button type="submit" [loading]="loading">Sign in</app-button>
          </form>

          <div class="demo">
            <p class="small muted">Demo accounts (click to fill):</p>
            <div class="demo-grid">
              <button type="button" *ngFor="let account of demoAccounts" (click)="fill(account)">
                <strong>{{ account.role }}</strong>
                <small>{{ account.email }}</small>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .auth-shell { min-height: 100vh; display: grid; grid-template-columns: 1.1fr 1fr; }
    .pitch {
      background: linear-gradient(145deg, #1e3a8a, #1d4ed8 55%, #0e7490);
      color: #fff; padding: clamp(2rem, 6vw, 5rem); display: flex; flex-direction: column; justify-content: center;
    }
    .brand { font-weight: 800; font-size: 1.15rem; margin-bottom: 2.5rem; }
    .pitch h1 { font-size: clamp(1.8rem, 3.1vw, 2.8rem); margin: 0 0 1rem; }
    .pitch p { color: rgba(255,255,255,.82); max-width: 32rem; font-size: 1.02rem; }
    .pitch ul { list-style: none; padding: 0; display: grid; gap: .6rem; margin: 1.5rem 0; color: rgba(255,255,255,.92); }
    .badge-row { display: flex; gap: .5rem; flex-wrap: wrap; margin-top: 1rem; }
    .badge-row span { font-size: .72rem; padding: .32rem .6rem; border-radius: 999px; background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.25); }
    .login-panel { display: grid; place-items: center; padding: 2rem 1.25rem; background: var(--bg); }
    .login-card { width: min(420px, 100%); background: var(--surface); border: 1px solid var(--border); border-radius: 16px; padding: 1.75rem; box-shadow: var(--shadow); }
    .login-card h2 { margin: 0 0 .25rem; }
    .demo { margin-top: 1.25rem; border-top: 1px solid var(--border); padding-top: 1rem; }
    .demo-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: .4rem; }
    .demo-grid button { border: 1px solid var(--border); background: var(--surface-2); border-radius: 8px; padding: .5rem; cursor: pointer; display: grid; gap: .15rem; text-align: left; }
    .demo-grid button:hover { border-color: var(--brand-500); }
    .demo-grid strong { font-size: .72rem; text-transform: capitalize; }
    .demo-grid small { font-size: .62rem; color: var(--muted); overflow: hidden; text-overflow: ellipsis; }
    @media (max-width: 850px) {
      .auth-shell { grid-template-columns: 1fr; }
      .pitch { padding: 2rem 1.25rem; }
      .pitch ul { display: none; }
    }
  `]
})
export class LoginComponent {
  loading = false;
  error = '';

  readonly demoAccounts = [
    { role: 'admin', email: 'admin@safeguard.io', password: 'admin123' },
    { role: 'agent', email: 'agent@safeguard.io', password: 'agent123' },
    { role: 'customer', email: 'customer@safeguard.io', password: 'customer123' }
  ];

  form: FormGroup;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router,
    private notifications: NotificationService
  ) {
    this.form = this.fb.nonNullable.group({
      email: ['admin@safeguard.io', [Validators.required, Validators.email]],
      password: ['admin123', [Validators.required, Validators.minLength(6)]]
    });
  }

  fill(account: { email: string; password: string }): void {
    this.form.setValue({ email: account.email, password: account.password });
    this.error = '';
  }

  errorFor(control: string): string {
    const c = this.form.get(control);
    if (!c?.touched || !c.errors) return '';
    if (c.errors['required']) return 'This field is required.';
    if (c.errors['email']) return 'Enter a valid email address.';
    if (c.errors['minlength']) return 'Password must be at least 6 characters.';
    return 'Invalid value.';
  }

  submit(): void {
    this.error = '';
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading = true;
    const { email, password } = this.form.getRawValue();
    this.auth.login(email, password).subscribe({
      next: () => {
        this.loading = false;
        this.notifications.success('Signed in successfully.');
        this.router.navigateByUrl('/dashboard');
      },
      error: (err: Error) => {
        this.loading = false;
        this.error = err.message;
      }
    });
  }
}
