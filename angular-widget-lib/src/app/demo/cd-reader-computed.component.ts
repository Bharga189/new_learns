import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { CdDemoStore } from '../core/cd-demo.store';

@Component({
  selector: 'app-cd-reader-computed',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="box computed">
      <div class="title">Reader Computed (2×A)</div>
      <div class="value">{{ store.doubledA() }}</div>
      <div class="muted">effect runs: {{ runs() }}</div>
    </div>
  `,
  styles: `.box { border: 1px solid var(--color-border); padding: 0.75rem; border-radius: var(--radius); background: var(--color-surface); } .title { font-weight: 700; font-size: 0.85rem; } .value { font-size: 1.1rem; } .muted { color: var(--color-muted); font-size: 0.75rem; } .computed { border-left: 3px solid #0891b2; }`,
})
export class CdReaderComputedComponent {
  readonly store = inject(CdDemoStore);
  readonly runs = signal(0);

  constructor() {
    effect(() => {
      this.store.doubledA();
      this.runs.update((n) => n + 1);
    });
  }
}
