import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-card',
  standalone: false,
  template: `
    <section class="card" [class.padded]="padded">
      <header class="card-head" *ngIf="title || subtitle">
        <div>
          <h3>{{ title }}</h3>
          <p class="small muted" *ngIf="subtitle">{{ subtitle }}</p>
        </div>
        <ng-content select="[card-actions]"></ng-content>
      </header>
      <div class="card-body"><ng-content></ng-content></div>
      <footer class="card-foot" *ngIf="hasFooter"><ng-content select="[card-footer]"></ng-content></footer>
    </section>
  `,
  styles: [`
    .card {
      background: var(--surface); border: 1px solid var(--border);
      border-radius: var(--radius); box-shadow: var(--shadow); overflow: hidden;
    }
    .card.padded .card-body { padding: 1rem; }
    .card-head {
      display: flex; align-items: flex-start; gap: 1rem;
      padding: 1rem 1.125rem; border-bottom: 1px solid var(--border);
    }
    .card-head h3 { font-size: 1rem; margin: 0; }
    .card-head p { margin: .15rem 0 0; }
    .card-body { padding: 0; }
    .card-foot { padding: .875rem 1.125rem; border-top: 1px solid var(--border); background: var(--surface-2); }
  `]
})
export class CardComponent {
  @Input() title = '';
  @Input() subtitle = '';
  @Input() padded = true;
  @Input() hasFooter = false;
}
