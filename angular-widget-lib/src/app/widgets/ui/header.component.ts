import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="header">
      <div class="left">
        <h1 class="title">{{ title() }}</h1>
        @if (subtitle()) {
          <p class="sub">{{ subtitle() }}</p>
        }
      </div>
      <div class="right">
        <ng-content />
        @if (showMenu()) {
          <button class="menu" (click)="menuToggle.emit()" aria-label="Toggle menu">☰</button>
        }
      </div>
    </header>
  `,
  styles: `
    .header { display: flex; justify-content: space-between; align-items: center; padding: 0.75rem 1rem; border-bottom: 1px solid var(--color-border); background: var(--color-surface); }
    .title { margin: 0; font-size: 1.1rem; }
    .sub { margin: 0; font-size: 0.8rem; color: var(--color-muted); }
    .right { display: flex; align-items: center; gap: 0.5rem; }
    .menu { background: transparent; border: 1px solid var(--color-border); border-radius: var(--radius); padding: 0.25rem 0.5rem; cursor: pointer; }
  `,
})
export class HeaderComponent {
  readonly title = input<string>('App');
  readonly subtitle = input<string>('');
  readonly showMenu = input<boolean>(false);
  readonly menuToggle = output<void>();
}