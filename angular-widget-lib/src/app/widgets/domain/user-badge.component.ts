import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { UserStore } from '../../core/user.store';

@Component({
  selector: 'app-user-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="badge">
      @if (store.isLoggedIn()) {
        <span class="avatar">{{ store.user()!.name.charAt(0) }}</span>
        <span class="name">{{ store.displayName() }}</span>
        <span class="role">{{ store.user()!.role }}</span>
      } @else {
        <span class="guest">Guest</span>
      }
      <button class="action" (click)="toggle()">
        {{ store.isLoggedIn() ? 'Sign out' : 'Sign in' }}
      </button>
    </div>
  `,
  styles: `
    .badge { display: flex; align-items: center; gap: 0.5rem; padding: 0.4rem 0.75rem; border: 1px solid var(--color-border); border-radius: 999px; background: var(--color-surface); font-size: 0.85rem; }
    .avatar { width: 24px; height: 24px; border-radius: 50%; background: var(--color-primary); color: #fff; display: grid; place-items: center; font-weight: 700; }
    .role { font-size: 0.7rem; color: var(--color-muted); }
    .action { margin-left: auto; padding: 0.25rem 0.5rem; border: 1px solid var(--color-border); border-radius: var(--radius); background: transparent; cursor: pointer; font-size: 0.75rem; }
  `,
})
export class UserBadgeComponent {
  readonly store = inject(UserStore);
  private readonly demoUser = {
    id: 'u1',
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    role: 'admin' as const,
  };

  protected toggle(): void {
    if (this.store.isLoggedIn()) {
      this.store.clear();
    } else {
      this.store.setUser(this.demoUser);
    }
  }
}