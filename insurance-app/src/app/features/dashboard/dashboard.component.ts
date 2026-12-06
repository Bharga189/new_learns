import { Component } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/auth/auth.service';
import { DashboardStats } from '../../core/models/insurance.models';

@Component({
  selector: 'app-dashboard',
  standalone: false,
  template: `
    <ng-container *ngIf="stats$ | async as stats">
      <app-page-header
        [title]="'Good to see you, ' + (auth.user?.name?.split(' ')[0] ?? 'there')"
        subtitle="Here is what is happening across your book of business today."
      >
        <app-button variant="secondary" routerLink="/policies">View policies</app-button>
        <app-button routerLink="/claims">File a claim</app-button>
      </app-page-header>

      <section class="grid grid-4">
        <app-stat-card icon="📄" label="Active policies" [value]="stats.activePolicies" hint="Currently in force" tint="#dbeafe"></app-stat-card>
        <app-stat-card icon="🧾" label="Open claims" [value]="stats.openClaims" hint="Awaiting resolution" tint="#fef3c7"></app-stat-card>
        <app-stat-card icon="💰" label="Collected payments" [value]="(stats.monthlyRevenue | currencyFormat: 'USD' : true) ?? ''" hint="All settled payments" tint="#dcfce7"></app-stat-card>
        <app-stat-card icon="👥" label="Customers" [value]="stats.totalCustomers" hint="Total relationships" tint="#ede9fe"></app-stat-card>
      </section>

      <section class="grid grid-2 dashboard-grid">
        <app-card title="Premium mix" subtitle="Active premium by product line">
          <div class="chart">
            <div class="bar-row" *ngFor="let item of stats.premiumByType">
              <span class="bar-label">{{ item.type }}</span>
              <div class="bar-track">
                <div class="bar-fill" [style.width.%]="percent(item.total, stats)"></div>
              </div>
              <strong class="bar-value">{{ item.total | currencyFormat: 'USD' : true }}</strong>
            </div>
          </div>
        </app-card>

        <app-card title="Policies expiring soon" subtitle="Next 45 days">
          <div class="list" *ngIf="stats.expiringSoon.length; else noExpiring">
            <div class="list-item" *ngFor="let policy of stats.expiringSoon">
              <div class="list-main">
                <strong>{{ policy.policyNumber }}</strong>
                <small>{{ policy.type }} · {{ api.customerName(policy.customerId) }}</small>
              </div>
              <div class="list-meta">
                <app-badge [status]="policy.status"></app-badge>
                <small>Ends {{ policy.endDate | date: 'mediumDate' }}</small>
              </div>
            </div>
          </div>
          <ng-template #noExpiring>
            <app-empty-state icon="✅" title="No policies expiring" message="Nothing due in the next 45 days."></app-empty-state>
          </ng-template>
        </app-card>
      </section>

      <app-card title="Recent claims" subtitle="Latest activity across all policies" [padded]="false">
        <table>
          <thead>
            <tr>
              <th>Claim</th>
              <th>Customer</th>
              <th>Policy</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Filed</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let claim of stats.recentClaims">
              <td class="mono">{{ claim.claimNumber }}</td>
              <td>{{ api.customerName(claim.customerId) }}</td>
              <td>{{ api.policyNumber(claim.policyId) }}</td>
              <td>{{ claim.amount | currencyFormat }}</td>
              <td><app-badge [status]="claim.status"></app-badge></td>
              <td class="small muted">{{ claim.filedDate | timeAgo }}</td>
            </tr>
          </tbody>
        </table>
      </app-card>
    </ng-container>
  `,
  styles: [`
    .dashboard-grid { margin: 1rem 0; }
    .chart { display: grid; gap: .85rem; }
    .bar-row { display: grid; grid-template-columns: 60px 1fr 80px; gap: .65rem; align-items: center; }
    .bar-label { font-size: .78rem; color: var(--muted); }
    .bar-track { height: 10px; background: var(--surface-2); border: 1px solid var(--border); border-radius: 999px; overflow: hidden; }
    .bar-fill { height: 100%; background: linear-gradient(90deg, var(--brand-500), var(--info)); border-radius: inherit; }
    .bar-value { font-size: .78rem; text-align: right; }
    .list { display: grid; }
    .list-item { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: .7rem 0; border-bottom: 1px solid var(--border); }
    .list-item:last-child { border-bottom: 0; }
    .list-main { display: grid; gap: .12rem; }
    .list-main small, .list-meta small { color: var(--muted); font-size: .72rem; }
    .list-meta { display: grid; gap: .2rem; justify-items: end; text-align: right; }
  `]
})
export class DashboardComponent {
  stats$: Observable<DashboardStats>;

  constructor(public api: ApiService, public auth: AuthService) {
    this.stats$ = this.api.getDashboardStats();
  }

  percent(total: number, stats: DashboardStats): number {
    const max = Math.max(...stats.premiumByType.map((p) => p.total), 1);
    return Math.round((total / max) * 100);
  }
}
