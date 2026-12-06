import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { Policy, TableColumn } from '../../../core/models/insurance.models';
import { NotificationService } from '../../../core/services/notification.service';
import { TableAction } from '../../../shared/components/data-table/data-table.component';
import { PoliciesService } from '../policies.service';

@Component({
  selector: 'app-policy-list',
  standalone: false,
  template: `
    <app-page-header title="Policies" subtitle="Issue, renew and manage cover across every product line.">
      <app-button routerLink="/policies/new">+ New policy</app-button>
    </app-page-header>

    <app-card [padded]="false">
      <div class="filters">
        <input class="search" type="search" placeholder="Search by policy number or customer…" [(ngModel)]="search" (ngModelChange)="applyFilters()" />
        <select [(ngModel)]="status" (ngModelChange)="applyFilters()">
          <option *ngFor="let option of statuses" [value]="option">{{ option }}</option>
        </select>
        <select [(ngModel)]="type" (ngModelChange)="applyFilters()">
          <option *ngFor="let option of types" [value]="option">{{ option }}</option>
        </select>
        <span class="small muted result-count">{{ rows.length }} result(s)</span>
      </div>

      <app-data-table
        [columns]="columns"
        [rows]="rows"
        [loading]="loading"
        [actions]="actions"
        emptyMessage="No policies match your filters."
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
export class PolicyListComponent implements OnInit, OnDestroy {
  all: Policy[] = [];
  rows: Policy[] = [];
  loading = true;
  search = '';
  status = 'All';
  type = 'All';

  readonly statuses = ['All', 'Active', 'Pending', 'Expired', 'Cancelled'];
  readonly types = ['All', 'Auto', 'Home', 'Life', 'Health', 'Travel'];

  columns: TableColumn<Policy>[] = [
    { key: 'policyNumber', label: 'Policy', sortable: true },
    { key: 'customerId', label: 'Customer', format: (row: Policy) => this.policies.customerName(row.customerId) },
    { key: 'type', label: 'Type', sortable: true },
    { key: 'coverageAmount', label: 'Coverage', format: (row: Policy) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact' }).format(row.coverageAmount) },
    { key: 'premium', label: 'Premium', format: (row: Policy) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(row.premium) },
    { key: 'status', label: 'Status', sortable: true },
    { key: 'endDate', label: 'Renews', sortable: true }
  ];

  actions: TableAction[] = [
    { label: 'View', action: 'view' },
    { label: 'Renew', action: 'renew', variant: 'secondary' },
    { label: 'Cancel', action: 'cancel', variant: 'danger' }
  ];

  private destroy$ = new Subject<void>();

  constructor(
    public policies: PoliciesService,
    private router: Router,
    private notifications: NotificationService
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.policies.list().pipe(takeUntil(this.destroy$)).subscribe((policies) => {
      this.all = policies;
      this.loading = false;
      this.applyFilters();
    });
  }

  applyFilters(): void {
    const term = this.search.trim().toLowerCase();
    this.rows = this.all.filter((policy) => {
      const matchesTerm = !term
        || policy.policyNumber.toLowerCase().includes(term)
        || this.policies.customerName(policy.customerId).toLowerCase().includes(term);
      const matchesStatus = this.status === 'All' || policy.status === this.status;
      const matchesType = this.type === 'All' || policy.type === this.type;
      return matchesTerm && matchesStatus && matchesType;
    });
  }

  open(policy: Policy): void {
    this.router.navigate(['/policies', policy.id]);
  }

  onAction(event: { action: string; row: Policy }): void {
    const policy = event.row;
    if (event.action === 'view') {
      this.open(policy);
      return;
    }
    if (event.action === 'cancel') {
      if (!confirm(`Cancel policy ${policy.policyNumber}? This cannot be undone.`)) return;
      this.policies.changeStatus(policy.id, 'Cancelled').pipe(takeUntil(this.destroy$)).subscribe(() => {
        this.notifications.success('Policy cancelled.');
        this.load();
      });
      return;
    }
    if (event.action === 'renew') {
      const end = new Date(policy.endDate);
      end.setFullYear(end.getFullYear() + 1);
      this.policies.update(policy.id, { status: 'Active', endDate: end.toISOString().slice(0, 10) }).pipe(takeUntil(this.destroy$)).subscribe(() => {
        this.notifications.success('Policy renewed for another year.');
        this.load();
      });
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
