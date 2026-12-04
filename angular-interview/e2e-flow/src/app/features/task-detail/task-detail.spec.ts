import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';

import { TaskDetail } from './task-detail';

describe('TaskDetail', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TaskDetail],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              data: {
                task: { id: 1, title: 'Review signup flow', owner: 'Ada', done: false, notes: 'Initial' },
              },
            },
          },
        },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  it('marks the form dirty and saves notes', () => {
    const fixture = TestBed.createComponent(TaskDetail);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    expect(component.hasUnsavedChanges()).toBe(false);

    component.onNotesChange('Updated notes');
    fixture.detectChanges();
    expect(component.hasUnsavedChanges()).toBe(true);

    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('[data-testid="save-notes"]')
      ?.click();

    const http = TestBed.inject(HttpTestingController);
    const patch = http.expectOne('/api/tasks/1');
    expect(patch.request.method).toBe('PATCH');
    expect(patch.request.body).toEqual({ notes: 'Updated notes' });
    patch.flush({ id: 1, title: 'Review signup flow', owner: 'Ada', done: false, notes: 'Updated notes' });
    fixture.detectChanges();

    expect(component.hasUnsavedChanges()).toBe(false);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Notes saved.');
  });
});
