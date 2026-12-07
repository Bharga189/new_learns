import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthDemoService } from './auth-demo.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthDemoService);
  const router = inject(Router);

  if (auth.isLoggedIn()) {
    auth.log('Route guard allowed /protected');
    return true;
  }

  auth.log('Route guard blocked /protected');
  return router.createUrlTree(['/standalone'], { queryParams: { denied: 1 } });
};
