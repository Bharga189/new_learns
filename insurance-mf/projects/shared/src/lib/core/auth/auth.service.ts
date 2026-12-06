import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, catchError, map, tap, throwError } from 'rxjs';
import { StorageService } from '../services/storage.service';
import { API_BASE_URL } from '../config/api.config';
import { User, UserRole } from '../models/insurance.models';

const SESSION_KEY = 'safeguard.session';

interface LoginResponse {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  token: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly storage = inject(StorageService);
  private readonly baseUrl = inject(API_BASE_URL);

  private currentUser: BehaviorSubject<User | null>;
  readonly currentUser$: Observable<User | null>;
  readonly isAuthenticated$: Observable<boolean>;
  readonly role$: Observable<UserRole | null>;

  constructor() {
    this.currentUser = new BehaviorSubject<User | null>(this.restoreSession());
    this.currentUser$ = this.currentUser.asObservable();
    this.isAuthenticated$ = this.currentUser$.pipe(map((u) => !!u));
    this.role$ = this.currentUser$.pipe(map((u) => u?.role ?? null));
  }

  /** Authenticates against the auth-service and stores the issued JWT. */
  login(email: string, password: string): Observable<User> {
    return this.http.post<LoginResponse>(`${this.baseUrl}/api/auth/login`, {
      email: email.trim(),
      password
    }).pipe(
      map((response) => ({
        id: response.id,
        name: response.name,
        email: response.email,
        role: response.role,
        token: response.token
      })),
      tap((user) => {
        this.storage.set(SESSION_KEY, user);
        this.currentUser.next(user);
      }),
      catchError((error: HttpErrorResponse) => {
        if (error.status === 401) {
          return throwError(() => new Error('Invalid email or password.'));
        }
        if (error.status === 0) {
          return throwError(() => new Error('Cannot reach the SafeGuard API. Is the gateway running on port 8080?'));
        }
        return throwError(() => new Error('Sign-in failed. Please try again.'));
      })
    );
  }

  logout(): void {
    this.storage.remove(SESSION_KEY);
    this.currentUser.next(null);
  }

  get user(): User | null {
    return this.currentUser.value;
  }

  get token(): string | null {
    return this.currentUser.value?.token ?? null;
  }

  hasRole(...roles: UserRole[]): boolean {
    return !!this.currentUser.value && roles.includes(this.currentUser.value.role);
  }

  private restoreSession(): User | null {
    const user = this.storage.get<User>(SESSION_KEY);
    if (!user) return null;
    // Drop sessions saved by the old in-memory login, which used fake tokens.
    if (user.token?.split('.').length !== 3) {
      this.storage.remove(SESSION_KEY);
      return null;
    }
    return user;
  }
}
