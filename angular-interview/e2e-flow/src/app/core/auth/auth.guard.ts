import { inject } from '@angular/core';
import { Router } from '@angular/router';
import type { CanActivateFn } from '@angular/router';

import { AuthStore } from './auth.store';

/**
 * Runs after the router has matched a route but before the component is created.
 * Returning a UrlTree cancels navigation and redirects; the current URL is kept
 * in `returnUrl` so the login page can send the user back afterwards.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthStore);
  const router = inject(Router);

  return auth.isAuthenticated()
    ? true
    : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};
