import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { Claim, TableColumn } from '../../../core/models/insurance.models';
import { NotificationService } from '../../../core/services/notification.service';
import { PermissionService } from '../../../core/services/permission.service';
import { TableAction } from '../../../shared/components/data-table/data-table.component';
import { ClaimsService } from '../claims.service';

@Component({
  selector: 'app-claim-list',
  standalone: false,
  template: `
    <app-page-header title="Claims" subtitle="Track incidents from first notice of loss through settlement.">
      <app-button routerLink="/claims/new">+ File a claim</app-button>
    </app-page-header>

    <app-card [padded]="false">
      <div class="filters">
        <input class="search" type="search" placeholder="Search claim number, policy or customer…" [(ngModel)]="search" (ngModelChange)="applyFilters()" />
        <select [(ngModel)]="status" (ngModelChange)="applyFilters()">
          <option *ngFor="let option of statuses" [value]="option">{{ option }}</option>
        </select>
        <span class="small muted result-count">{{ rows.length }} result(s)</span>
      </div>

      <app-data-table
        [columns]="columns"
        [rows]="rows"
        [loading]="loading"
        [actions]="actions"
        emptyMessage="No claims match your filters."
        (rowClick)="open($event)"
        (actionClick)="onAction($event)"
      ></app-data-table>
    </app-card>
  `,
  styles: [`
    .filters { display: flex; gap: .6rem; align-items: center; padding: .85rem 1rem; border-bottom: 1px solid var(--border); flex-wrap: wrap; }
    .filters .search { flex: 1 1 280px; padding: .55rem .7rem; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--text); }
    .filters select { padding: .55rem .6rem; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--text); }
    .result-count { margin-left: auto; }
  `]
})
export class ClaimListComponent implements OnInit, OnDestroy {
  all: Claim[] = [];
  rows: Claim[] = [];
  loading = true;
  search = '';
  status = 'All';

  readonly statuses = ['All', 'Submitted', 'UnderReview', 'Approved', 'Rejected', 'Paid'];

  columns: TableColumn<Claim>[] = [
    { key: 'claimNumber', label: 'Claim', sortable: true },
    { key: 'customerId', label: 'Customer', format: (row: Claim) => this.claims.customerName(row.customerId) },
    { key: 'policyId', label: 'Policy', format: (row: Claim) => this.claims.policyNumber(row.policyId) },
    { key: 'amount', label: 'Amount', format: (row: Claim) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(row.amount) },
    { key: 'status', label: 'Status', sortable: true },
    { key: 'filedDate', label: 'Filed', sortable: true }
  ];

  get actions(): TableAction[] {
    const base: TableAction[] = [{ label: 'View', action: 'view' }];
    if (this.permissions.can('claims.review')) {
      base.push({ label: 'Approve', action: 'approve', variant: 'secondary' });
      base.push({ label: 'Reject', action: 'reject', variant: 'danger' });
    }
    return base;
  }

  private destroy$ = new Subject<void>();

  constructor(
    private claims: ClaimsService,
    private router: Router,
    private notifications: NotificationService,
    public permissions: PermissionService
  ) {}

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.claims.list().pipe(takeUntil(this.destroy$)).subscribe((claims) => {
      this.all = claims;
      this.loading = false;
      this.applyFilters();
    });
  }

  applyFilters(): void {
    const term = this.search.trim().toLowerCase();
    this.rows = this.all.filter((claim) => {
      const matchesTerm = !term
        || claim.claimNumber.toLowerCase().includes(term)
        || this.claims.customerName(claim.customerId).toLowerCase().includes(term)
        || this.claims.policyNumber(claim.policyId).toLowerCase().includes(term);
      return matchesTerm && (this.status === 'All' || claim.status === this.status);
    });
  }

  open(claim: Claim): void {
    this.router.navigate(['/claims', claim.id]);
  }

  onAction(event: { action: string; row: Claim }): void {
    const claim = event.row;
    if (event.action === 'view') return this.open(claim);
    if (!this.permissions.can('claims.review')) {
      this.notifications.error('You do not have permission to review claims.');
      return;
    }
    if (event.action === 'approve') {
      this.claims.updateStatus(claim.id, 'Approved', 'Approved by reviewer.').pipe(takeUntil(this.destroy$)).subscribe(() => {
        this.notifications.success(`${claim.claimNumber} approved.`);
        this.load();
      });
    }
    if (event.action === 'reject') {
      if (!confirm(`Reject claim ${claim.claimNumber}?`)) return;
      this.claims.updateStatus(claim.id, 'Rejected', 'Rejected by reviewer. Missing or invalid documentation.').pipe(takeUntil(this.destroy$)).subscribe(() => {
        this.notifications.success(`${claim.claimNumber} rejected.`);
        this.load();
      });
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
