import { HttpEvent, HttpHandlerFn, HttpInterceptorFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';
import { InterceptorDemoService } from './interceptor-demo.service';

export const cacheInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
): Observable<HttpEvent<unknown>> => {
  const demo = inject(InterceptorDemoService);

  if (!demo.cacheEnabled() || req.method !== 'GET' || !req.url.includes('data/plans.json')) {
    return next(req);
  }

  const cached = demo.cachedPlans();
  if (cached) {
    demo.markCacheHit(true);
    demo.log('cache', `Cache hit for ${req.url}`);
    return of(new HttpResponse({ body: cached, status: 200, statusText: 'OK' }));
  }

  demo.markCacheHit(false);
  return next(req).pipe(
    tap((event) => {
      if (event instanceof HttpResponse && Array.isArray(event.body)) {
        demo.cachedPlans.set(event.body);
        demo.setCached(event.body);
        demo.log('cache', `Cached ${event.body.length} plans from network`);
      }
    }),
  );
};
