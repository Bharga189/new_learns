import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, Subject, takeUntil } from 'rxjs';
import { Customer, Policy } from '../../../core/models/insurance.models';
import { NotificationService } from '../../../core/services/notification.service';
import { dateRangeValidator, minAmount } from '../../../shared/utils/validators';
import { PoliciesService } from '../policies.service';

@Component({
  selector: 'app-policy-form',
  standalone: false,
  template: `
    <app-page-header [title]="isEdit ? 'Edit policy' : 'New policy'" subtitle="Capture cover details and bind the policy to a customer.">
      <app-button variant="secondary" routerLink="/policies">Back to list</app-button>
    </app-page-header>

    <app-card>
      <form [formGroup]="form" (ngSubmit)="submit()" class="form-grid">
        <app-form-field label="Customer" for="customerId" [required]="true" [error]="errorFor('customerId')">
          <select id="customerId" formControlName="customerId">
            <option value="" disabled>Select a customer…</option>
            <option *ngFor="let customer of customers$ | async" [value]="customer.id">
              {{ customer.firstName }} {{ customer.lastName }} — {{ customer.email }}
            </option>
          </select>
        </app-form-field>

        <app-form-field label="Product type" for="type" [required]="true" [error]="errorFor('type')">
          <select id="type" formControlName="type">
            <option *ngFor="let type of types" [value]="type">{{ type }}</option>
          </select>
        </app-form-field>

        <app-form-field label="Coverage amount (USD)" for="coverageAmount" [required]="true" [error]="errorFor('coverageAmount')">
          <input id="coverageAmount" type="number" min="0" formControlName="coverageAmount" />
        </app-form-field>

        <app-form-field label="Monthly premium (USD)" for="premium" [required]="true" [error]="errorFor('premium')">
          <input id="premium" type="number" min="0" step="0.01" formControlName="premium" />
        </app-form-field>

        <app-form-field label="Start date" for="startDate" [required]="true" [error]="errorFor('startDate')">
          <input id="startDate" type="date" formControlName="startDate" />
        </app-form-field>

        <app-form-field label="End date" for="endDate" [required]="true" [error]="errorFor('endDate')">
          <input id="endDate" type="date" formControlName="endDate" />
        </app-form-field>

        <app-form-field label="Status" for="status" [error]="errorFor('status')">
          <select id="status" formControlName="status">
            <option *ngFor="let status of statuses" [value]="status">{{ status }}</option>
          </select>
        </app-form-field>

        <app-form-field label="Description" for="description" [error]="errorFor('description')">
          <textarea id="description" rows="4" formControlName="description" placeholder="What does this policy cover?"></textarea>
        </app-form-field>

        <div class="form-actions">
          <app-button variant="secondary" type="button" routerLink="/policies">Cancel</app-button>
          <app-button type="submit" [loading]="saving">{{ isEdit ? 'Save changes' : 'Create policy' }}</app-button>
        </div>
      </form>
    </app-card>
  `,
  styles: [`
    .form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
    app-form-field:nth-last-of-type(2) { grid-column: 1 / -1; }
    .form-actions { grid-column: 1 / -1; display: flex; justify-content: flex-end; gap: .5rem; border-top: 1px solid var(--border); padding-top: 1rem; margin-top: .25rem; }
    @media (max-width: 700px) { .form-grid { grid-template-columns: 1fr; } }
  `]
})
export class PolicyFormComponent implements OnInit, OnDestroy {
  form: FormGroup;
  customers$: Observable<Customer[]>;
  isEdit = false;
  saving = false;
  private policyId: string | null = null;
  private destroy$ = new Subject<void>();

  readonly types = ['Auto', 'Home', 'Life', 'Health', 'Travel'];
  readonly statuses = ['Active', 'Pending', 'Expired', 'Cancelled'];

  constructor(
    private fb: FormBuilder,
    private policies: PoliciesService,
    private route: ActivatedRoute,
    private router: Router,
    private notifications: NotificationService
  ) {
    this.customers$ = this.policies.customers();
    this.form = this.fb.group({
      customerId: ['', Validators.required],
      type: ['Auto', Validators.required],
      coverageAmount: [50000, [Validators.required, minAmount(1)]],
      premium: [100, [Validators.required, minAmount(0)]],
      startDate: [new Date().toISOString().slice(0, 10), Validators.required],
      endDate: [this.oneYearFromNow(), Validators.required],
      status: ['Pending'],
      description: ['']
    }, { validators: dateRangeValidator('startDate', 'endDate') });
  }

  ngOnInit(): void {
    this.policyId = this.route.snapshot.paramMap.get('id');
    this.isEdit = !!this.policyId;
    if (this.policyId) {
      this.policies.get(this.policyId).pipe(takeUntil(this.destroy$)).subscribe((policy) => {
        if (!policy) {
          this.notifications.error('Policy not found.');
          this.router.navigateByUrl('/policies');
          return;
        }
        this.form.patchValue(policy);
      });
    }
  }

  errorFor(control: string): string {
    const c = this.form.get(control);
    if (!c || !c.touched || !c.errors) {
      if (this.form.errors?.['dateRange'] && (control === 'endDate')) return 'End date must be after the start date.';
      return '';
    }
    if (c.errors['required']) return 'This field is required.';
    if (c.errors['minAmount']) return 'Enter a valid positive amount.';
    if (c.errors['dateRange']) return 'End date must be after the start date.';
    return 'Invalid value.';
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notifications.error('Please fix the highlighted fields.');
      return;
    }
    this.saving = true;
    const value = this.form.getRawValue();
    const payload = {
      customerId: value.customerId,
      type: value.type,
      coverageAmount: Number(value.coverageAmount),
      premium: Number(value.premium),
      startDate: value.startDate,
      endDate: value.endDate,
      status: value.status,
      description: value.description ?? ''
    };
    const request = this.isEdit && this.policyId
      ? this.policies.update(this.policyId, payload as Partial<Policy>)
      : this.policies.create(payload);

    request.pipe(takeUntil(this.destroy$)).subscribe({
      next: (policy) => {
        this.saving = false;
        this.notifications.success(this.isEdit ? 'Policy updated.' : 'Policy created.');
        this.router.navigate(['/policies', policy.id]);
      },
      error: () => {
        this.saving = false;
        this.notifications.error('Could not save the policy. Please try again.');
      }
    });
  }

  private oneYearFromNow(): string {
    const date = new Date();
    date.setFullYear(date.getFullYear() + 1);
    return date.toISOString().slice(0, 10);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
