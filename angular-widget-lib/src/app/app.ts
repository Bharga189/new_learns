import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="bar">
      <h1>Angular Widget Library</h1>
      <nav>
        <a routerLink="/showcase" routerLinkActive="active">Showcase</a>
        <a routerLink="/isolation" routerLinkActive="active">Isolation</a>
        <a routerLink="/cd-demo" routerLinkActive="active">CD Demo</a>
        <a routerLink="/offline" routerLinkActive="active">Offline</a>
      </nav>
    </header>
    <main>
      <router-outlet />
    </main>
  `,
  styles: `
    .bar { display: flex; justify-content: space-between; align-items: center; padding: 0.75rem 1rem; border-bottom: 1px solid var(--color-border); background: var(--color-surface); }
    h1 { margin: 0; font-size: 1.1rem; }
    nav { display: flex; gap: 0.5rem; }
    nav a { padding: 0.4rem 0.75rem; border-radius: var(--radius); text-decoration: none; color: var(--color-text); }
    nav a.active { background: var(--color-primary); color: #fff; }
    main { padding: 1rem; }
  `,
})
export class App {}