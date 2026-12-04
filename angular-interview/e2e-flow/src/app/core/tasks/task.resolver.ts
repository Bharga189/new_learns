import { inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ResolveFn } from '@angular/router';

import type { Task } from './tasks.service';

/** Preloads a task before the detail route activates. */
export const taskResolver: ResolveFn<Task> = (route) => {
  const http = inject(HttpClient);
  const id = route.paramMap.get('id');
  return http.get<Task>(`/api/tasks/${id}`);
};
