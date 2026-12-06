import { Component, EventEmitter, Input, Output } from '@angular/core';
import { TableColumn } from '../../../core/models/insurance.models';

export interface TableAction {
  label: string;
  action: string;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
}

@Component({
  selector: 'app-data-table',
  standalone: false,
  template: `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th *ngFor="let col of columns" [style.width]="col.width">
              <button class="sort" type="button" *ngIf="col.sortable" (click)="sortBy(col)">
                {{ col.label }}
                <span *ngIf="sortKey === col.key">{{ sortDir === 'asc' ? '▲' : '▼' }}</span>
              </button>
              <span *ngIf="!col.sortable">{{ col.label }}</span>
            </th>
            <th *ngIf="actions.length" class="actions-head">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngIf="loading">
            <td [attr.colspan]="columns.length + (actions.length ? 1 : 0)">
              <div class="state"><span class="spinner"></span> Loading…</div>
            </td>
          </tr>
          <tr *ngIf="!loading && !pagedRows.length">
            <td [attr.colspan]="columns.length + (actions.length ? 1 : 0)">
              <div class="state">{{ emptyMessage }}</div>
            </td>
          </tr>
          <tr *ngFor="let row of pagedRows; trackBy: trackRow" (click)="rowClick.emit(row)" class="clickable">
            <td *ngFor="let col of columns">
              {{ col.format ? col.format(row) : value(row, col) }}
            </td>
            <td *ngIf="actions.length" (click)="$event.stopPropagation()">
              <div class="row-actions">
                <app-button
                  *ngFor="let action of actions"
                  [variant]="action.variant ?? 'secondary'"
                  size="sm"
                  (click)="actionClick.emit({ action: action.action, row })"
                >{{ action.label }}</app-button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="pager" *ngIf="totalPages > 1">
      <span class="small muted">Showing {{ start + 1 }}–{{ end }} of {{ rows.length }}</span>
      <div class="row">
        <app-button variant="secondary" size="sm" [disabled]="page === 1" (click)="prev()">Previous</app-button>
        <span class="small">Page {{ page }} / {{ totalPages }}</span>
        <app-button variant="secondary" size="sm" [disabled]="page === totalPages" (click)="next()">Next</app-button>
      </div>
    </div>
  `,
  styles: [`
    .table-wrap { overflow-x: auto; }
    .sort { background: none; border: 0; padding: 0; cursor: pointer; font: inherit; color: inherit; text-transform: uppercase; letter-spacing: .05em; font-size: .72rem; font-weight: 700; }
    .actions-head { text-align: right; }
    .clickable { cursor: pointer; }
    .row-actions { display: flex; gap: .35rem; justify-content: flex-end; flex-wrap: wrap; }
    .state { display: flex; align-items: center; justify-content: center; gap: .5rem; padding: 2.5rem 1rem; color: var(--muted); }
    .spinner { width: 16px; height: 16px; border: 2px solid var(--brand-500); border-right-color: transparent; border-radius: 50%; animation: spin .7s linear infinite; }
    .pager { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: .75rem 1rem; border-top: 1px solid var(--border); flex-wrap: wrap; }
    @keyframes spin { to { transform: rotate(360deg); } }
  `]
})
export class DataTableComponent {
  @Input() columns: TableColumn[] = [];
  @Input() rows: any[] = [];
  @Input() loading = false;
  @Input() emptyMessage = 'No records found.';
  @Input() pageSize = 8;
  @Input() actions: TableAction[] = [];

  @Output() rowClick = new EventEmitter<any>();
  @Output() actionClick = new EventEmitter<{ action: string; row: any }>();

  page = 1;
  sortKey: string | null = null;
  sortDir: 'asc' | 'desc' = 'asc';

  get sortedRows(): any[] {
    if (!this.sortKey) return this.rows;
    return [...this.rows].sort((a, b) => {
      const av = a[this.sortKey!];
      const bv = b[this.sortKey!];
      const result = String(av ?? '').localeCompare(String(bv ?? ''), undefined, { numeric: true });
      return this.sortDir === 'asc' ? result : -result;
    });
  }

  get totalPages(): number { return Math.max(1, Math.ceil(this.rows.length / this.pageSize)); }
  get start(): number { return (this.page - 1) * this.pageSize; }
  get end(): number { return Math.min(this.start + this.pageSize, this.rows.length); }
  get pagedRows(): any[] { return this.sortedRows.slice(this.start, this.end); }

  value(row: any, col: TableColumn): unknown {
    return row[col.key as string];
  }

  trackRow = (_: number, row: any) => row.id ?? row;

  sortBy(col: TableColumn): void {
    if (!col.sortable) return;
    if (this.sortKey === col.key) {
      this.sortDir = this.sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortKey = col.key as string;
      this.sortDir = 'asc';
    }
    this.page = 1;
  }

  prev(): void { if (this.page > 1) this.page--; }
  next(): void { if (this.page < this.totalPages) this.page++; }
}
