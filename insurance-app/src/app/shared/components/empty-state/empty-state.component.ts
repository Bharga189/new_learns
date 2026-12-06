import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  standalone: false,
  template: `
    <div class="empty">
      <div class="icon">{{ icon }}</div>
      <h3>{{ title }}</h3>
      <p>{{ message }}</p>
      <ng-content></ng-content>
    </div>
  `,
  styles: [`
    .empty { text-align: center; padding: 2.5rem 1rem; }
    .icon { font-size: 2rem; margin-bottom: .5rem; }
    h3 { margin: 0 0 .35rem; font-size: 1rem; }
    p { margin: 0 0 1rem; }
  `]
})
export class EmptyStateComponent {
  @Input() icon = '📭';
  @Input() title = 'Nothing here yet';
  @Input() message = '';
}
