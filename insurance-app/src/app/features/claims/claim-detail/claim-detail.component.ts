import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, combineLatest, takeUntil } from 'rxjs';
import { Claim, Customer, Policy } from '../../../core/models/insurance.models';
import { NotificationService } from '../../../core/services/notification.service';
import { PermissionService } from '../../../core/services/permission.service';
import { ClaimsService } from '../claims.service';

@Component({
  selector: 'app-claim-detail',
  standalone: false,
  template: `
    <ng-container *ngIf="claim; else loadingTpl">
      <app-page-header [title]="claim.claimNumber" [subtitle]="claim.description">
        <app-button variant="secondary" routerLink="/claims">Back to claims</app-button>
        <app-button *ngIf="canReview" variant="secondary" (click)="approve()">Approve</app-button>
        <app-button *ngIf="canReview" variant="danger" (click)="reject()">Reject</app-button>
      </app-page-header>

      <section class="grid grid-2">
        <app-card title="Claim summary">
          <dl class="details">
            <div><dt>Status</dt><dd><app-badge [status]="claim.status"></app-badge></dd></div>
            <div><dt>Amount</dt><dd>{{ claim.amount | currencyFormat }}</dd></div>
            <div><dt>Incident date</dt><dd>{{ claim.incidentDate | date: 'mediumDate' }}</dd></div>
            <div><dt>Filed</dt><dd>{{ claim.filedDate | date: 'mediumDate' }}</dd></div>
          </dl>
          <div class="note" *ngIf="claim.reviewerNote">
            <strong>Reviewer note</strong>
            <p>{{ claim.reviewerNote }}</p>
          </div>
        </app-card>

        <app-card title="Policy & customer">
          <div class="context">
            <div>
              <span class="label">Policy</span>
              <a *ngIf="policy" [routerLink]="['/policies', policy.id]">{{ policy.policyNumber }}</a>
              <span *ngIf="!policy">—</span>
            </div>
            <div>
              <span class="label">Customer</span>
              <a *ngIf="customer" [routerLink]="['/customers', customer.id]">{{ customer.firstName }} {{ customer.lastName }}</a>
              <span *ngIf="!customer">—</span>
            </div>
            <div>
              <span class="label">Contact</span>
              <span>{{ customer?.email ?? '—' }}</span>
            </div>
          </div>
        </app-card>
      </section>

      <app-card title="Claim journey" class="timeline-card">
        <ol class="timeline">
          <li *ngFor="let step of steps; let i = index" [class.done]="i <= activeStep" [class.rejected]="step.rejected && claim.status === 'Rejected'">
            <span class="dot"></span>
            <div>
              <strong>{{ step.label }}</strong>
              <small>{{ step.description }}</small>
            </div>
          </li>
        </ol>
      </app-card>
    </ng-container>

    <ng-template #loadingTpl>
      <div class="loading"><app-spinner [size]="28"></app-spinner> Loading claim…</div>
    </ng-template>
  `,
  styles: [`
    .details { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: .85rem; margin: 0; }
    .details div { background: var(--surface-2); border: 1px solid var(--border); border-radius: 9px; padding: .65rem .75rem; }
    dt { font-size: .68rem; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); }
    dd { margin: .2rem 0 0; font-weight: 600; }
    .note { margin-top: 1rem; border-left: 3px solid var(--brand-500); padding-left: .75rem; }
    .note p { margin: .25rem 0 0; font-size: .85rem; }
    .context { display: grid; gap: .8rem; }
    .context .label { display: block; font-size: .7rem; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); margin-bottom: .15rem; }
    .timeline-card { display: block; margin-top: 1rem; }
    .timeline { list-style: none; margin: 0; padding: 0; display: grid; gap: 1rem; }
    .timeline li { display: flex; gap: .75rem; opacity: .45; }
    .timeline li.done { opacity: 1; }
    .dot { width: 12px; height: 12px; border-radius: 50%; background: var(--border); margin-top: .3rem; flex: 0 0 auto; }
    .done .dot { background: var(--success); }
    .timeline li.rejected .dot { background: var(--danger); }
    .timeline small { display: block; color: var(--muted); font-size: .75rem; }
    .loading { display: flex; align-items: center; gap: .6rem; padding: 3rem; justify-content: center; color: var(--muted); }
  `]
})
export class ClaimDetailComponent implements OnInit, OnDestroy {
  claim: Claim | null = null;
  policy: Policy | null = null;
  customer: Customer | null = null;
  private destroy$ = new Subject<void>();

  steps = [
    { label: 'Submitted', description: 'Claim received and queued for triage.' },
    { label: 'Under review', description: 'A reviewer is validating documents and coverage.' },
    { label: 'Decision', description: 'The claim is approved or rejected.' },
    { label: 'Payment', description: 'Approved amount is paid to the customer.' }
  ];

  constructor(
    public permissions: PermissionService,
    private claims: ClaimsService,
    private route: ActivatedRoute,
    private router: Router,
    private notifications: NotificationService
  ) {}

  get canReview(): boolean {
    return this.permissions.can('claims.review')
      && !!this.claim
      && ['Submitted', 'UnderReview'].includes(this.claim.status);
  }

  get activeStep(): number {
    if (!this.claim) return 0;
    switch (this.claim.status) {
      case 'Submitted': return 0;
      case 'UnderReview': return 1;
      case 'Approved':
      case 'Rejected': return 2;
      case 'Paid': return 3;
      default: return 0;
    }
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.router.navigateByUrl('/claims');
      return;
    }
    this.claims.get(id).pipe(takeUntil(this.destroy$)).subscribe((claim) => {
      this.claim = claim ?? null;
      if (!claim) {
        this.notifications.error('Claim not found.');
        this.router.navigateByUrl('/claims');
        return;
      }
      combineLatest([this.claims.policies(), this.claims.customers()])
        .pipe(takeUntil(this.destroy$))
        .subscribe(([policies, customers]) => {
          this.policy = policies.find((p) => p.id === claim.policyId) ?? null;
          this.customer = customers.find((c) => c.id === claim.customerId) ?? null;
        });
    });
  }

  approve(): void {
    if (!this.claim) return;
    this.claims.updateStatus(this.claim.id, 'Approved', 'Approved after review. Payment will be scheduled.')
      .pipe(takeUntil(this.destroy$))
      .subscribe((claim) => {
        this.claim = claim;
        this.notifications.success('Claim approved.');
      });
  }

  reject(): void {
    if (!this.claim) return;
    const note = prompt('Reason for rejection:', 'Missing documentation. Please resubmit with supporting evidence.');
    if (note === null) return;
    this.claims.updateStatus(this.claim.id, 'Rejected', note)
      .pipe(takeUntil(this.destroy$))
      .subscribe((claim) => {
        this.claim = claim;
        this.notifications.success('Claim rejected.');
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
