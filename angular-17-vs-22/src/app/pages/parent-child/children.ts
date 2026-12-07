import { Component, EventEmitter, Input, Output, inject, input, model, output, signal } from '@angular/core';
import { ParentChildStore } from './parent-child.store';

@Component({
  selector: 'app-classic-child',
  template: `
    <div class="child">
      <span class="child-label">Classic child</span>
      <strong>{{ value }}</strong>
      <button type="button" class="btn small secondary" (click)="bump()">Emit +1</button>
    </div>
  `,
  styles: `
    .child {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      flex-wrap: wrap;
    }
    .child-label {
      color: var(--faint);
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }
  `,
})
export class ClassicChildComponent {
  @Input() value = 0;
  @Output() valueChange = new EventEmitter<number>();

  protected bump(): void {
    this.valueChange.emit(this.value + 1);
  }
}

@Component({
  selector: 'app-signal-child',
  template: `
    <div class="child">
      <span class="child-label">Signal child</span>
      <strong>{{ value() }}</strong>
      <button type="button" class="btn small secondary" (click)="bump()">Emit +1</button>
    </div>
  `,
  styles: `
    .child {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      flex-wrap: wrap;
    }
    .child-label {
      color: var(--faint);
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }
  `,
})
export class SignalChildComponent {
  readonly value = input.required<number>();
  readonly valueChange = output<number>();

  protected bump(): void {
    this.valueChange.emit(this.value() + 1);
  }
}

@Component({
  selector: 'app-model-child',
  template: `
    <div class="child">
      <span class="child-label">Model child</span>
      <strong>{{ value() }}</strong>
      <button type="button" class="btn small secondary" (click)="bump()">Update model +1</button>
    </div>
  `,
  styles: `
    .child {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      flex-wrap: wrap;
    }
    .child-label {
      color: var(--faint);
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }
  `,
})
export class ModelChildComponent {
  readonly value = model(0);

  protected bump(): void {
    this.value.update((current) => current + 1);
  }
}

@Component({
  selector: 'app-imperative-child',
  template: `
    <div class="child">
      <span class="child-label">Imperative child</span>
      <strong>{{ count() }}</strong>
      <span class="muted small">last action: {{ lastAction() }}</span>
    </div>
  `,
  styles: `
    .child {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      flex-wrap: wrap;
    }
    .child-label {
      color: var(--faint);
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }
  `,
})
export class ImperativeChildComponent {
  protected readonly count = signal(0);
  protected readonly lastAction = signal('none');

  bump(): void {
    this.count.update((value) => value + 1);
    this.lastAction.set('bump');
  }

  reset(): void {
    this.count.set(0);
    this.lastAction.set('reset by parent');
  }

  flash(): void {
    this.lastAction.set('flash by parent @ ' + new Date().toLocaleTimeString());
  }
}

@Component({
  selector: 'app-shared-store-child',
  template: `
    <div class="child">
      <span class="child-label">{{ label() }}</span>
      <strong>{{ store.count() }}</strong>
      <button type="button" class="btn small secondary" (click)="store.increment()">Increment shared</button>
    </div>
  `,
  styles: `
    .child {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      flex-wrap: wrap;
    }
    .child-label {
      color: var(--faint);
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }
  `,
})
export class SharedStoreChildComponent {
  readonly label = input('shared child');
  protected readonly store = inject(ParentChildStore);
}
