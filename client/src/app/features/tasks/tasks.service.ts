import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

const TASKS_URL = `${environment.apiUrl}/tasks`;

export interface Task {
  id: string;
  title: string;
}

@Injectable({ providedIn: 'root' })
export class TasksService {
  private readonly http = inject(HttpClient);

  /** The signed-in user's tasks, newest first. */
  list(): Observable<Task[]> {
    return this.http.get<{ tasks: Task[] }>(TASKS_URL).pipe(map(({ tasks }) => tasks));
  }

  add(title: string): Observable<Task> {
    return this.http.post<{ task: Task }>(TASKS_URL, { title }).pipe(map(({ task }) => task));
  }
}
