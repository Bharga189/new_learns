import { ChangeDetectionStrategy, Component, model } from '@angular/core';

@Component({
  selector: 'app-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label class="wrap">
      @if (label()) {
        <span class="label">{{ label() }}</span>
      }
      <input
        [type]="type()"
        [placeholder]="placeholder()"
        [value]="value()"
        [disabled]="disabled()"
        (input)="value.set(($any($event.target)).value)"
      />
      @if (hint()) {
        <span class="hint">{{ hint() }}</span>
      }
    </label>
  `,
  styles: `
    .wrap { display: flex; flex-direction: column; gap: 0.25rem; font-size: 0.875rem; }
    .label { font-weight: 600; color: var(--color-text); }
    input {
      padding: 0.5rem 0.75rem;
      border: 1px solid var(--color-border);
      border-radius: var(--radius);
      font: inherit;
      color: var(--color-text);
      background: var(--color-surface);
    }
    input:focus { outline: 2px solid var(--color-primary); outline-offset: 1px; }
    input:disabled { opacity: 0.6; }
    .hint { font-size: 0.75rem; color: var(--color-muted); }
  `,
})
export class InputComponent {
  readonly label = model<string>('');
  readonly type = model<'text' | 'email' | 'password' | 'number'>('text');
  readonly placeholder = model<string>('');
  readonly value = model<string>('');
  readonly disabled = model<boolean>(false);
  readonly hint = model<string>('');
}