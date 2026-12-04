import { Component, inject, signal } from '@angular/core';
import { HttpClient, httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';

import { AuthStore } from '../../core/auth/auth.store';
import type { Task } from '../../core/tasks/tasks.service';

@Component({
  selector: 'app-tasks',
  imports: [RouterLink],
  templateUrl: './tasks.html',
  styleUrl: './tasks.css',
})
export class Tasks {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthStore);

  readonly user = this.auth.user;

  /**
   * httpResource (experimental in Angular 21, stable in v22) owns the GET
   * lifecycle: loading/error/value/reload come from the resource itself.
   */
  readonly tasksResource = httpResource<Task[]>(() => '/api/tasks', {
    defaultValue: [],
  });

  readonly actionError = signal<string | null>(null);

  reload(): void {
    this.actionError.set(null);
    this.tasksResource.reload();
  }

  toggle(task: Task): void {
    this.actionError.set(null);
    const previous = this.tasksResource.value();

    // Optimistic update: flip locally, then reconcile with the server response.
    this.tasksResource.update((list) =>
      list.map((item) => (item.id === task.id ? { ...item, done: !item.done } : item)),
    );

    this.http.patch<Task>(`/api/tasks/${task.id}`, { done: !task.done }).subscribe({
      next: (updated) =>
        this.tasksResource.update((list) =>
          list.map((item) => (item.id === updated.id ? updated : item)),
        ),
      error: () => {
        this.tasksResource.set(previous);
        this.actionError.set('Could not update that task. Please try again.');
      },
    });
  }

  toggleLabel(task: Task): string {
    return `Mark ${task.title} as ${task.done ? 'open' : 'done'}`;
  }
}
