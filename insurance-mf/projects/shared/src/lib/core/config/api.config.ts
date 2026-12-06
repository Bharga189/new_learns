import { InjectionToken } from '@angular/core';

/**
 * Base URL of the Spring Boot API gateway. Every feature module calls the
 * gateway through ApiService, so deployments only need to override this token
 * (for example in the shell's providers) instead of changing call sites.
 */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => 'http://localhost:8080'
});
