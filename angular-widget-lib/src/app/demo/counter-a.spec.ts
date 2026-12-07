import { TestBed } from '@angular/core/testing';
import { CounterAComponent } from './counter-a.component';

describe('CounterAComponent', () => {
  it('increments value and effect run count on click', () => {
    const fixture = TestBed.createComponent(CounterAComponent);
    fixture.detectChanges();
    const comp = fixture.componentInstance;
    const initialRuns = comp.runs();
    comp.inc();
    fixture.detectChanges();
    expect(comp.value()).toBe(1);
    expect(comp.runs()).toBeGreaterThan(initialRuns);
  });
});