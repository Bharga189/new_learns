import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { InterceptorDemoService } from './interceptor-demo.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const demo = inject(InterceptorDemoService);

  if (demo.authEnabled()) {
    req = req.clone({
      setHeaders: { Authorization: 'Bearer demo-token-123' },
    });
    demo.log('request', `Auth interceptor added Authorization to ${req.method} ${req.url}`);
  }

  return next(req);
};
