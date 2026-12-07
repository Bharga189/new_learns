import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { email, form, FormField, FormRoot, required } from '@angular/forms/signals';
import { CodeTabsComponent } from '../../shared/code-tabs';

interface Application {
  fullName: string;
  email: string;
  plan: string;
  newsletter: boolean;
}

@Component({
  selector: 'app-forms-page',
  imports: [CodeTabsComponent, FormField, FormRoot, JsonPipe],
  template: `
    <header class="page-head">
      <p class="eyebrow">Signal Forms · v21 preview → v22 stable</p>
      <h1>Forms that are just signals</h1>
      <p class="lead">
        Signal Forms combine the type safety of reactive forms with the ergonomics of template-driven
        forms. The model is a signal, validation is a schema of functions, and field state is
        reactive — no <code>FormControl</code> trees and no manual subscriptions. Stable since v22.
      </p>
    </header>

    <div class="stack">
      <section class="card">
        <div class="card-head">
          <div>
            <h2>Insurance application</h2>
            <p class="sub">
              Submit with invalid values to reveal validation errors. The JSON panel shows the model
              signal updating on every keystroke.
            </p>
          </div>
          <span class="pill" [class.ok]="profileForm().valid()">
            {{ profileForm().valid() ? 'form valid' : 'form invalid' }}
          </span>
        </div>

        <div class="grid two">
          <form [formRoot]="profileForm">
            <div class="field">
              <label for="fullName">Full name</label>
              <input
                id="fullName"
                [formField]="profileForm.fullName"
                placeholder="Ada Lovelace"
                [class.is-invalid]="
                  profileForm.fullName().touched() && profileForm.fullName().invalid()
                "
              />
              @if (profileForm.fullName().touched() && profileForm.fullName().invalid()) {
                <p class="error">{{ profileForm.fullName().errors()[0].message }}</p>
              }
            </div>

            <div class="field">
              <label for="email">Email</label>
              <input
                id="email"
                type="email"
                [formField]="profileForm.email"
                placeholder="ada@example.com"
                [class.is-invalid]="profileForm.email().touched() && profileForm.email().invalid()"
              />
              @if (profileForm.email().touched() && profileForm.email().invalid()) {
                <p class="error">{{ profileForm.email().errors()[0].message }}</p>
              }
            </div>

            <div class="field">
              <label for="plan">Plan</label>
              <select id="plan" [formField]="profileForm.plan">
                <option value="starter">Starter</option>
                <option value="growth">Growth</option>
                <option value="scale">Scale</option>
              </select>
            </div>

            <label class="row small muted" style="gap: 0.45rem; margin-bottom: 1rem">
              <input type="checkbox" [formField]="profileForm.newsletter" />
              Send me product updates
            </label>

            <div class="row">
              <button type="submit" class="btn">Submit application</button>
              <button type="button" class="btn ghost" (click)="reset()">Reset</button>
            </div>
          </form>

          <div class="demo">
            <p class="demo-label">Live model signal</p>
            <pre class="json">{{ model() | json }}</pre>
            <div class="divider"></div>
            <div class="state-grid">
              <span>name.valid()</span><strong>{{ profileForm.fullName().valid() }}</strong>
              <span>email.touched()</span><strong>{{ profileForm.email().touched() }}</strong>
              <span>form.dirty()</span><strong>{{ profileForm().dirty() }}</strong>
              <span>form.pending()</span><strong>{{ profileForm().pending() }}</strong>
            </div>
          </div>
        </div>

        @if (submitted(); as result) {
          <div class="callout success" style="margin-top: 1rem">
            <strong>Submitted.</strong> {{ result.fullName }} ({{ result.email }}) applied for the
            {{ result.plan }} plan.
          </div>
        }
      </section>

      <section class="card">
        <h2>The code difference</h2>
        <p class="sub">
          The v17 approach needs <code>FormGroup</code>/<code>FormControl</code>,
          <code>Validators</code>, subscriptions and separate error-state handling.
        </p>
        <app-code-tabs [v17]="v17Code" [v22]="v22Code" />
      </section>

      <div class="grid three">
        <div class="callout success">
          <strong>One model</strong><br />The source of truth is a plain signal holding a typed
          object.
        </div>
        <div class="callout success">
          <strong>Schema validation</strong><br />Rules such as <code>required</code>,
          <code>email</code> and <code>minLength</code> are functions applied to field paths.
        </div>
        <div class="callout success">
          <strong>Field state</strong><br /><code>valid()</code>, <code>invalid()</code>,
          <code>touched()</code>, <code>dirty()</code>, <code>errors()</code> are signals.
        </div>
      </div>
    </div>
  `,
  styles: `
    .is-invalid {
      border-color: var(--danger);
      box-shadow: 0 0 0 3px rgba(248, 113, 113, 0.12);
    }

    .json {
      margin: 0;
      padding: 0.8rem;
      border-radius: 8px;
      background: var(--code-bg);
      border: 1px solid var(--border-soft);
      font-size: 0.78rem;
      color: #c8d3f0;
      overflow-x: auto;
      min-height: 7.5rem;
    }

    .state-grid {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 0.3rem 0.8rem;
      font-size: 0.8rem;
      color: var(--muted);
    }

    .state-grid strong {
      color: var(--text);
      font-family: var(--mono);
      font-weight: 600;
    }
  `,
})
export class FormsPage {
  protected readonly model = signal<Application>({
    fullName: '',
    email: '',
    plan: 'growth',
    newsletter: true,
  });

  protected readonly submitted = signal<Application | null>(null);

  protected readonly profileForm = form(
    this.model,
    (path) => {
      required(path.fullName, { message: 'Please enter your full name' });
      required(path.email, { message: 'Email is required' });
      email(path.email, { message: 'Enter a valid email address' });
      required(path.plan, { message: 'Choose a plan' });
    },
    {
      submission: {
        action: async () => {
          await new Promise((resolve) => setTimeout(resolve, 350));
          this.submitted.set({ ...this.model() });
        },
      },
    },
  );

  protected reset(): void {
    this.profileForm().reset();
    this.submitted.set(null);
  }

  protected readonly v17Code = `// Angular 17: reactive forms
form = new FormGroup({
  fullName: new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  }),
  email: new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.email],
  }),
  plan: new FormControl('growth', {
    nonNullable: true,
    validators: [Validators.required],
  }),
});

// Template
// <form [formGroup]="form" (ngSubmit)="submit()">
//   <input formControlName="fullName" />
//   <p *ngIf="form.controls.email.invalid">
//     {{ form.controls.email.errors?.['email'] }}
//   </p>
// </form>

submit() {
  if (this.form.invalid) {
    this.form.markAllAsTouched();
    return;
  }
  this.api.apply(this.form.getRawValue());
}`;

  protected readonly v22Code = `// Angular 22: Signal Forms
model = signal<Application>({
  fullName: '',
  email: '',
  plan: 'growth',
  newsletter: true,
});

profileForm = form(this.model, (path) => {
  required(path.fullName, { message: 'Name is required' });
  required(path.email, { message: 'Email is required' });
  email(path.email, { message: 'Invalid email' });
}, {
  submission: {
    action: async () => {
      await this.api.apply(this.model());
    },
  },
});

// Template
// <form [formRoot]="profileForm">
//   <input [formField]="profileForm.email" />
//   @if (profileForm.email().touched()
//        && profileForm.email().invalid()) {
//     <p>{{ profileForm.email().errors()[0].message }}</p>
//   }
//   <button type="submit">Apply</button>
// </form>`;
}
