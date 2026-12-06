import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-form-field',
  standalone: false,
  template: `
    <div class="field">
      <label *ngIf="label" [for]="for">{{ label }} <span class="req" *ngIf="required">*</span></label>
      <ng-content></ng-content>
      <span class="hint" *ngIf="hint && !error">{{ hint }}</span>
      <span class="error" *ngIf="error">{{ error }}</span>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .req { color: var(--danger); }
    .hint { color: var(--muted); font-size: .75rem; }
  `]
})
export class FormFieldComponent {
  @Input() label = '';
  @Input() for = '';
  @Input() hint = '';
  @Input() error = '';
  @Input() required = false;
}
