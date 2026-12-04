import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import type { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';

import { AuthStore } from './auth.store';

/**
 * Two jobs, one place:
 * 1. attach `Authorization: Bearer <token>` to API calls while signed in;
 * 2. if the API answers 401 for a request that carried a token, the session is
 *    stale — clear it and send the user to the login page.
 *
 * The login request has no token yet, so a wrong password never triggers the
 * redirect: the login page shows its own inline error instead.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthStore);
  const router = inject(Router);
  const token = auth.token();

  const request =
    token && req.url.startsWith('/api')
      ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : req;

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && token) {
        auth.logout();
        void router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
      }

      return throwError(() => error);
    }),
  );
};
