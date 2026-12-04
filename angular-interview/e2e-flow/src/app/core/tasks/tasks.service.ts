import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import type { Observable } from 'rxjs';

export interface Task {
  id: number;
  title: string;
  owner: string;
  done: boolean;
  notes: string;
}

/** Thin data-access layer: components never build URLs themselves. */
@Injectable({ providedIn: 'root' })
export class TasksService {
  private readonly http = inject(HttpClient);

  list(): Observable<Task[]> {
    return this.http.get<Task[]>('/api/tasks');
  }

  setDone(id: number, done: boolean): Observable<Task> {
    return this.http.patch<Task>(`/api/tasks/${id}`, { done });
  }
}
