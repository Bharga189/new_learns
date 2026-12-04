import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { SESSION_STORAGE_KEY } from '../../core/auth/auth.models';
import { Tasks } from './tasks';

describe('Tasks', () => {
  beforeEach(async () => {
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        token: 'token-1',
        user: { email: 'demo@example.com', name: 'Demo User' },
      }),
    );

    await TestBed.configureTestingModule({
      imports: [Tasks],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    localStorage.clear();
  });

  it('renders the tasks returned by the API', async () => {
    const fixture = TestBed.createComponent(Tasks);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    http.expectOne('/api/tasks').flush([
      { id: 1, title: 'Write docs', owner: 'Ada', done: false, notes: '' },
      { id: 2, title: 'Ship demo', owner: 'Grace', done: true, notes: '' },
    ]);
    await fixture.whenStable();
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelectorAll('[data-testid="task-item"]').length).toBe(2);
    expect(element.textContent).toContain('Write docs');
    expect(element.textContent).toContain('demo@example.com');
  });

  it('shows a retryable error when the request fails', async () => {
    const fixture = TestBed.createComponent(Tasks);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    http
      .expectOne('/api/tasks')
      .flush({ message: 'boom' }, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();
    fixture.detectChanges();

    const alert = (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('Could not load tasks.');
  });

  it('optimistically toggles a task and reconciles with the server response', async () => {
    const fixture = TestBed.createComponent(Tasks);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    http.expectOne('/api/tasks').flush([
      { id: 1, title: 'Write docs', owner: 'Ada', done: false, notes: '' },
    ]);
    await fixture.whenStable();
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('[aria-label="Mark Write docs as done"]')
      ?.click();
    fixture.detectChanges();

    // Optimistic state is visible before the PATCH response arrives.
    const firstItem = (fixture.nativeElement as HTMLElement).querySelector('[data-testid="task-item"]');
    expect(firstItem?.classList.contains('done')).toBe(true);

    const patch = http.expectOne('/api/tasks/1');
    expect(patch.request.method).toBe('PATCH');
    expect(patch.request.body).toEqual({ done: true });
    patch.flush({ id: 1, title: 'Write docs', owner: 'Ada', done: true });
    fixture.detectChanges();

    expect(firstItem?.classList.contains('done')).toBe(true);
  });

  it('rolls back an optimistic toggle when the PATCH fails', async () => {
    const fixture = TestBed.createComponent(Tasks);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    http.expectOne('/api/tasks').flush([
      { id: 1, title: 'Write docs', owner: 'Ada', done: false, notes: '' },
    ]);
    await fixture.whenStable();
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('[aria-label="Mark Write docs as done"]')
      ?.click();
    fixture.detectChanges();

    http
      .expectOne('/api/tasks/1')
      .flush({ message: 'boom' }, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('[data-testid="task-item"]')?.classList.contains('done')).toBe(false);
    expect(element.querySelector('[role="alert"]')?.textContent).toContain('Could not update that task.');
  });
});
