import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-stat-card',
  standalone: false,
  template: `
    <div class="stat">
      <div class="icon" [style.background]="tint">{{ icon }}</div>
      <div>
        <p class="label">{{ label }}</p>
        <strong class="value">{{ value }}</strong>
        <p class="hint" *ngIf="hint">{{ hint }}</p>
      </div>
    </div>
  `,
  styles: [`
    .stat {
      display: flex; gap: .9rem; align-items: flex-start;
      background: var(--surface); border: 1px solid var(--border);
      border-radius: var(--radius); padding: 1rem; box-shadow: var(--shadow);
    }
    .icon {
      width: 44px; height: 44px; border-radius: 12px; display: grid;
      place-items: center; font-size: 1.25rem; flex: 0 0 auto;
    }
    .label { margin: 0; font-size: .78rem; text-transform: uppercase; letter-spacing: .05em; }
    .value { display: block; font-size: 1.45rem; line-height: 1.2; margin-top: .15rem; }
    .hint { margin: .2rem 0 0; font-size: .75rem; }
  `]
})
export class StatCardComponent {
  @Input() icon = '📊';
  @Input() label = '';
  @Input() value: string | number = '';
  @Input() hint = '';
  @Input() tint = 'var(--brand-50)';
}
