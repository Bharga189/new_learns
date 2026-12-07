import { ChangeDetectionStrategy, Component, effect, inject, signal, untracked } from '@angular/core';
import { CdDemoStore } from '../core/cd-demo.store';

@Component({
  selector: 'app-cd-reader-untracked',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="box untracked">
      <div class="title">Reader Untracked (A untracked, B tracked)</div>
      <div class="value">A (untracked) = {{ aSnapshot() }} · B = {{ store.counterB() }}</div>
      <div class="muted">effect runs: {{ runs() }}</div>
      <button class="snap" (click)="snapshot()">Snapshot A</button>
    </div>
  `,
  styles: `.box { border: 1px solid var(--color-border); padding: 0.75rem; border-radius: var(--radius); background: var(--color-surface); } .title { font-weight: 700; font-size: 0.85rem; } .value { font-size: 1.0rem; } .muted { color: var(--color-muted); font-size: 0.75rem; } .untracked { border-left: 3px solid #ea580c; } .snap { margin-top: 0.4rem; padding: 0.2rem 0.5rem; border: 1px solid var(--color-border); border-radius: 4px; background: transparent; cursor: pointer; font-size: 0.75rem; }`,
})
export class CdReaderUntrackedComponent {
  readonly store = inject(CdDemoStore);
  readonly runs = signal(0);
  readonly aSnapshot = signal(this.store.readAUntracked());

  constructor() {
    effect(() => {
      this.store.counterB(); // tracked dependency
      untracked(() => this.store.counterA()); // not a dependency
      this.runs.update((n) => n + 1);
    });
  }

  snapshot(): void {
    this.aSnapshot.set(this.store.readAUntracked());
  }
}
