import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, combineLatest, takeUntil } from 'rxjs';
import { Claim, Customer, Payment, Policy } from '../../../core/models/insurance.models';
import { NotificationService } from '../../../core/services/notification.service';
import { PoliciesService } from '../policies.service';

@Component({
  selector: 'app-policy-detail',
  standalone: false,
  template: `
    <ng-container *ngIf="policy; else loadingTpl">
      <app-page-header [title]="policy.policyNumber" [subtitle]="policy.type + ' policy · ' + policy.description">
        <app-button variant="secondary" [routerLink]="['/policies', policy.id, 'edit']">Edit</app-button>
        <app-button variant="secondary" (click)="renew()">Renew</app-button>
        <app-button variant="danger" (click)="cancel()">Cancel</app-button>
      </app-page-header>

      <section class="grid grid-2">
        <app-card title="Policy summary">
          <dl class="details">
            <div><dt>Status</dt><dd><app-badge [status]="policy.status"></app-badge></dd></div>
            <div><dt>Product</dt><dd>{{ policy.type }}</dd></div>
            <div><dt>Coverage</dt><dd>{{ policy.coverageAmount | currencyFormat }}</dd></div>
            <div><dt>Monthly premium</dt><dd>{{ policy.premium | currencyFormat }}</dd></div>
            <div><dt>Start date</dt><dd>{{ policy.startDate | date: 'mediumDate' }}</dd></div>
            <div><dt>End date</dt><dd>{{ policy.endDate | date: 'mediumDate' }}</dd></div>
            <div><dt>Created</dt><dd>{{ policy.createdAt | date: 'mediumDate' }}</dd></div>
          </dl>
        </app-card>

        <app-card title="Customer" [subtitle]="customer ? customer.email : ''">
          <div *ngIf="customer; else noCustomer" class="customer">
            <div class="avatar">{{ initials(customer) }}</div>
            <div>
              <strong>{{ customer.firstName }} {{ customer.lastName }}</strong>
              <p class="small muted">{{ customer.phone }}</p>
              <p class="small muted">{{ customer.address }}</p>
              <a [routerLink]="['/customers', customer.id]">Open customer 360 →</a>
            </div>
          </div>
          <ng-template #noCustomer><app-empty-state icon="👤" title="Customer unavailable"></app-empty-state></ng-template>
        </app-card>
      </section>

      <section class="grid grid-2 lower">
        <app-card title="Claims on this policy" [padded]="false">
          <table>
            <thead><tr><th>Claim</th><th>Amount</th><th>Status</th></tr></thead>
            <tbody>
              <tr *ngFor="let claim of claims">
                <td><a [routerLink]="['/claims', claim.id]" class="mono">{{ claim.claimNumber }}</a></td>
                <td>{{ claim.amount | currencyFormat }}</td>
                <td><app-badge [status]="claim.status"></app-badge></td>
              </tr>
              <tr *ngIf="!claims.length"><td colspan="3" class="muted">No claims filed on this policy.</td></tr>
            </tbody>
          </table>
        </app-card>

        <app-card title="Payments" [padded]="false">
          <table>
            <thead><tr><th>Reference</th><th>Amount</th><th>Status</th></tr></thead>
            <tbody>
              <tr *ngFor="let payment of payments">
                <td class="mono">{{ payment.reference }}</td>
                <td>{{ payment.amount | currencyFormat }}</td>
                <td><app-badge [status]="payment.status"></app-badge></td>
              </tr>
              <tr *ngIf="!payments.length"><td colspan="3" class="muted">No payments recorded.</td></tr>
            </tbody>
          </table>
        </app-card>
      </section>
    </ng-container>

    <ng-template #loadingTpl>
      <div class="loading"><app-spinner [size]="28"></app-spinner> Loading policy…</div>
    </ng-template>
  `,
  styles: [`
    .details { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: .85rem; margin: 0; }
    .details div { background: var(--surface-2); border: 1px solid var(--border); border-radius: 9px; padding: .65rem .75rem; }
    dt { font-size: .68rem; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); }
    dd { margin: .2rem 0 0; font-weight: 600; }
    .customer { display: flex; gap: .9rem; align-items: flex-start; }
    .avatar { width: 52px; height: 52px; border-radius: 50%; background: var(--brand-100); color: var(--brand-700); display: grid; place-items: center; font-weight: 800; flex: 0 0 auto; }
    .customer p { margin: .1rem 0; }
    .lower { margin-top: 1rem; }
    .loading { display: flex; align-items: center; gap: .6rem; padding: 3rem; justify-content: center; color: var(--muted); }
  `]
})
export class PolicyDetailComponent implements OnInit, OnDestroy {
  policy: Policy | null = null;
  customer: Customer | null = null;
  claims: Claim[] = [];
  payments: Payment[] = [];
  private destroy$ = new Subject<void>();

  constructor(
    private policies: PoliciesService,
    private route: ActivatedRoute,
    private router: Router,
    private notifications: NotificationService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.router.navigateByUrl('/policies');
      return;
    }
    this.policies.get(id).pipe(takeUntil(this.destroy$)).subscribe((policy) => {
      this.policy = policy ?? null;
      if (!policy) {
        this.notifications.error('Policy not found.');
        this.router.navigateByUrl('/policies');
        return;
      }
      this.policies.customers().pipe(takeUntil(this.destroy$)).subscribe((customers) => {
        this.customer = customers.find((c) => c.id === policy.customerId) ?? null;
      });
      combineLatest([this.policies.claims(), this.policies.payments()])
        .pipe(takeUntil(this.destroy$))
        .subscribe(([claims, payments]) => {
          this.claims = claims.filter((c) => c.policyId === policy.id);
          this.payments = payments.filter((p) => p.policyId === policy.id);
        });
    });
  }

  initials(customer: Customer): string {
    return `${customer.firstName[0] ?? ''}${customer.lastName[0] ?? ''}`.toUpperCase();
  }

  renew(): void {
    if (!this.policy) return;
    const end = new Date(this.policy.endDate);
    end.setFullYear(end.getFullYear() + 1);
    this.policies.update(this.policy.id, { status: 'Active', endDate: end.toISOString().slice(0, 10) })
      .pipe(takeUntil(this.destroy$))
      .subscribe((updated) => {
        this.policy = updated;
        this.notifications.success('Policy renewed for another year.');
      });
  }

  cancel(): void {
    if (!this.policy) return;
    if (!confirm(`Cancel policy ${this.policy.policyNumber}?`)) return;
    this.policies.changeStatus(this.policy.id, 'Cancelled').pipe(takeUntil(this.destroy$)).subscribe((updated) => {
      this.policy = updated;
      this.notifications.success('Policy cancelled.');
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
