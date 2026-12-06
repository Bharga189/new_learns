import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable, Subject, takeUntil } from 'rxjs';
import { Policy } from '../../../core/models/insurance.models';
import { NotificationService } from '../../../core/services/notification.service';
import { minAmount } from '../../../shared/utils/validators';
import { ClaimsService } from '../claims.service';

@Component({
  selector: 'app-claim-form',
  standalone: false,
  template: `
    <app-page-header title="File a claim" subtitle="First notice of loss. We will assign a reviewer immediately.">
      <app-button variant="secondary" routerLink="/claims">Back to claims</app-button>
    </app-page-header>

    <app-card>
      <form [formGroup]="form" (ngSubmit)="submit()" class="form-grid">
        <app-form-field label="Policy" for="policyId" [required]="true" [error]="errorFor('policyId')">
          <select id="policyId" formControlName="policyId" (change)="onPolicyChange()">
            <option value="" disabled>Select the policy being claimed against…</option>
            <option *ngFor="let policy of policies$ | async" [value]="policy.id">
              {{ policy.policyNumber }} — {{ policy.type }} ({{ policy.status }})
            </option>
          </select>
        </app-form-field>

        <app-form-field label="Incident date" for="incidentDate" [required]="true" [error]="errorFor('incidentDate')">
          <input id="incidentDate" type="date" formControlName="incidentDate" />
        </app-form-field>

        <app-form-field label="Claim amount (USD)" for="amount" [required]="true" [error]="errorFor('amount')">
          <input id="amount" type="number" min="0" step="0.01" formControlName="amount" />
        </app-form-field>

        <div class="policy-context" *ngIf="selectedPolicy">
          <strong>{{ selectedPolicy.policyNumber }}</strong>
          <span class="small muted">Coverage {{ selectedPolicy.coverageAmount | currencyFormat }} · {{ selectedPolicy.type }}</span>
          <span class="small muted">Customer: {{ claims.customerName(selectedPolicy.customerId) }}</span>
        </div>

        <app-form-field label="What happened?" for="description" [required]="true" [error]="errorFor('description')">
          <textarea id="description" rows="5" formControlName="description" placeholder="Describe the incident, damage and any third parties involved."></textarea>
        </app-form-field>

        <div class="form-actions">
          <app-button variant="secondary" type="button" routerLink="/claims">Cancel</app-button>
          <app-button type="submit" [loading]="saving">Submit claim</app-button>
        </div>
      </form>
    </app-card>
  `,
  styles: [`
    .form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
    app-form-field:last-of-type { grid-column: 1 / -1; }
    .policy-context { grid-column: 1 / -1; display: grid; gap: .15rem; background: var(--surface-2); border: 1px solid var(--border); padding: .75rem .9rem; border-radius: 9px; }
    .form-actions { grid-column: 1 / -1; display: flex; justify-content: flex-end; gap: .5rem; border-top: 1px solid var(--border); padding-top: 1rem; }
    @media (max-width: 700px) { .form-grid { grid-template-columns: 1fr; } }
  `]
})
export class ClaimFormComponent implements OnInit, OnDestroy {
  form: FormGroup;
  policies$: Observable<Policy[]>;
  policies: Policy[] = [];
  selectedPolicy: Policy | null = null;
  saving = false;
  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    public claims: ClaimsService,
    private router: Router,
    private notifications: NotificationService
  ) {
    this.policies$ = this.claims.policies();
    this.form = this.fb.group({
      policyId: ['', Validators.required],
      incidentDate: [new Date().toISOString().slice(0, 10), Validators.required],
      amount: [500, [Validators.required, minAmount(1)]],
      description: ['', [Validators.required, Validators.minLength(15)]]
    });
  }

  ngOnInit(): void {
    this.policies$.pipe(takeUntil(this.destroy$)).subscribe((policies) => {
      this.policies = policies;
      const policyId = this.form.get('policyId')?.value;
      this.selectedPolicy = policies.find((p) => p.id === policyId) ?? null;
    });
  }

  onPolicyChange(): void {
    const policyId = this.form.get('policyId')?.value;
    this.selectedPolicy = this.policies.find((p) => p.id === policyId) ?? null;
  }

  errorFor(control: string): string {
    const c = this.form.get(control);
    if (!c || !c.touched || !c.errors) return '';
    if (c.errors['required']) return 'This field is required.';
    if (c.errors['minLength']) return 'Please add a little more detail (at least 15 characters).';
    if (c.errors['minAmount']) return 'Enter a valid claim amount.';
    return 'Invalid value.';
  }

  submit(): void {
    if (this.form.invalid || !this.selectedPolicy) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving = true;
    const value = this.form.getRawValue();
    this.claims.create({
      policyId: value.policyId,
      customerId: this.selectedPolicy.customerId,
      amount: Number(value.amount),
      incidentDate: value.incidentDate,
      description: value.description
    }).pipe(takeUntil(this.destroy$)).subscribe({
      next: (claim) => {
        this.saving = false;
        this.notifications.success(`Claim ${claim.claimNumber} submitted.`);
        this.router.navigate(['/claims', claim.id]);
      },
      error: () => {
        this.saving = false;
        this.notifications.error('Could not submit the claim. Please try again.');
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
