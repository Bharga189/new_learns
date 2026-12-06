import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { Payment, TableColumn } from '../../../core/models/insurance.models';
import { NotificationService } from '../../../core/services/notification.service';
import { PermissionService } from '../../../core/services/permission.service';
import { TableAction } from '../../../shared/components/data-table/data-table.component';
import { PaymentsService } from '../payments.service';

@Component({
  selector: 'app-payment-list',
  standalone: false,
  template: `
    <app-page-header title="Payments" subtitle="Track premiums, settle outstanding balances and issue receipts.">
      <app-button routerLink="/payments/new">+ Record payment</app-button>
    </app-page-header>

    <app-card [padded]="false">
      <div class="filters">
        <input class="search" type="search" placeholder="Search reference, policy or customer…" [(ngModel)]="search" (ngModelChange)="applyFilters()" />
        <select [(ngModel)]="status" (ngModelChange)="applyFilters()">
          <option *ngFor="let option of statuses" [value]="option">{{ option }}</option>
        </select>
        <select [(ngModel)]="method" (ngModelChange)="applyFilters()">
          <option *ngFor="let option of methods" [value]="option">{{ option }}</option>
        </select>
        <span class="small muted result-count">{{ rows.length }} payment(s)</span>
      </div>

      <app-data-table
        [columns]="columns"
        [rows]="rows"
        [loading]="loading"
        [actions]="actions"
        emptyMessage="No payments match your filters."
        (rowClick)="open($event)"
        (actionClick)="onAction($event)"
      ></app-data-table>
    </app-card>
  `,
  styles: [`
    .filters { display: flex; gap: .6rem; align-items: center; padding: .85rem 1rem; border-bottom: 1px solid var(--border); flex-wrap: wrap; }
    .filters .search { flex: 1 1 260px; padding: .55rem .7rem; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--text); }
    .filters select { padding: .55rem .6rem; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--text); }
    .result-count { margin-left: auto; }
  `]
})
export class PaymentListComponent implements OnInit, OnDestroy {
  all: Payment[] = [];
  rows: Payment[] = [];
  loading = true;
  search = '';
  status = 'All';
  method = 'All';

  readonly statuses = ['All', 'Pending', 'Paid', 'Failed', 'Refunded'];
  readonly methods = ['All', 'Card', 'BankTransfer', 'Cash', 'Wallet'];

  columns: TableColumn<Payment>[] = [
    { key: 'reference', label: 'Reference', sortable: true },
    { key: 'policyId', label: 'Policy', format: (row: Payment) => this.payments.policyNumber(row.policyId) },
    { key: 'customerId', label: 'Customer', format: (row: Payment) => this.payments.customerName(row.customerId) },
    { key: 'amount', label: 'Amount', format: (row: Payment) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(row.amount) },
    { key: 'method', label: 'Method', sortable: true },
    { key: 'status', label: 'Status', sortable: true },
    { key: 'dueDate', label: 'Due', sortable: true }
  ];

  get actions(): TableAction[] {
    const base: TableAction[] = [{ label: 'Receipt', action: 'view' }];
    base.push({ label: 'Pay', action: 'pay', variant: 'secondary' });
    if (this.permissions.can('payments.refund')) {
      base.push({ label: 'Refund', action: 'refund', variant: 'danger' });
    }
    return base;
  }

  private destroy$ = new Subject<void>();

  constructor(
    private payments: PaymentsService,
    private router: Router,
    private notifications: NotificationService,
    public permissions: PermissionService
  ) {}

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.payments.list().pipe(takeUntil(this.destroy$)).subscribe((payments) => {
      this.all = payments;
      this.loading = false;
      this.applyFilters();
    });
  }

  applyFilters(): void {
    const term = this.search.trim().toLowerCase();
    this.rows = this.all.filter((payment) => {
      const matchesTerm = !term
        || payment.reference.toLowerCase().includes(term)
        || this.payments.policyNumber(payment.policyId).toLowerCase().includes(term)
        || this.payments.customerName(payment.customerId).toLowerCase().includes(term);
      return matchesTerm
        && (this.status === 'All' || payment.status === this.status)
        && (this.method === 'All' || payment.method === this.method);
    });
  }

  open(payment: Payment): void {
    this.router.navigate(['/payments', payment.id]);
  }

  onAction(event: { action: string; row: Payment }): void {
    const payment = event.row;
    if (event.action === 'view') return this.open(payment);
    if (event.action === 'pay') {
      this.payments.setStatus(payment.id, 'Paid').pipe(takeUntil(this.destroy$)).subscribe(() => {
        this.notifications.success(`${payment.reference} marked as paid.`);
        this.load();
      });
    }
    if (event.action === 'refund') {
      if (!this.permissions.can('payments.refund')) {
        this.notifications.error('You do not have permission to refund payments.');
        return;
      }
      if (!confirm(`Refund ${payment.reference}?`)) return;
      this.payments.setStatus(payment.id, 'Refunded').pipe(takeUntil(this.destroy$)).subscribe(() => {
        this.notifications.success(`${payment.reference} refunded.`);
        this.load();
      });
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
