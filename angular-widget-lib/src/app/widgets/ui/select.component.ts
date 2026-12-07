import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

export interface SelectOption {
  value: string;
  label: string;
}

@Component({
  selector: 'app-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label class="wrap">
      @if (label()) {
        <span class="label">{{ label() }}</span>
      }
      <select [value]="value()" (change)="value.set(($any($event.target)).value)" [disabled]="disabled()">
        @for (opt of options(); track opt.value) {
          <option [value]="opt.value">{{ opt.label }}</option>
        }
      </select>
    </label>
  `,
  styles: `
    .wrap { display: flex; flex-direction: column; gap: 0.25rem; font-size: 0.875rem; }
    .label { font-weight: 600; }
    select {
      padding: 0.5rem 0.75rem;
      border: 1px solid var(--color-border);
      border-radius: var(--radius);
      font: inherit;
      background: var(--color-surface);
      color: var(--color-text);
    }
  `,
})
export class SelectComponent {
  readonly label = input<string>('');
  readonly options = input<SelectOption[]>([]);
  readonly value = model<string>('');
  readonly disabled = input<boolean>(false);
}