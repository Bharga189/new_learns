import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-spinner',
  standalone: false,
  template: `<span class="spinner" [style.width.px]="size" [style.height.px]="size"></span>`,
  styles: [`
    .spinner {
      display: inline-block; border: 2px solid var(--brand-500);
      border-right-color: transparent; border-radius: 50%;
      animation: spin .7s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
  `]
})
export class SpinnerComponent {
  @Input() size = 18;
}
