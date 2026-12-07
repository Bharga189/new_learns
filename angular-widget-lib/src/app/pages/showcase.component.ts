import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ButtonComponent } from '../widgets/ui/button.component';
import { InputComponent } from '../widgets/ui/input.component';
import { SelectComponent, SelectOption } from '../widgets/ui/select.component';
import { CardComponent } from '../widgets/ui/card.component';
import { ModalComponent } from '../widgets/ui/modal.component';
import { SidebarComponent } from '../widgets/ui/sidebar.component';
import { HeaderComponent } from '../widgets/ui/header.component';
import { BadgeComponent } from '../widgets/display/badge.component';
import { TableComponent } from '../widgets/display/table.component';
import { ProductCardComponent, Product } from '../widgets/domain/product-card.component';
import { CartWidgetComponent } from '../widgets/domain/cart-widget.component';
import { UserBadgeComponent } from '../widgets/domain/user-badge.component';

@Component({
  selector: 'app-showcase',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonComponent,
    InputComponent,
    SelectComponent,
    CardComponent,
    ModalComponent,
    SidebarComponent,
    HeaderComponent,
    BadgeComponent,
    TableComponent,
    ProductCardComponent,
    CartWidgetComponent,
    UserBadgeComponent,
  ],
  template: `
    <app-header title="Widget Showcase" subtitle="12 reusable widgets" [showMenu]="true" (menuToggle)="toggleSidebar()" />
    <div class="layout">
      @if (sidebarOpen()) {
        <app-sidebar title="Nav" [items]="navItems" />
      }
      <main class="main">
        <app-card title="Buttons" subtitle="Variants">
          <div class="row">
            <app-button variant="primary" (clicked)="noop()">Primary</app-button>
            <app-button variant="secondary">Secondary</app-button>
            <app-button variant="danger">Danger</app-button>
            <app-button variant="ghost">Ghost</app-button>
            <app-button [loading]="true">Loading</app-button>
          </div>
        </app-card>

        <app-card title="Inputs & Select" subtitle="Two-way model">
          <div class="row">
            <app-input [(value)]="name" label="Name" placeholder="Type here" />
            <app-select [(value)]="choice" label="Choice" [options]="opts" />
          </div>
          <p class="muted">Name: {{ name() }} · Choice: {{ choice() }}</p>
        </app-card>

        <app-card title="Badges">
          <div class="row">
            <app-badge label="Neutral" />
            <app-badge label="Success" variant="success" />
            <app-badge label="Warn" variant="warn" />
            <app-badge label="Danger" variant="danger" />
            <app-badge label="Info" variant="info" />
          </div>
        </app-card>

        <app-card title="Table">
          <app-table [columns]="cols" [rows]="rows" />
        </app-card>

        <app-card title="Products">
          <div class="grid">
            @for (p of products; track p.id) {
              <app-product-card [product]="p" />
            }
          </div>
        </app-card>

        <app-card title="Cart & User">
          <div class="row">
            <app-cart-widget />
            <app-user-badge />
          </div>
        </app-card>

        <app-card title="Modal">
          <app-button variant="primary" (clicked)="modalOpen.set(true)">Open modal</app-button>
          <app-modal [open]="modalOpen()" title="Hello" (close)="modalOpen.set(false)">
            <p>Modal content projected here.</p>
            <div footer>
              <app-button (clicked)="modalOpen.set(false)">Close</app-button>
            </div>
          </app-modal>
        </app-card>
      </main>
    </div>
  `,
  styles: `
    .layout { display: flex; gap: 1rem; padding: 1rem; }
    .main { flex: 1; display: flex; flex-direction: column; gap: 1rem; }
    .row { display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 0.75rem; }
    .muted { color: var(--color-muted); font-size: 0.85rem; }
  `,
})
export class ShowcaseComponent {
  readonly name = signal('');
  readonly choice = signal('a');
  readonly opts: SelectOption[] = [
    { value: 'a', label: 'Option A' },
    { value: 'b', label: 'Option B' },
  ];
  readonly cols = ['Name', 'Role', 'Status'];
  readonly rows = [
    { Name: 'Ada', Role: 'Admin', Status: 'Active' },
    { Name: 'Grace', Role: 'Agent', Status: 'Pending' },
  ];
  readonly products: Product[] = [
    { id: 'p1', name: 'Keyboard', price: 49, emoji: '⌨️' },
    { id: 'p2', name: 'Mouse', price: 29, emoji: '🖱️' },
    { id: 'p3', name: 'Monitor', price: 299, emoji: '🖥️' },
  ];
  readonly modalOpen = signal(false);
  readonly sidebarOpen = signal(true);
  readonly navItems = [
    { label: 'Showcase', path: '/showcase' },
    { label: 'Isolation', path: '/isolation' },
    { label: 'Offline', path: '/offline' },
  ];

  toggleSidebar(): void {
    this.sidebarOpen.update((v) => !v);
  }

  noop(): void {}
}