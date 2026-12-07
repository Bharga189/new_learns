import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CounterAComponent } from '../demo/counter-a.component';
import { CounterBComponent } from '../demo/counter-b.component';

@Component({
  selector: 'app-isolation',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CounterAComponent, CounterBComponent],
  template: `
    <h2>Change Detection Isolation</h2>
    <p class="muted">Incrementing A must not increase B's effect-run count.</p>
    <div class="grid">
      <app-counter-a />
      <app-counter-b />
    </div>
  `,
  styles: `.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; } .muted { color: var(--color-muted); }`,
})
export class IsolationComponent {}