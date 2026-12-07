import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ButtonComponent } from '../widgets/ui/button.component';
import { HeaderComponent } from '../widgets/ui/header.component';
import { CardComponent } from '../widgets/ui/card.component';
import { BadgeComponent } from '../widgets/display/badge.component';
import { CdDemoStore } from '../core/cd-demo.store';
import { CdReaderAComponent } from '../demo/cd-reader-a.component';
import { CdReaderBComponent } from '../demo/cd-reader-b.component';
import { CdReaderBothComponent } from '../demo/cd-reader-both.component';
import { CdReaderUntrackedComponent } from '../demo/cd-reader-untracked.component';
import { CdReaderComputedComponent } from '../demo/cd-reader-computed.component';
import { CdListReaderComponent } from '../demo/cd-list-reader.component';

@Component({
  selector: 'app-cd-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    HeaderComponent,
    ButtonComponent,
    CardComponent,
    BadgeComponent,
    CdReaderAComponent,
    CdReaderBComponent,
    CdReaderBothComponent,
    CdReaderUntrackedComponent,
    CdReaderComputedComponent,
    CdListReaderComponent,
  ],
  template: `
    <app-header title="Multi-Component Change Detection" subtitle="Isolation demo" />

    <section class="controls">
      <h3>Controls</h3>
      <div class="row">
        <app-button variant="primary" (clicked)="store.incA()">Increment A</app-button>
        <app-button variant="secondary" (clicked)="store.resetA()">Reset A</app-button>
        <app-button variant="primary" (clicked)="store.incB()">Increment B</app-button>
        <app-button variant="secondary" (clicked)="store.resetB()">Reset B</app-button>
        <app-button (clicked)="store.toggleTheme()">Toggle Theme</app-button>
        <app-button (clicked)="store.addItem()">Add List Item</app-button>
      </div>
      <p class="muted">
        A = {{ store.counterA() }} · B = {{ store.counterB() }} · Theme = {{ store.theme() }} · Items = {{ store.items().length }}
      </p>
    </section>

    <section class="legend">
      <app-badge label="A-dependent" variant="info" />
      <app-badge label="B-dependent" variant="success" />
      <app-badge label="A+B" variant="neutral" />
      <app-badge label="untracked A" variant="warn" />
    </section>

    <section class="grid">
      @for (i of [1,2,3]; track i) {
        <app-cd-reader-a />
      }
      @for (i of [1,2]; track i) {
        <app-cd-reader-b />
      }
      <app-cd-reader-both />
      <app-cd-reader-both />
      <app-cd-reader-untracked />
      <app-cd-reader-computed />
      <app-cd-reader-computed />
      <app-cd-list-reader />
    </section>

    <app-card title="How to read this" subtitle="Effect-run counts">
      <p class="muted">
        Each box shows how many times its effect re-ran. Incrementing A should increase runs only in A-dependent, Both, and Computed boxes — never in B-only boxes. The untracked box re-runs only when B changes; its snapshot of A updates only when you click "Snapshot A".
      </p>
    </app-card>
  `,
  styles: `
    .controls, .legend, .grid, app-card { margin-top: 1rem; }
    .row { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .muted { color: var(--color-muted); font-size: 0.85rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 0.75rem; }
    .legend { display: flex; gap: 0.5rem; }
  `,
})
export class CdDemoComponent {
  readonly store = inject(CdDemoStore);
}
