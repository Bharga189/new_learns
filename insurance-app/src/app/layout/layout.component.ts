import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { AuthService } from '../core/auth/auth.service';
import { ThemeService } from '../core/services/theme.service';
import { User } from '../core/models/insurance.models';

@Component({
  selector: 'app-layout',
  standalone: false,
  template: `
    <div class="shell">
      <app-sidebar [open]="sidebarOpen" (navigate)="sidebarOpen = false"></app-sidebar>
      <div class="main">
        <app-topbar
          [user]="user"
          (toggleSidebar)="sidebarOpen = !sidebarOpen"
          (toggleTheme)="theme.toggle()"
          (logout)="logout()"
        ></app-topbar>
        <main class="content">
          <router-outlet></router-outlet>
        </main>
      </div>
      <div class="scrim" *ngIf="sidebarOpen" (click)="sidebarOpen = false"></div>
    </div>
  `,
  styles: [`
    .shell { display: flex; min-height: 100vh; }
    .main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .content { flex: 1; padding: 1.25rem; }
    .scrim { display: none; }
    @media (max-width: 860px) {
      .scrim { display: block; position: fixed; inset: 0; background: rgba(15,23,42,.45); z-index: 45; }
      .content { padding: 1rem; }
    }
  `]
})
export class LayoutComponent implements OnInit, OnDestroy {
  sidebarOpen = false;
  user: User | null = null;
  private destroy$ = new Subject<void>();

  constructor(
    public auth: AuthService,
    public theme: ThemeService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.auth.currentUser$.pipe(takeUntil(this.destroy$)).subscribe((user) => (this.user = user));
  }

  logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/auth/login');
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
