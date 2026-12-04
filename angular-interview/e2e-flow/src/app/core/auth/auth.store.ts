import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';
import type { Observable } from 'rxjs';

import type { Credentials, Session, User } from './auth.models';
import { SESSION_STORAGE_KEY } from './auth.models';

/**
 * The single source of truth for "who is signed in".
 *
 * State lives in one private signal; every consumer reads derived signals, so a
 * login or logout refreshes the header, the guard and every screen at once.
 */
@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly http = inject(HttpClient);

  private readonly session = signal<Session | null>(readStoredSession());

  readonly user = computed<User | null>(() => this.session()?.user ?? null);
  readonly token = computed<string | null>(() => this.session()?.token ?? null);
  readonly isAuthenticated = computed<boolean>(() => this.session() !== null);

  /** POST /api/login, then persist the session. Errors are left to the caller. */
  login(credentials: Credentials): Observable<Session> {
    return this.http
      .post<Session>('/api/login', credentials)
      .pipe(tap((session) => this.write(session)));
  }

  logout(): void {
    this.write(null);
  }

  private write(session: Session | null): void {
    this.session.set(session);

    if (session) {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  }
}

function readStoredSession(): Session | null {
  const raw = localStorage.getItem(SESSION_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as Session;
  } catch {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    return null;
  }
}
