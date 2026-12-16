import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

const API_PREFIX = `${environment.apiUrl}/`;
const LOGIN_URL = `${environment.apiUrl}/auth/login`;

/** Adds the Bearer token to requests to this API, and signs the user out if the API rejects it. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token;
  if (!token || !req.url.startsWith(API_PREFIX)) return next(req);

  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    tap({
      error: (error: unknown) => {
        const unauthorised = error instanceof HttpErrorResponse && error.status === 401;
        // A 401 from login means a wrong password. A changed token means the user has since
        // signed in again.
        if (unauthorised && req.url !== LOGIN_URL && auth.token === token) auth.logout();
      },
    }),
  );
};
