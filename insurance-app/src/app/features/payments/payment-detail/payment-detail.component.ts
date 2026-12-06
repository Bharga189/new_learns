import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, combineLatest, takeUntil } from 'rxjs';
import { Customer, Payment, Policy } from '../../../core/models/insurance.models';
import { NotificationService } from '../../../core/services/notification.service';
import { PermissionService } from '../../../core/services/permission.service';
import { PaymentsService } from '../payments.service';

@Component({
  selector: 'app-payment-detail',
  standalone: false,
  template: `
    <ng-container *ngIf="payment; else loadingTpl">
      <app-page-header [title]="'Receipt ' + payment.reference" subtitle="Payment record and receipt.">
        <app-button variant="secondary" routerLink="/payments">Back to payments</app-button>
        <app-button variant="secondary" (click)="print()">Print receipt</app-button>
        <app-button *ngIf="payment.status !== 'Paid'" (click)="markPaid()">Mark as paid</app-button>
        <app-button *ngIf="canRefund && payment.status === 'Paid'" variant="danger" (click)="refund()">Refund</app-button>
      </app-page-header>

      <app-card class="receipt-card">
        <div class="receipt-head">
          <div>
            <h2>🛡️ SafeGuard Insurance</h2>
            <p class="small muted">123 Protection Avenue · San Francisco, CA</p>
          </div>
          <div class="receipt-meta">
            <app-badge [status]="payment.status"></app-badge>
            <strong>{{ payment.reference }}</strong>
            <small class="muted">Issued {{ (payment.paidDate || payment.dueDate) | date: 'mediumDate' }}</small>
          </div>
        </div>

        <div class="receipt-grid">
          <div><span class="label">Billed to</span><strong>{{ customer ? customer.firstName + ' ' + customer.lastName : '—' }}</strong><span class="small muted">{{ customer?.email }}</span></div>
          <div><span class="label">Policy</span><strong>{{ policy?.policyNumber ?? '—' }}</strong><span class="small muted">{{ policy?.type }} cover</span></div>
          <div><span class="label">Method</span><strong>{{ payment.method }}</strong></div>
          <div><span class="label">Due date</span><strong>{{ payment.dueDate | date: 'mediumDate' }}</strong></div>
        </div>

        <table class="line-items">
          <thead><tr><th>Description</th><th class="right">Amount</th></tr></thead>
          <tbody>
            <tr><td>{{ policy?.type ?? 'Policy' }} premium payment</td><td class="right">{{ payment.amount | currencyFormat }}</td></tr>
            <tr class="total"><td>Total</td><td class="right">{{ payment.amount | currencyFormat }}</td></tr>
          </tbody>
        </table>

        <p class="small muted foot-note">Thank you for protecting what matters. This receipt is generated electronically and is valid without a signature.</p>
      </app-card>
    </ng-container>

    <ng-template #loadingTpl>
      <div class="loading"><app-spinner [size]="28"></app-spinner> Loading receipt…</div>
    </ng-template>
  `,
  styles: [`
    .receipt-card { max-width: 760px; }
    .receipt-head { display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap; border-bottom: 1px solid var(--border); padding-bottom: 1rem; }
    .receipt-head h2 { margin: 0 0 .2rem; font-size: 1.15rem; }
    .receipt-meta { display: grid; gap: .2rem; justify-items: end; text-align: right; }
    .receipt-grid { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 1rem; padding: 1.25rem 0; }
    .receipt-grid .label { display: block; font-size: .68rem; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); margin-bottom: .2rem; }
    .receipt-grid strong, .receipt-grid span { display: block; }
    .line-items { margin-top: .5rem; }
    .right { text-align: right; }
    .total td { font-weight: 800; font-size: 1.05rem; border-bottom: 0; }
    .foot-note { margin-top: 1.25rem; }
    .loading { display: flex; align-items: center; gap: .6rem; padding: 3rem; justify-content: center; color: var(--muted); }
  `]
})
export class PaymentDetailComponent implements OnInit, OnDestroy {
  payment: Payment | null = null;
  policy: Policy | null = null;
  customer: Customer | null = null;
  private destroy$ = new Subject<void>();

  constructor(
    public permissions: PermissionService,
    private payments: PaymentsService,
    private route: ActivatedRoute,
    private router: Router,
    private notifications: NotificationService
  ) {}

  get canRefund(): boolean { return this.permissions.can('payments.refund'); }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.router.navigateByUrl('/payments');
      return;
    }
    this.payments.get(id).pipe(takeUntil(this.destroy$)).subscribe((payment) => {
      this.payment = payment ?? null;
      if (!payment) {
        this.notifications.error('Payment not found.');
        this.router.navigateByUrl('/payments');
        return;
      }
      combineLatest([this.payments.policies(), this.payments.customers()])
        .pipe(takeUntil(this.destroy$))
        .subscribe(([policies, customers]) => {
          this.policy = policies.find((p) => p.id === payment.policyId) ?? null;
          this.customer = customers.find((c) => c.id === payment.customerId) ?? null;
        });
    });
  }

  markPaid(): void {
    if (!this.payment) return;
    this.payments.setStatus(this.payment.id, 'Paid').pipe(takeUntil(this.destroy$)).subscribe((payment) => {
      this.payment = payment;
      this.notifications.success('Payment marked as paid.');
    });
  }

  refund(): void {
    if (!this.payment) return;
    if (!confirm(`Refund ${this.payment.reference}?`)) return;
    this.payments.setStatus(this.payment.id, 'Refunded').pipe(takeUntil(this.destroy$)).subscribe((payment) => {
      this.payment = payment;
      this.notifications.success('Payment refunded.');
    });
  }

  print(): void {
    window.print();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
