import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { map, type Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

const TOKEN_KEY = 'token';
const AUTH_URL = `${environment.apiUrl}/auth`;

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface Credentials {
  email: string;
  password: string;
}

export interface Registration extends Credentials {
  name: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  get token(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  /** The answer is the same for new and known emails, so this does not sign the user in. */
  register(registration: Registration): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${AUTH_URL}/register`, registration);
  }

  login(credentials: Credentials): Observable<User> {
    return this.http.post<{ token: string; user: User }>(`${AUTH_URL}/login`, credentials).pipe(
      tap(({ token }) => localStorage.setItem(TOKEN_KEY, token)),
      map(({ user }) => user),
    );
  }

  currentUser(): Observable<User> {
    return this.http.get<{ user: User }>(`${AUTH_URL}/me`).pipe(map(({ user }) => user));
  }

  /** Only decides which page to show. The API checks the token properly on every request. */
  hasValidToken(): boolean {
    const expiry = this.token ? readExpiry(this.token) : null;
    return expiry !== null && expiry > Date.now();
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    void this.router.navigateByUrl('/signin');
  }
}

/** Returns a JWT's expiry in milliseconds, or null if it cannot be read. */
function readExpiry(token: string): number | null {
  try {
    const claims = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(claims));
    return typeof exp === 'number' ? exp * 1000 : null;
  } catch {
    return null;
  }
}
