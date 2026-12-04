import { Routes } from '@angular/router';

import { authGuard } from './core/auth/auth.guard';
import { taskResolver } from './core/tasks/task.resolver';
import { unsavedChangesGuard } from './core/tasks/unsaved-changes.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'tasks' },
  {
    path: 'login',
    title: 'Sign in · Taskboard',
    loadComponent: () => import('./features/login/login').then((m) => m.Login),
  },
  {
    path: 'tasks',
    title: 'Team tasks · Taskboard',
    canActivate: [authGuard],
    loadComponent: () => import('./features/tasks/tasks').then((m) => m.Tasks),
  },
  {
    path: 'tasks/:id',
    title: 'Task detail · Taskboard',
    canActivate: [authGuard],
    resolve: { task: taskResolver },
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./features/task-detail/task-detail').then((m) => m.TaskDetail),
  },
  { path: '**', redirectTo: 'tasks' },
];
