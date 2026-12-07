import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div class="backdrop" (click)="close.emit()" role="presentation"></div>
      <div class="dialog" role="dialog" aria-modal="true" [attr.aria-label]="title()">
        <header class="head">
          <h3>{{ title() }}</h3>
          <button class="x" (click)="close.emit()" aria-label="Close">×</button>
        </header>
        <div class="body">
          <ng-content />
        </div>
        <footer class="foot">
          <ng-content select="[footer]" />
        </footer>
      </div>
    }
  `,
  styles: `
    .backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 40; }
    .dialog { position: fixed; top: 50%; left: 50%; transform: translate(-50%,-50%); z-index: 50; background: var(--color-surface); color: var(--color-text); border-radius: var(--radius); min-width: 320px; max-width: 90vw; box-shadow: 0 10px 30px rgba(0,0,0,0.2); }
    .head { display: flex; justify-content: space-between; align-items: center; padding: 0.75rem 1rem; border-bottom: 1px solid var(--color-border); }
    .head h3 { margin: 0; font-size: 1rem; }
    .x { background: transparent; border: none; font-size: 1.25rem; cursor: pointer; color: var(--color-muted); }
    .body { padding: 1rem; }
    .foot { padding: 0.75rem 1rem; border-top: 1px solid var(--color-border); display: flex; gap: 0.5rem; justify-content: flex-end; }
  `,
})
export class ModalComponent {
  readonly open = input<boolean>(false);
  readonly title = input<string>('Dialog');
  readonly close = output<void>();
}