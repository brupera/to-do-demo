import { Injectable } from '@angular/core';
import { EMPTY, type Observable } from 'rxjs';

export interface User {
  id: string;
  name: string;
  email: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly token: string | null = null;

  register(_details: {
    name: string;
    email: string;
    password: string;
  }): Observable<{ message: string }> {
    return EMPTY;
  }

  login(_credentials: { email: string; password: string }): Observable<User> {
    return EMPTY;
  }

  currentUser(): Observable<User> {
    return EMPTY;
  }

  hasValidToken(): boolean {
    return false;
  }

  logout(): void {
    // Not implemented yet.
  }
}
