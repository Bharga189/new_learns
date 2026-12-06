import { Component } from '@angular/core';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-toast-container',
  standalone: false,
  template: `
    <div class="toasts">
      <div *ngFor="let message of notifications.messages$ | async" class="toast" [class]="'toast-' + message.type">
        <span>{{ message.text }}</span>
        <button type="button" (click)="notifications.dismiss(message.id)">✕</button>
      </div>
    </div>
  `,
  styles: [`
    .toasts { position: fixed; right: 1rem; bottom: 1rem; z-index: 100; display: grid; gap: .5rem; max-width: min(380px, calc(100vw - 2rem)); }
    .toast {
      display: flex; align-items: flex-start; gap: .75rem; padding: .75rem .9rem;
      border-radius: 10px; background: var(--surface); border: 1px solid var(--border);
      box-shadow: var(--shadow); font-size: .85rem; animation: fade-in .2s ease-out;
    }
    .toast button { border: 0; background: transparent; cursor: pointer; color: var(--muted); }
    .toast-success { border-left: 4px solid var(--success); }
    .toast-error { border-left: 4px solid var(--danger); }
    .toast-info { border-left: 4px solid var(--info); }
  `]
})
export class ToastContainerComponent {
  constructor(public notifications: NotificationService) {}
}
