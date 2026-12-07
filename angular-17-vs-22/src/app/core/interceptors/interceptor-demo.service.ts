import { Injectable, signal } from '@angular/core';

export interface InterceptorLogEntry {
  id: number;
  phase: 'request' | 'response' | 'error' | 'cache';
  message: string;
  at: string;
}

@Injectable({ providedIn: 'root' })
export class InterceptorDemoService {
  readonly authEnabled = signal(true);
  readonly loggingEnabled = signal(true);
  readonly retryEnabled = signal(false);
  readonly cacheEnabled = signal(false);

  readonly logs = signal<InterceptorLogEntry[]>([]);
  readonly cacheHit = signal(false);
  readonly cachedCount = signal(0);
  readonly cachedPlans = signal<unknown[] | null>(null);

  private logId = 0;

  log(phase: InterceptorLogEntry['phase'], message: string): void {
    const entry: InterceptorLogEntry = {
      id: ++this.logId,
      phase,
      message,
      at: new Date().toLocaleTimeString(),
    };
    this.logs.update((entries) => [entry, ...entries].slice(0, 40));
  }

  clearLogs(): void {
    this.logs.set([]);
  }

  setCached(plans: unknown[]): void {
    this.cachedCount.set(plans.length);
  }

  markCacheHit(hit: boolean): void {
    this.cacheHit.set(hit);
  }

  clearCache(): void {
    this.cachedPlans.set(null);
    this.cachedCount.set(0);
    this.cacheHit.set(false);
    this.log('cache', 'Cache cleared');
  }
}
