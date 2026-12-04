import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { authInterceptor } from './auth.interceptor';
import { SESSION_STORAGE_KEY } from './auth.models';
import { AuthStore } from './auth.store';

const storedSession = JSON.stringify({
  token: 'token-1',
  user: { email: 'demo@example.com', name: 'Demo User' },
});

describe('AuthStore', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('persists the session after a successful login', () => {
    const store = TestBed.inject(AuthStore);
    const http = TestBed.inject(HttpTestingController);

    expect(store.isAuthenticated()).toBe(false);

    store.login({ email: 'demo@example.com', password: 'password' }).subscribe();

    const request = http.expectOne('/api/login');
    expect(request.request.method).toBe('POST');
    request.flush({ token: 'token-1', user: { email: 'demo@example.com', name: 'Demo User' } });

    expect(store.isAuthenticated()).toBe(true);
    expect(store.user()?.name).toBe('Demo User');
    expect(JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) ?? 'null')).toMatchObject({
      token: 'token-1',
    });
  });

  it('restores a stored session and clears it on logout', () => {
    localStorage.setItem(SESSION_STORAGE_KEY, storedSession);

    const store = TestBed.inject(AuthStore);
    expect(store.isAuthenticated()).toBe(true);

    store.logout();

    expect(store.isAuthenticated()).toBe(false);
    expect(store.user()).toBeNull();
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });
});

describe('authInterceptor', () => {
  beforeEach(() => {
    localStorage.setItem(SESSION_STORAGE_KEY, storedSession);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('attaches the bearer token to API requests', () => {
    const http = TestBed.inject(HttpClient);

    http.get('/api/tasks').subscribe();
    const request = TestBed.inject(HttpTestingController).expectOne('/api/tasks');

    expect(request.request.headers.get('Authorization')).toBe('Bearer token-1');
    request.flush([]);
  });

  it('clears the session when the API rejects the token', () => {
    const http = TestBed.inject(HttpClient);
    const store = TestBed.inject(AuthStore);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    http.get('/api/tasks').subscribe({ error: () => undefined });
    TestBed.inject(HttpTestingController)
      .expectOne('/api/tasks')
      .flush({ message: 'expired' }, { status: 401, statusText: 'Unauthorized' });

    expect(store.isAuthenticated()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/login'], expect.anything());
  });
});
