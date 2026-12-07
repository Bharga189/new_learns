import { Component } from '@angular/core';

@Component({
  selector: 'app-quarterly-report',
  template: `
    <div class="report">
      <div class="report-head">
        <div>
          <h3>Quarterly performance</h3>
          <p class="small muted">Revenue index by quarter · demo data</p>
        </div>
        <span class="pill ok">chunk loaded</span>
      </div>

      <div class="bars" role="img" aria-label="Revenue index per quarter">
        @for (item of quarters; track item.label) {
          <div class="bar-col">
            <span class="bar-value">{{ item.value }}</span>
            <div class="bar" [style.height.%]="item.value"></div>
            <span class="bar-label">{{ item.label }}</span>
          </div>
        }
      </div>

      <p class="small muted" style="margin: 0.6rem 0 0">
        This component lives in its own JavaScript chunk, downloaded only when the deferred block
        renders.
      </p>
    </div>
  `,
  styles: `
    .report {
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--surface);
      padding: 1rem;
    }

    .report-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 0.75rem;
      margin-bottom: 0.8rem;
    }

    h3 {
      margin: 0 0 0.1rem;
      font-size: 0.98rem;
    }

    .bars {
      display: flex;
      align-items: flex-end;
      gap: 0.6rem;
      height: 120px;
      padding-top: 0.5rem;
    }

    .bar-col {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-end;
      height: 100%;
      gap: 0.2rem;
    }

    .bar {
      width: 100%;
      max-width: 48px;
      border-radius: 5px 5px 2px 2px;
      background: linear-gradient(180deg, var(--accent), var(--accent-2));
      min-height: 4px;
    }

    .bar-value {
      font-size: 0.68rem;
      color: var(--muted);
    }

    .bar-label {
      font-size: 0.68rem;
      color: var(--faint);
    }
  `,
})
export class QuarterlyReportComponent {
  protected readonly quarters = [
    { label: 'Q1', value: 38 },
    { label: 'Q2', value: 54 },
    { label: 'Q3', value: 47 },
    { label: 'Q4', value: 72 },
    { label: 'Q5', value: 66 },
    { label: 'Q6', value: 88 },
  ];
}
