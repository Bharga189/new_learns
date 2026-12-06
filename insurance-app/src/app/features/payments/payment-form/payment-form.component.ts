import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable, Subject, takeUntil } from 'rxjs';
import { Policy } from '../../../core/models/insurance.models';
import { NotificationService } from '../../../core/services/notification.service';
import { minAmount } from '../../../shared/utils/validators';
import { PaymentsService } from '../payments.service';

@Component({
  selector: 'app-payment-form',
  standalone: false,
  template: `
    <app-page-header title="Record payment" subtitle="Capture a premium payment and issue an immediate receipt.">
      <app-button variant="secondary" routerLink="/payments">Back to payments</app-button>
    </app-page-header>

    <app-card>
      <form [formGroup]="form" (ngSubmit)="submit()" class="form-grid">
        <app-form-field label="Policy" for="policyId" [required]="true" [error]="errorFor('policyId')">
          <select id="policyId" formControlName="policyId" (change)="onPolicyChange()">
            <option value="" disabled>Select a policy…</option>
            <option *ngFor="let policy of policies$ | async" [value]="policy.id">
              {{ policy.policyNumber }} — {{ policy.type }} ({{ policy.status }})
            </option>
          </select>
        </app-form-field>

        <app-form-field label="Amount (USD)" for="amount" [required]="true" [error]="errorFor('amount')">
          <input id="amount" type="number" min="0" step="0.01" formControlName="amount" />
        </app-form-field>

        <app-form-field label="Payment method" for="method" [required]="true" [error]="errorFor('method')">
          <select id="method" formControlName="method">
            <option *ngFor="let method of methods" [value]="method">{{ method }}</option>
          </select>
        </app-form-field>

        <app-form-field label="Due date" for="dueDate" [required]="true" [error]="errorFor('dueDate')">
          <input id="dueDate" type="date" formControlName="dueDate" />
        </app-form-field>

        <div class="policy-context" *ngIf="selectedPolicy">
          <strong>{{ selectedPolicy.policyNumber }}</strong>
          <span class="small muted">Monthly premium {{ selectedPolicy.premium | currencyFormat }}</span>
          <span class="small muted">Customer: {{ payments.customerName(selectedPolicy.customerId) }}</span>
        </div>

        <div class="form-actions">
          <app-button variant="secondary" type="button" routerLink="/payments">Cancel</app-button>
          <app-button type="submit" [loading]="saving">Record payment</app-button>
        </div>
      </form>
    </app-card>
  `,
  styles: [`
    .form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
    .policy-context { grid-column: 1 / -1; display: grid; gap: .15rem; background: var(--surface-2); border: 1px solid var(--border); padding: .75rem .9rem; border-radius: 9px; }
    .form-actions { grid-column: 1 / -1; display: flex; justify-content: flex-end; gap: .5rem; border-top: 1px solid var(--border); padding-top: 1rem; }
    @media (max-width: 700px) { .form-grid { grid-template-columns: 1fr; } }
  `]
})
export class PaymentFormComponent implements OnInit, OnDestroy {
  form: FormGroup;
  policies$: Observable<Policy[]>;
  policies: Policy[] = [];
  selectedPolicy: Policy | null = null;
  saving = false;
  readonly methods = ['Card', 'BankTransfer', 'Cash', 'Wallet'];
  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    public payments: PaymentsService,
    private router: Router,
    private notifications: NotificationService
  ) {
    this.policies$ = this.payments.policies();
    this.form = this.fb.group({
      policyId: ['', Validators.required],
      amount: [0, [Validators.required, minAmount(1)]],
      method: ['Card', Validators.required],
      dueDate: [new Date().toISOString().slice(0, 10), Validators.required]
    });
  }

  ngOnInit(): void {
    this.policies$.pipe(takeUntil(this.destroy$)).subscribe((policies) => {
      this.policies = policies;
      const id = this.form.get('policyId')?.value;
      this.selectedPolicy = policies.find((p) => p.id === id) ?? null;
    });
  }

  onPolicyChange(): void {
    const id = this.form.get('policyId')?.value;
    this.selectedPolicy = this.policies.find((p) => p.id === id) ?? null;
    if (this.selectedPolicy) {
      this.form.patchValue({ amount: this.selectedPolicy.premium });
    }
  }

  errorFor(control: string): string {
    const c = this.form.get(control);
    if (!c || !c.touched || !c.errors) return '';
    if (c.errors['required']) return 'This field is required.';
    if (c.errors['minAmount']) return 'Enter a valid amount.';
    return 'Invalid value.';
  }

  submit(): void {
    if (this.form.invalid || !this.selectedPolicy) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving = true;
    const value = this.form.getRawValue();
    this.payments.create({
      policyId: value.policyId,
      customerId: this.selectedPolicy.customerId,
      amount: Number(value.amount),
      method: value.method,
      dueDate: value.dueDate
    }).pipe(takeUntil(this.destroy$)).subscribe({
      next: (payment) => {
        this.saving = false;
        this.notifications.success(`Payment ${payment.reference} recorded.`);
        this.router.navigate(['/payments', payment.id]);
      },
      error: () => {
        this.saving = false;
        this.notifications.error('Could not record the payment.');
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
