import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-button',
  standalone: false,
  template: `
    <button
      [type]="type"
      [class]="'btn btn-' + variant + ' btn-' + size"
      [disabled]="disabled || loading"
      (click)="onClick($event)"
    >
      <span class="spinner" *ngIf="loading"></span>
      <ng-content></ng-content>
    </button>
  `,
  styles: [`
    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: .5rem;
      border: 1px solid transparent; border-radius: 9px; cursor: pointer;
      font-weight: 600; line-height: 1; transition: all .15s ease; white-space: nowrap;
    }
    .btn:disabled { opacity: .55; cursor: not-allowed; }
    .btn-sm { padding: .45rem .75rem; font-size: .8125rem; }
    .btn-md { padding: .65rem 1rem; font-size: .875rem; }
    .btn-primary { background: var(--brand-600); color: #fff; }
    .btn-primary:hover:not(:disabled) { background: var(--brand-700); }
    .btn-secondary { background: var(--surface); color: var(--text); border-color: var(--border); }
    .btn-secondary:hover:not(:disabled) { background: var(--surface-2); }
    .btn-danger { background: var(--danger); color: #fff; }
    .btn-danger:hover:not(:disabled) { filter: brightness(0.92); }
    .btn-ghost { background: transparent; color: var(--brand-600); }
    .btn-ghost:hover:not(:disabled) { background: var(--brand-50); }
    .spinner {
      width: 14px; height: 14px; border: 2px solid currentColor;
      border-right-color: transparent; border-radius: 50%;
      animation: spin .65s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
  `]
})
export class ButtonComponent {
  @Input() variant: 'primary' | 'secondary' | 'danger' | 'ghost' = 'primary';
  @Input() size: 'sm' | 'md' = 'md';
  @Input() type: 'button' | 'submit' | 'reset' = 'button';
  @Input() disabled = false;
  @Input() loading = false;

  onClick(event: MouseEvent): void {
    if (this.disabled || this.loading) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }
}
