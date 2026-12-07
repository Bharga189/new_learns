import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { CdDemoStore } from '../core/cd-demo.store';

@Component({
  selector: 'app-cd-list-reader',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="box list">
      <div class="title">List Reader (track by id)</div>
      <div class="muted">total: {{ store.totalItems() }} · runs: {{ runs() }}</div>
      <ul>
        @for (item of store.items(); track item.id) {
          <li>{{ item.label }} = {{ item.value }}</li>
        }
      </ul>
    </div>
  `,
  styles: `.box { border: 1px solid var(--color-border); padding: 0.75rem; border-radius: var(--radius); background: var(--color-surface); } .title { font-weight: 700; font-size: 0.85rem; } .muted { color: var(--color-muted); font-size: 0.75rem; } .list { border-left: 3px solid #ca8a04; } ul { margin: 0.4rem 0 0; padding-left: 1rem; font-size: 0.85rem; }`,
})
export class CdListReaderComponent {
  readonly store = inject(CdDemoStore);
  readonly runs = signal(0);

  constructor() {
    effect(() => {
      this.store.items();
      this.runs.update((n) => n + 1);
    });
  }
}
