import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="badge" [class]="variant()">{{ label() }}</span>`,
  styles: `
    .badge { display: inline-block; padding: 0.15rem 0.5rem; border-radius: 999px; font-size: 0.75rem; font-weight: 600; }
    .neutral { background: #e5e7eb; color: #374151; }
    .success { background: #dcfce7; color: #166534; }
    .warn { background: #fef9c3; color: #854d0e; }
    .danger { background: #fee2e2; color: #991b1b; }
    .info { background: #dbeafe; color: #1e40af; }
  `,
})
export class BadgeComponent {
  readonly label = input<string>('');
  readonly variant = input<'neutral' | 'success' | 'warn' | 'danger' | 'info'>('neutral');
}