import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-badge',
  standalone: false,
  template: `<span class="badge" [class]="'badge-' + (status | statusColor)">{{ status }}</span>`,
  styles: [`
    .badge {
      display: inline-flex; align-items: center; padding: .2rem .55rem;
      border-radius: 999px; font-size: .72rem; font-weight: 700;
      letter-spacing: .02em; text-transform: capitalize;
    }
    .badge-success { background: #dcfce7; color: #166534; }
    .badge-warning { background: #fef3c7; color: #92400e; }
    .badge-danger { background: #fee2e2; color: #991b1b; }
    .badge-info { background: #cffafe; color: #155e75; }
    .badge-neutral { background: #e2e8f0; color: #334155; }
  `]
})
export class BadgeComponent {
  @Input() status = '';
}
