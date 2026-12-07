import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { CartStore } from '../../core/cart.store';

export interface Product {
  id: string;
  name: string;
  price: number;
  emoji?: string;
}

@Component({
  selector: 'app-product-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card">
      <div class="emoji">{{ product().emoji ?? '📦' }}</div>
      <h4 class="name">{{ product().name }}</h4>
      <p class="price">\${{ product().price.toFixed(2) }}</p>
      <button class="add" (click)="cart.add(product())">Add to cart</button>
    </article>
  `,
  styles: `
    .card { border: 1px solid var(--color-border); border-radius: var(--radius); padding: 1rem; text-align: center; background: var(--color-surface); }
    .emoji { font-size: 2rem; }
    .name { margin: 0.5rem 0 0.25rem; font-size: 0.95rem; }
    .price { margin: 0 0 0.75rem; color: var(--color-muted); font-size: 0.85rem; }
    .add { width: 100%; padding: 0.4rem; border: none; border-radius: var(--radius); background: var(--color-primary); color: #fff; cursor: pointer; }
    .add:hover { filter: brightness(1.1); }
  `,
})
export class ProductCardComponent {
  readonly product = input.required<Product>();
  protected readonly cart = inject(CartStore);
}