import { Component, EventEmitter, Input, Output } from '@angular/core';
import { User } from '../../core/models/insurance.models';

@Component({
  selector: 'app-topbar',
  standalone: false,
  template: `
    <header class="topbar">
      <button class="icon-btn mobile-only" type="button" aria-label="Open navigation" (click)="toggleSidebar.emit()">☰</button>
      <div class="brand-mobile">🛡️ SafeGuard</div>
      <div class="spacer"></div>
      <button class="icon-btn" type="button" title="Toggle theme" (click)="toggleTheme.emit()">🌓</button>
      <button class="icon-btn" type="button" title="Notifications">🔔</button>
      <div class="user-menu" appClickOutside (appClickOutside)="menuOpen = false">
        <button class="user-btn" type="button" (click)="menuOpen = !menuOpen">
          <span class="avatar">{{ initials }}</span>
          <span class="user-meta">
            <strong>{{ user?.name ?? 'Guest' }}</strong>
            <small>{{ user?.role ?? '' }}</small>
          </span>
          <span class="chev">▾</span>
        </button>
        <div class="dropdown" *ngIf="menuOpen">
          <a class="item" href="javascript:void(0)">My profile</a>
          <a class="item" href="javascript:void(0)">Settings</a>
          <button class="item danger" type="button" (click)="logout.emit()">Sign out</button>
        </div>
      </div>
    </header>
  `,
  styles: [`
    .topbar {
      display: flex; align-items: center; gap: .5rem; padding: .75rem 1.25rem;
      background: var(--surface); border-bottom: 1px solid var(--border); position: sticky; top: 0; z-index: 30;
    }
    .brand-mobile { font-weight: 800; }
    .mobile-only { display: none; }
    .icon-btn {
      width: 38px; height: 38px; border-radius: 9px; border: 1px solid transparent;
      background: transparent; color: var(--text); cursor: pointer; font-size: 1rem;
    }
    .icon-btn:hover { background: var(--surface-2); border-color: var(--border); }
    .user-menu { position: relative; margin-left: .25rem; }
    .user-btn {
      display: flex; align-items: center; gap: .55rem; border: 1px solid transparent;
      background: transparent; cursor: pointer; padding: .25rem .4rem; border-radius: 10px; color: var(--text);
    }
    .user-btn:hover { background: var(--surface-2); border-color: var(--border); }
    .avatar {
      width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center;
      background: var(--brand-100); color: var(--brand-700); font-weight: 800; font-size: .8rem;
    }
    .user-meta { display: grid; text-align: left; line-height: 1.15; }
    .user-meta strong { font-size: .82rem; }
    .user-meta small { color: var(--muted); text-transform: capitalize; }
    .chev { color: var(--muted); font-size: .7rem; }
    .dropdown {
      position: absolute; right: 0; top: calc(100% + .4rem); min-width: 180px; padding: .35rem;
      background: var(--surface); border: 1px solid var(--border); border-radius: 10px;
      box-shadow: var(--shadow); display: grid; z-index: 40;
    }
    .item { display: block; width: 100%; text-align: left; padding: .55rem .65rem; border: 0; background: none; border-radius: 7px; font-size: .85rem; color: var(--text); cursor: pointer; text-decoration: none; }
    .item:hover { background: var(--surface-2); }
    .item.danger { color: var(--danger); }
    @media (max-width: 860px) {
      .mobile-only { display: inline-grid; place-items: center; }
      .user-meta { display: none; }
    }
  `]
})
export class TopbarComponent {
  @Input() user: User | null = null;
  @Output() toggleSidebar = new EventEmitter<void>();
  @Output() toggleTheme = new EventEmitter<void>();
  @Output() logout = new EventEmitter<void>();
  menuOpen = false;

  get initials(): string {
    if (!this.user?.name) return '?';
    return this.user.name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase();
  }
}
