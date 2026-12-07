import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { CdDemoStore } from '../core/cd-demo.store';

@Component({
  selector: 'app-cd-reader-both',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="box both">
      <div class="title">Reader Both (A + B)</div>
      <div class="value">A+B = {{ store.counterA() + store.counterB() }}</div>
      <div class="muted">effect runs: {{ runs() }}</div>
    </div>
  `,
  styles: `.box { border: 1px solid var(--color-border); padding: 0.75rem; border-radius: var(--radius); background: var(--color-surface); } .title { font-weight: 700; font-size: 0.85rem; } .value { font-size: 1.1rem; } .muted { color: var(--color-muted); font-size: 0.75rem; } .both { border-left: 3px solid #9333ea; }`,
})
export class CdReaderBothComponent {
  readonly store = inject(CdDemoStore);
  readonly runs = signal(0);

  constructor() {
    effect(() => {
      this.store.counterA();
      this.store.counterB();
      this.runs.update((n) => n + 1);
    });
  }
}
