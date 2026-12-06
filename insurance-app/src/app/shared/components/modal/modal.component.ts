import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-modal',
  standalone: false,
  template: `
    <div class="overlay fade-in" *ngIf="open" (click)="onBackdrop($event)">
      <section class="modal" [class]="'modal-' + size" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
        <header class="modal-head">
          <h3>{{ title }}</h3>
          <button class="close" type="button" aria-label="Close" (click)="closed.emit()">✕</button>
        </header>
        <div class="modal-body"><ng-content></ng-content></div>
        <footer class="modal-foot"><ng-content select="[modal-footer]"></ng-content></footer>
      </section>
    </div>
  `,
  styles: [`
    .overlay {
      position: fixed; inset: 0; z-index: 70; display: grid; place-items: center;
      padding: 1rem; background: rgba(15, 23, 42, .55); backdrop-filter: blur(2px);
    }
    .modal {
      width: 100%; max-height: 90vh; overflow: auto; background: var(--surface);
      border-radius: var(--radius); box-shadow: 0 24px 80px rgba(0,0,0,.35);
      border: 1px solid var(--border);
    }
    .modal-sm { max-width: 420px; }
    .modal-md { max-width: 620px; }
    .modal-lg { max-width: 860px; }
    .modal-head {
      display: flex; align-items: center; justify-content: space-between;
      padding: 1rem 1.25rem; border-bottom: 1px solid var(--border);
    }
    .modal-head h3 { margin: 0; font-size: 1.05rem; }
    .close { border: 0; background: transparent; cursor: pointer; font-size: 1rem; color: var(--muted); }
    .modal-body { padding: 1.25rem; }
    .modal-foot { padding: 1rem 1.25rem; border-top: 1px solid var(--border); background: var(--surface-2); display: flex; justify-content: flex-end; gap: .5rem; }
  `]
})
export class ModalComponent {
  @Input() open = false;
  @Input() title = '';
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() closeOnBackdrop = true;
  @Output() closed = new EventEmitter<void>();

  onBackdrop(event: MouseEvent): void {
    if (this.closeOnBackdrop && event.target === event.currentTarget) this.closed.emit();
  }
}
