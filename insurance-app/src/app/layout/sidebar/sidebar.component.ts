import { Component, EventEmitter, Input, Output } from '@angular/core';

interface NavItem {
  label: string;
  icon: string;
  path: string;
  exact?: boolean;
}

@Component({
  selector: 'app-sidebar',
  standalone: false,
  template: `
    <aside class="sidebar" [class.open]="open">
      <div class="brand">
        <span class="logo">🛡️</span>
        <div>
          <strong>SafeGuard</strong>
          <small>Insurance suite</small>
        </div>
      </div>

      <nav>
        <p class="section">Overview</p>
        <a
          *ngFor="let item of overview"
          class="nav-item"
          [routerLink]="item.path"
          routerLinkActive="active"
          [routerLinkActiveOptions]="{ exact: !!item.exact }"
          (click)="navigate.emit()"
        >
          <span class="ico">{{ item.icon }}</span>{{ item.label }}
        </a>

        <p class="section">Business</p>
        <a
          *ngFor="let item of business"
          class="nav-item"
          [routerLink]="item.path"
          routerLinkActive="active"
          (click)="navigate.emit()"
        >
          <span class="ico">{{ item.icon }}</span>{{ item.label }}
        </a>
      </nav>

      <div class="foot">
        <div class="tip">
          <strong>Modular by design</strong>
          <p>Every business area is a self-contained module ready to run as a micro-frontend.</p>
        </div>
      </div>
    </aside>
  `,
  styles: [`
    .sidebar {
      width: 256px; flex: 0 0 256px; background: var(--surface); border-right: 1px solid var(--border);
      display: flex; flex-direction: column; min-height: 100vh; position: sticky; top: 0; z-index: 50;
    }
    .brand { display: flex; align-items: center; gap: .65rem; padding: 1.1rem 1rem; border-bottom: 1px solid var(--border); }
    .logo { font-size: 1.5rem; }
    .brand strong { display: block; font-size: 1rem; }
    .brand small { color: var(--muted); font-size: .72rem; }
    nav { padding: .75rem .6rem; display: grid; gap: .15rem; overflow-y: auto; }
    .section { font-size: .68rem; text-transform: uppercase; letter-spacing: .08em; color: var(--muted); margin: .85rem .5rem .25rem; }
    .nav-item {
      display: flex; align-items: center; gap: .6rem; padding: .6rem .65rem; border-radius: 9px;
      color: var(--text); font-size: .87rem; font-weight: 500; text-decoration: none;
    }
    .nav-item:hover { background: var(--surface-2); text-decoration: none; }
    .nav-item.active { background: var(--brand-50); color: var(--brand-700); font-weight: 700; }
    .ico { width: 20px; text-align: center; }
    .foot { margin-top: auto; padding: 1rem; }
    .tip { background: var(--surface-2); border: 1px solid var(--border); border-radius: 10px; padding: .8rem; }
    .tip strong { font-size: .78rem; }
    .tip p { margin: .25rem 0 0; font-size: .72rem; }
    @media (max-width: 860px) {
      .sidebar { position: fixed; inset: 0 auto 0 0; transform: translateX(-100%); transition: transform .2s ease; box-shadow: 0 20px 60px rgba(0,0,0,.25); }
      .sidebar.open { transform: translateX(0); }
    }
  `]
})
export class SidebarComponent {
  @Input() open = false;
  @Output() navigate = new EventEmitter<void>();

  overview: NavItem[] = [
    { label: 'Dashboard', icon: '📊', path: '/dashboard', exact: true }
  ];

  business: NavItem[] = [
    { label: 'Policies', icon: '📄', path: '/policies' },
    { label: 'Claims', icon: '🧾', path: '/claims' },
    { label: 'Customers', icon: '👥', path: '/customers' },
    { label: 'Payments', icon: '💳', path: '/payments' }
  ];
}
