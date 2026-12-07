import { ChangeDetectionStrategy, Component, effect, signal } from '@angular/core';

@Component({
  selector: 'app-counter-a',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="box">
      <h4>Component A</h4>
      <p>Value: {{ value() }}</p>
      <p class="muted">Effect runs: {{ runs() }}</p>
      <button (click)="inc()">Increment A</button>
    </div>
  `,
  styles: `.box { border: 1px solid var(--color-border); padding: 1rem; border-radius: var(--radius); } .muted { color: var(--color-muted); font-size: 0.8rem; }`,
})
export class CounterAComponent {
  readonly value = signal(0);
  readonly runs = signal(0);

  constructor() {
    effect(() => {
      this.value(); // dependency
      this.runs.update((n) => n + 1);
    });
  }

  inc(): void {
    this.value.update((v) => v + 1);
  }
}