import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize, tap } from 'rxjs';
import { InterceptorDemoService } from './interceptor-demo.service';

export const loggingInterceptor: HttpInterceptorFn = (req, next) => {
  const demo = inject(InterceptorDemoService);
  if (!demo.loggingEnabled()) {
    return next(req);
  }

  const started = Date.now();
  demo.log('request', `→ ${req.method} ${req.url}`);

  return next(req).pipe(
    tap({
      next: () => demo.log('response', `← ${req.method} ${req.url} (${Date.now() - started}ms)`),
      error: (error) => demo.log('error', `✖ ${req.method} ${req.url} (${Date.now() - started}ms): ${error?.message ?? error}`),
    }),
    finalize(() => {
      // Ensure timing is recorded even if the stream is unsubscribed.
    }),
  );
};
