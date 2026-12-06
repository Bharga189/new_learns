import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, delay, map, of, tap, throwError } from 'rxjs';
import { StorageService } from '../services/storage.service';
import { User, UserRole } from '../models/insurance.models';

const SESSION_KEY = 'safeguard.session';

const DEMO_USERS: { email: string; password: string; user: User }[] = [
  {
    email: 'admin@safeguard.io', password: 'admin123',
    user: { id: 'u1', name: 'Priya Nair', email: 'admin@safeguard.io', role: 'admin', token: 'demo-admin-token' }
  },
  {
    email: 'agent@safeguard.io', password: 'agent123',
    user: { id: 'u2', name: 'Marcus Lee', email: 'agent@safeguard.io', role: 'agent', token: 'demo-agent-token' }
  },
  {
    email: 'customer@safeguard.io', password: 'customer123',
    user: { id: 'u3', name: 'Aarav Sharma', email: 'customer@safeguard.io', role: 'customer', token: 'demo-customer-token' }
  }
];

@Injectable({ providedIn: 'root' })
export class AuthService {
  private currentUser: BehaviorSubject<User | null>;
  readonly currentUser$: Observable<User | null>;
  readonly isAuthenticated$: Observable<boolean>;
  readonly role$: Observable<UserRole | null>;

  constructor(private storage: StorageService) {
    this.currentUser = new BehaviorSubject<User | null>(this.restoreSession());
    this.currentUser$ = this.currentUser.asObservable();
    this.isAuthenticated$ = this.currentUser$.pipe(map((u) => !!u));
    this.role$ = this.currentUser$.pipe(map((u) => u?.role ?? null));
  }

  login(email: string, password: string): Observable<User> {
    const match = DEMO_USERS.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
    );
    if (!match) {
      return throwError(() => new Error('Invalid email or password. Try one of the demo accounts shown below.'));
    }
    return of(match.user).pipe(
      delay(300),
      tap((user) => {
        this.storage.set(SESSION_KEY, user);
        this.currentUser.next(user);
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

  hasRole(...roles: UserRole[]): boolean {
    return !!this.currentUser.value && roles.includes(this.currentUser.value.role);
  }

  private restoreSession(): User | null {
    return this.storage.get<User>(SESSION_KEY) ?? null;
  }
}
