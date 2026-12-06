import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Subject, combineLatest, takeUntil } from 'rxjs';
import { Customer, Policy, TableColumn } from '../../../core/models/insurance.models';
import { TableAction } from '../../../shared/components/data-table/data-table.component';
import { CustomersService } from '../customers.service';

@Component({
  selector: 'app-customer-list',
  standalone: false,
  template: `
    <app-page-header title="Customers" subtitle="A single view of every policyholder and their relationship with SafeGuard.">
      <app-button routerLink="/customers/new">+ New customer</app-button>
    </app-page-header>

    <app-card [padded]="false">
      <div class="filters">
        <input class="search" type="search" placeholder="Search by name, email or phone…" [(ngModel)]="search" (ngModelChange)="applyFilters()" />
        <select [(ngModel)]="status" (ngModelChange)="applyFilters()">
          <option *ngFor="let option of statuses" [value]="option">{{ option }}</option>
        </select>
        <span class="small muted result-count">{{ rows.length }} customer(s)</span>
      </div>

      <app-data-table
        [columns]="columns"
        [rows]="rows"
        [loading]="loading"
        [actions]="actions"
        emptyMessage="No customers match your filters."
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
export class CustomerListComponent implements OnInit, OnDestroy {
  all: Customer[] = [];
  rows: Customer[] = [];
  policyCounts = new Map<string, number>();
  loading = true;
  search = '';
  status = 'All';
  readonly statuses = ['All', 'Active', 'Inactive'];

  columns: TableColumn<Customer>[] = [
    { key: 'firstName', label: 'Customer', sortable: true, format: (row: Customer) => `${row.firstName} ${row.lastName}` },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'phone', label: 'Phone' },
    { key: 'id', label: 'Policies', format: (row: Customer) => String(this.policyCounts.get(row.id) ?? 0) },
    { key: 'status', label: 'Status', sortable: true },
    { key: 'createdAt', label: 'Since', sortable: true }
  ];

  actions: TableAction[] = [
    { label: 'View', action: 'view' },
    { label: 'Edit', action: 'edit', variant: 'secondary' }
  ];

  private destroy$ = new Subject<void>();

  constructor(private customers: CustomersService, private router: Router) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    combineLatest([this.customers.list(), this.customers.policies()])
      .pipe(takeUntil(this.destroy$))
      .subscribe(([customers, policies]) => {
        this.all = customers;
        this.policyCounts = policies.reduce((map, policy) => {
          map.set(policy.customerId, (map.get(policy.customerId) ?? 0) + 1);
          return map;
        }, new Map<string, number>());
        this.loading = false;
        this.applyFilters();
      });
  }

  applyFilters(): void {
    const term = this.search.trim().toLowerCase();
    this.rows = this.all.filter((customer) => {
      const matchesTerm = !term
        || `${customer.firstName} ${customer.lastName}`.toLowerCase().includes(term)
        || customer.email.toLowerCase().includes(term)
        || customer.phone.toLowerCase().includes(term);
      return matchesTerm && (this.status === 'All' || customer.status === this.status);
    });
  }

  open(customer: Customer): void {
    this.router.navigate(['/customers', customer.id]);
  }

  onAction(event: { action: string; row: Customer }): void {
    if (event.action === 'edit') {
      this.router.navigate(['/customers', event.row.id, 'edit']);
      return;
    }
    this.open(event.row);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
