import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { retry } from 'rxjs';
import { InterceptorDemoService } from './interceptor-demo.service';

export const retryInterceptor: HttpInterceptorFn = (req, next) => {
  const demo = inject(InterceptorDemoService);
  if (!demo.retryEnabled()) {
    return next(req);
  }

  demo.log('request', `Retry interceptor active for ${req.method} ${req.url}`);
  return next(req).pipe(retry(1));
};
