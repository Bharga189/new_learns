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
    { path: '/control-flow', label: 'Control flow' },
    { path: '/signals', label: 'Signals' },
    { path: '/parent-child', label: 'Parent & child' },
    { path: '/pipes', label: 'Custom pipes' },
    { path: '/http', label: 'HTTP & data' },
    { path: '/interceptors', label: 'Interceptors' },
    { path: '/routing', label: 'Routing' },
    { path: '/notifications', label: 'Notifications' },
    { path: '/standalone', label: 'Standalone & DI' },
    { path: '/defer', label: 'Deferred views' },
    { path: '/resources', label: 'Resources', badge: 'stable' },
    { path: '/forms', label: 'Signal forms', badge: 'stable' },
    { path: '/zoneless', label: 'Zoneless' },
    { path: '/ssr', label: 'SSR & hydration' },
    { path: '/migration', label: 'Tooling & migration' },
  ];
}
