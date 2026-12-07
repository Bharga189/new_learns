import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Angular State Management | 17 vs 22',
    loadComponent: () => import('./pages/home/home').then((m) => m.HomePage),
  },
  {
    path: 'local',
    title: 'Local state | Angular State Management',
    loadComponent: () => import('./pages/local/local').then((m) => m.LocalStatePage),
  },
  {
    path: 'store',
    title: 'Shared store | Angular State Management',
    loadComponent: () => import('./pages/store/store').then((m) => m.StorePage),
  },
  {
    path: 'ngrx',
    title: 'NgRx Signals store | Angular State Management',
    loadComponent: () => import('./pages/ngrx/ngrx').then((m) => m.NgRxPage),
  },
  {
    path: 'realtime',
    title: 'Realtime state | Angular State Management',
    loadComponent: () => import('./pages/realtime/realtime').then((m) => m.RealtimePage),
  },
  {
    path: 'concepts',
    title: 'Concepts & cheat sheet | Angular State Management',
    loadComponent: () => import('./pages/concepts/concepts').then((m) => m.ConceptsPage),
  },
  { path: '**', redirectTo: '' },
];
