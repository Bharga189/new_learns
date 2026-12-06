import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { Customer } from '../../../core/models/insurance.models';
import { NotificationService } from '../../../core/services/notification.service';
import { phoneValidator } from '../../../shared/utils/validators';
import { CustomersService } from '../customers.service';

@Component({
  selector: 'app-customer-form',
  standalone: false,
  template: `
    <app-page-header [title]="isEdit ? 'Edit customer' : 'New customer'" subtitle="Keep contact and eligibility information up to date.">
      <app-button variant="secondary" routerLink="/customers">Back to customers</app-button>
    </app-page-header>

    <app-card>
      <form [formGroup]="form" (ngSubmit)="submit()" class="form-grid">
        <app-form-field label="First name" for="firstName" [required]="true" [error]="errorFor('firstName')">
          <input id="firstName" formControlName="firstName" />
        </app-form-field>

        <app-form-field label="Last name" for="lastName" [required]="true" [error]="errorFor('lastName')">
          <input id="lastName" formControlName="lastName" />
        </app-form-field>

        <app-form-field label="Email" for="email" [required]="true" [error]="errorFor('email')">
          <input id="email" type="email" formControlName="email" />
        </app-form-field>

        <app-form-field label="Phone" for="phone" [required]="true" [error]="errorFor('phone')">
          <input id="phone" formControlName="phone" placeholder="+1 415 555 0100" />
        </app-form-field>

        <app-form-field label="Date of birth" for="dateOfBirth" [required]="true" [error]="errorFor('dateOfBirth')">
          <input id="dateOfBirth" type="date" formControlName="dateOfBirth" />
        </app-form-field>

        <app-form-field label="Status" for="status" [error]="errorFor('status')">
          <select id="status" formControlName="status">
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </app-form-field>

        <app-form-field label="Address" for="address" [error]="errorFor('address')">
          <textarea id="address" rows="3" formControlName="address"></textarea>
        </app-form-field>

        <div class="form-actions">
          <app-button variant="secondary" type="button" routerLink="/customers">Cancel</app-button>
          <app-button type="submit" [loading]="saving">{{ isEdit ? 'Save changes' : 'Create customer' }}</app-button>
        </div>
      </form>
    </app-card>
  `,
  styles: [`
    .form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
    app-form-field:nth-last-of-type(2) { grid-column: 1 / -1; }
    .form-actions { grid-column: 1 / -1; display: flex; justify-content: flex-end; gap: .5rem; border-top: 1px solid var(--border); padding-top: 1rem; }
    @media (max-width: 700px) { .form-grid { grid-template-columns: 1fr; } }
  `]
})
export class CustomerFormComponent implements OnInit, OnDestroy {
  form: FormGroup;
  isEdit = false;
  saving = false;
  private customerId: string | null = null;
  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private customers: CustomersService,
    private route: ActivatedRoute,
    private router: Router,
    private notifications: NotificationService
  ) {
    this.form = this.fb.group({
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, phoneValidator()]],
      address: [''],
      dateOfBirth: ['', Validators.required],
      status: ['Active']
    });
  }

  ngOnInit(): void {
    this.customerId = this.route.snapshot.paramMap.get('id');
    this.isEdit = !!this.customerId;
    if (this.customerId) {
      this.customers.get(this.customerId).pipe(takeUntil(this.destroy$)).subscribe((customer) => {
        if (!customer) {
          this.notifications.error('Customer not found.');
          this.router.navigateByUrl('/customers');
          return;
        }
        this.form.patchValue(customer);
      });
    }
  }

  errorFor(control: string): string {
    const c = this.form.get(control);
    if (!c || !c.touched || !c.errors) return '';
    if (c.errors['required']) return 'This field is required.';
    if (c.errors['email']) return 'Enter a valid email address.';
    if (c.errors['phone']) return 'Enter a phone number with at least 10 digits.';
    return 'Invalid value.';
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving = true;
    const value = this.form.getRawValue();
    const request = this.isEdit && this.customerId
      ? this.customers.update(this.customerId, value as Partial<Customer>)
      : this.customers.create(value as Omit<Customer, 'id' | 'createdAt'>);

    request.pipe(takeUntil(this.destroy$)).subscribe({
      next: (customer) => {
        this.saving = false;
        this.notifications.success(this.isEdit ? 'Customer updated.' : 'Customer created.');
        this.router.navigate(['/customers', customer.id]);
      },
      error: () => {
        this.saving = false;
        this.notifications.error('Could not save the customer.');
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
