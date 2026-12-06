import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, combineLatest, takeUntil } from 'rxjs';
import { Claim, Customer, Payment, Policy } from '../../../core/models/insurance.models';
import { NotificationService } from '../../../core/services/notification.service';
import { CustomersService } from '../customers.service';

@Component({
  selector: 'app-customer-detail',
  standalone: false,
  template: `
    <ng-container *ngIf="customer; else loadingTpl">
      <app-page-header [title]="customer.firstName + ' ' + customer.lastName" [subtitle]="customer.email + ' · Customer since ' + (customer.createdAt | date: 'mediumDate')">
        <app-button variant="secondary" [routerLink]="['/customers', customer.id, 'edit']">Edit customer</app-button>
        <app-button routerLink="/policies/new">New policy</app-button>
      </app-page-header>

      <section class="grid grid-3">
        <app-stat-card icon="📄" label="Policies" [value]="policies.length" hint="Total policies held" tint="#dbeafe"></app-stat-card>
        <app-stat-card icon="🧾" label="Claims" [value]="claims.length" hint="Claims filed" tint="#fef3c7"></app-stat-card>
        <app-stat-card icon="💳" label="Paid to date" [value]="(totalPaid | currencyFormat) ?? ''" hint="Settled payments" tint="#dcfce7"></app-stat-card>
      </section>

      <section class="grid grid-2 profile-grid">
        <app-card title="Profile">
          <dl class="details">
            <div><dt>Status</dt><dd><app-badge [status]="customer.status"></app-badge></dd></div>
            <div><dt>Phone</dt><dd>{{ customer.phone }}</dd></div>
            <div><dt>Date of birth</dt><dd>{{ customer.dateOfBirth | date: 'mediumDate' }}</dd></div>
            <div><dt>Email</dt><dd>{{ customer.email }}</dd></div>
          </dl>
          <p class="address">{{ customer.address }}</p>
        </app-card>

        <app-card title="Risk snapshot">
          <div class="risk">
            <div class="risk-row"><span>Active policies</span><strong>{{ activePolicies }}</strong></div>
            <div class="risk-row"><span>Lifetime premium</span><strong>{{ lifetimePremium | currencyFormat }}</strong></div>
            <div class="risk-row"><span>Open claims</span><strong>{{ openClaims }}</strong></div>
            <div class="risk-row"><span>Claims ratio</span><strong>{{ claimsRatio }}%</strong></div>
          </div>
        </app-card>
      </section>

      <app-card title="Policies" [padded]="false" class="section-card">
        <table>
          <thead><tr><th>Policy</th><th>Type</th><th>Coverage</th><th>Premium</th><th>Status</th><th>Renews</th></tr></thead>
          <tbody>
            <tr *ngFor="let policy of policies">
              <td><a [routerLink]="['/policies', policy.id]" class="mono">{{ policy.policyNumber }}</a></td>
              <td>{{ policy.type }}</td>
              <td>{{ policy.coverageAmount | currencyFormat: 'USD' : true }}</td>
              <td>{{ policy.premium | currencyFormat }}</td>
              <td><app-badge [status]="policy.status"></app-badge></td>
              <td class="small">{{ policy.endDate | date: 'mediumDate' }}</td>
            </tr>
            <tr *ngIf="!policies.length"><td colspan="6" class="muted">No policies yet.</td></tr>
          </tbody>
        </table>
      </app-card>

      <section class="grid grid-2 section-grid">
        <app-card title="Claims" [padded]="false">
          <table>
            <thead><tr><th>Claim</th><th>Amount</th><th>Status</th></tr></thead>
            <tbody>
              <tr *ngFor="let claim of claims">
                <td><a [routerLink]="['/claims', claim.id]" class="mono">{{ claim.claimNumber }}</a></td>
                <td>{{ claim.amount | currencyFormat }}</td>
                <td><app-badge [status]="claim.status"></app-badge></td>
              </tr>
              <tr *ngIf="!claims.length"><td colspan="3" class="muted">No claims filed.</td></tr>
            </tbody>
          </table>
        </app-card>

        <app-card title="Recent payments" [padded]="false">
          <table>
            <thead><tr><th>Reference</th><th>Amount</th><th>Status</th></tr></thead>
            <tbody>
              <tr *ngFor="let payment of payments.slice(0, 6)">
                <td class="mono">{{ payment.reference }}</td>
                <td>{{ payment.amount | currencyFormat }}</td>
                <td><app-badge [status]="payment.status"></app-badge></td>
              </tr>
              <tr *ngIf="!payments.length"><td colspan="3" class="muted">No payments yet.</td></tr>
            </tbody>
          </table>
        </app-card>
      </section>
    </ng-container>

    <ng-template #loadingTpl>
      <div class="loading"><app-spinner [size]="28"></app-spinner> Loading customer…</div>
    </ng-template>
  `,
  styles: [`
    .details { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: .85rem; margin: 0; }
    .details div { background: var(--surface-2); border: 1px solid var(--border); border-radius: 9px; padding: .65rem .75rem; }
    dt { font-size: .68rem; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); }
    dd { margin: .2rem 0 0; font-weight: 600; }
    .address { margin-top: 1rem; }
    .profile-grid { margin-top: 1rem; }
    .section-card { display: block; margin-top: 1rem; }
    .section-grid { margin-top: 1rem; }
    .risk { display: grid; gap: .65rem; }
    .risk-row { display: flex; justify-content: space-between; padding-bottom: .55rem; border-bottom: 1px solid var(--border); font-size: .87rem; }
    .risk-row:last-child { border-bottom: 0; }
    .loading { display: flex; align-items: center; gap: .6rem; padding: 3rem; justify-content: center; color: var(--muted); }
  `]
})
export class CustomerDetailComponent implements OnInit, OnDestroy {
  customer: Customer | null = null;
  policies: Policy[] = [];
  claims: Claim[] = [];
  payments: Payment[] = [];
  private destroy$ = new Subject<void>();

  constructor(private customers: CustomersService, private route: ActivatedRoute, private router: Router, private notifications: NotificationService) {}

  get activePolicies(): number { return this.policies.filter((p) => p.status === 'Active').length; }
  get lifetimePremium(): number { return this.policies.reduce((sum, p) => sum + p.premium, 0); }
  get openClaims(): number { return this.claims.filter((c) => ['Submitted', 'UnderReview', 'Approved'].includes(c.status)).length; }
  get totalPaid(): number { return this.payments.filter((p) => p.status === 'Paid').reduce((sum, p) => sum + p.amount, 0); }
  get claimsRatio(): number {
    const premium = this.lifetimePremium;
    if (!premium) return 0;
    return Math.min(999, Math.round((this.claims.reduce((sum, c) => sum + c.amount, 0) / premium) * 100));
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.router.navigateByUrl('/customers');
      return;
    }
    this.customers.get(id).pipe(takeUntil(this.destroy$)).subscribe((customer) => {
      this.customer = customer ?? null;
      if (!customer) {
        this.notifications.error('Customer not found.');
        this.router.navigateByUrl('/customers');
        return;
      }
      combineLatest([this.customers.policies(), this.customers.claims(), this.customers.payments()])
        .pipe(takeUntil(this.destroy$))
        .subscribe(([policies, claims, payments]) => {
          this.policies = policies.filter((p) => p.customerId === customer.id);
          this.claims = claims.filter((c) => c.customerId === customer.id);
          this.payments = payments.filter((p) => p.customerId === customer.id);
        });
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
