import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'showcase', pathMatch: 'full' },
  {
    path: 'showcase',
    loadComponent: () => import('./pages/showcase.component').then((m) => m.ShowcaseComponent),
    title: 'Widget Showcase',
  },
  {
    path: 'isolation',
    loadComponent: () => import('./pages/isolation.component').then((m) => m.IsolationComponent),
    title: 'Change Detection Isolation',
  },
  {
    path: 'offline',
    loadComponent: () => import('./pages/offline.component').then((m) => m.OfflineComponent),
    title: 'Offline Persistence',
  },
  {
    path: 'cd-demo',
    loadComponent: () => import('./pages/cd-demo.component').then((m) => m.CdDemoComponent),
    title: 'Multi-Component Change Detection',
  },
];