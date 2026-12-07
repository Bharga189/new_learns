import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card">
      @if (title()) {
        <header class="head">
          <h3 class="title">{{ title() }}</h3>
          @if (subtitle()) {
            <p class="sub">{{ subtitle() }}</p>
          }
        </header>
      }
      <div class="body">
        <ng-content />
      </div>
      @if (footer()) {
        <footer class="foot">{{ footer() }}</footer>
      }
    </section>
  `,
  styles: `
    .card {
      border: 1px solid var(--color-border);
      border-radius: var(--radius);
      background: var(--color-surface);
      overflow: hidden;
    }
    .head { padding: 0.75rem 1rem; border-bottom: 1px solid var(--color-border); }
    .title { margin: 0; font-size: 1rem; }
    .sub { margin: 0.25rem 0 0; font-size: 0.8rem; color: var(--color-muted); }
    .body { padding: 1rem; }
    .foot { padding: 0.75rem 1rem; border-top: 1px solid var(--color-border); font-size: 0.8rem; color: var(--color-muted); }
  `,
})
export class CardComponent {
  readonly title = input<string>('');
  readonly subtitle = input<string>('');
  readonly footer = input<string>('');
}