import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export interface NavItem {
  label: string;
  path: string;
  icon?: string;
}

@Component({
  selector: 'app-sidebar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside class="sidebar">
      @if (title()) {
        <div class="brand">{{ title() }}</div>
      }
      <nav>
        @for (item of items(); track item.path) {
          <a class="item" [href]="item.path">
            @if (item.icon) { <span class="icon">{{ item.icon }}</span> }
            {{ item.label }}
          </a>
        }
      </nav>
    </aside>
  `,
  styles: `
    .sidebar { width: 220px; border-right: 1px solid var(--color-border); padding: 1rem; background: var(--color-surface); }
    .brand { font-weight: 700; margin-bottom: 1rem; }
    nav { display: flex; flex-direction: column; gap: 0.25rem; }
    .item { padding: 0.5rem 0.75rem; border-radius: var(--radius); color: var(--color-text); text-decoration: none; display: flex; align-items: center; gap: 0.5rem; }
    .item:hover { background: #f3f4f6; }
    .icon { font-size: 1rem; }
  `,
})
export class SidebarComponent {
  readonly title = input<string>('');
  readonly items = input<NavItem[]>([]);
}