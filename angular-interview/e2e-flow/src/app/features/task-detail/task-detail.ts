import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';

import type { HasUnsavedChanges } from '../../core/tasks/unsaved-changes.guard';
import type { Task } from '../../core/tasks/tasks.service';

@Component({
  selector: 'app-task-detail',
  imports: [RouterLink],
  templateUrl: './task-detail.html',
  styleUrl: './task-detail.css',
})
export class TaskDetail implements HasUnsavedChanges {
  private readonly route = inject(ActivatedRoute);
  private readonly http = inject(HttpClient);

  readonly task = signal<Task>(this.route.snapshot.data['task'] as Task);
  readonly notes = signal(this.task().notes);
  readonly saving = signal(false);
  readonly saved = signal(false);
  readonly error = signal<string | null>(null);

  hasUnsavedChanges(): boolean {
    return this.notes() !== this.task().notes;
  }

  onNotesChange(value: string): void {
    this.notes.set(value);
    this.saved.set(false);
  }

  save(): void {
    this.saving.set(true);
    this.error.set(null);
    this.saved.set(false);

    const current = this.task();
    this.http.patch<Task>(`/api/tasks/${current.id}`, { notes: this.notes() }).subscribe({
      next: (updated) => {
        this.task.set(updated);
        this.notes.set(updated.notes);
        this.saving.set(false);
        this.saved.set(true);
      },
      error: () => {
        this.saving.set(false);
        this.error.set('Could not save notes. Please try again.');
      },
    });
  }
}
