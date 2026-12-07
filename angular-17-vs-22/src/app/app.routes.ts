import { Routes } from '@angular/router';
import { authGuard } from './pages/di/auth.guard';
import { demoGuard, demoResolver } from './pages/routing/routing';

export const routes: Routes = [
  {
    path: '',
    title: 'Angular 17 → 22 | Feature Showcase',
    loadComponent: () => import('./pages/home/home').then((m) => m.HomePage),
  },
  {
    path: 'control-flow',
    title: 'Control Flow | Angular 17 → 22',
    loadComponent: () =>
      import('./pages/control-flow/control-flow').then((m) => m.ControlFlowPage),
  },
  {
    path: 'signals',
    title: 'Signals | Angular 17 → 22',
    loadComponent: () => import('./pages/signals/signals').then((m) => m.SignalsPage),
  },
  {
    path: 'parent-child',
    title: 'Parent & Child | Angular 17 → 22',
    loadComponent: () =>
      import('./pages/parent-child/parent-child').then((m) => m.ParentChildPage),
  },
  {
    path: 'pipes',
    title: 'Custom Pipes | Angular 17 → 22',
    loadComponent: () => import('./pages/pipes/pipes').then((m) => m.PipesPage),
  },
  {
    path: 'http',
    title: 'HTTP & Data | Angular 17 → 22',
    loadComponent: () => import('./pages/http/http').then((m) => m.HttpPage),
  },
  {
    path: 'interceptors',
    title: 'Interceptors | Angular 17 → 22',
    loadComponent: () =>
      import('./pages/interceptors/interceptors').then((m) => m.InterceptorsPage),
  },
  {
    path: 'standalone',
    title: 'Standalone & DI | Angular 17 → 22',
    loadComponent: () => import('./pages/di/di').then((m) => m.DiPage),
  },
  {
    path: 'defer',
    title: 'Deferred Views | Angular 17 → 22',
    loadComponent: () => import('./pages/defer/defer').then((m) => m.DeferPage),
  },
  {
    path: 'resources',
    title: 'Resources | Angular 17 → 22',
    loadComponent: () => import('./pages/resources/resources').then((m) => m.ResourcesPage),
  },
  {
    path: 'forms',
    title: 'Signal Forms | Angular 17 → 22',
    loadComponent: () => import('./pages/forms/forms').then((m) => m.FormsPage),
  },
  {
    path: 'zoneless',
    title: 'Zoneless | Angular 17 → 22',
    loadComponent: () => import('./pages/zoneless/zoneless').then((m) => m.ZonelessPage),
  },
  {
    path: 'ssr',
    title: 'SSR & Hydration | Angular 17 → 22',
    loadComponent: () => import('./pages/ssr/ssr').then((m) => m.SsrPage),
  },
  {
    path: 'migration',
    title: 'Tooling & Migration | Angular 17 → 22',
    loadComponent: () => import('./pages/migration/migration').then((m) => m.MigrationPage),
  },
  {
    path: 'protected',
    title: 'Protected Area | Angular 17 → 22',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/di/protected').then((m) => m.ProtectedPage),
  },
  {
    path: 'notifications',
    title: 'Notifications | Angular 17 → 22',
    loadComponent: () => import('./pages/notifications/notifications').then((m) => m.NotificationsPage),
  },
  {
    path: 'routing',
    title: 'Routing | Angular 17 → 22',
    loadComponent: () => import('./pages/routing/routing').then((m) => m.RoutingShellPage),
    children: [
      {
        path: '',
        title: 'Routing | Angular 17 → 22',
        loadComponent: () => import('./pages/routing/routing').then((m) => m.RoutingOverviewPage),
      },
      {
        path: 'detail/:id',
        title: 'Routing Detail | Angular 17 → 22',
        loadComponent: () => import('./pages/routing/routing').then((m) => m.RoutingDetailPage),
      },
      {
        path: 'query',
        title: 'Routing Query | Angular 17 → 22',
        loadComponent: () => import('./pages/routing/routing').then((m) => m.RoutingQueryPage),
      },
      {
        path: 'guarded',
        title: 'Routing Guarded | Angular 17 → 22',
        canActivate: [demoGuard],
        loadComponent: () => import('./pages/routing/routing').then((m) => m.RoutingGuardedPage),
      },
      {
        path: 'resolved',
        title: 'Routing Resolved | Angular 17 → 22',
        resolve: { data: demoResolver },
        loadComponent: () => import('./pages/routing/routing').then((m) => m.RoutingResolvedPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
