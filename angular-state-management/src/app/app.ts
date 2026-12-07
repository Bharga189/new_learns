import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

interface NavLink {
  path: string;
  label: string;
  exact?: boolean;
  badge?: string;
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly links: NavLink[] = [
    { path: '/', label: 'Overview', exact: true },
    { path: '/local', label: 'Local state' },
    { path: '/store', label: 'Shared store' },
    { path: '/ngrx', label: 'NgRx Signals', badge: 'lib' },
    { path: '/realtime', label: 'Realtime', badge: 'live' },
    { path: '/concepts', label: 'Concepts & cheat sheet' },
  ];
}
