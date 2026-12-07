import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CartStore } from '../../core/cart.store';

@Component({
  selector: 'app-cart-widget',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="cart">
      <h4>Cart ({{ cart.count() }})</h4>
      @if (cart.isEmpty()) {
        <p class="empty">Empty</p>
      } @else {
        <ul>
          @for (item of cart.items(); track item.id) {
            <li>
              <span>{{ item.name }} ×{{ item.qty }}</span>
              <button (click)="cart.setQty(item.id, item.qty - 1)">−</button>
              <button (click)="cart.setQty(item.id, item.qty + 1)">+</button>
              <button (click)="cart.remove(item.id)">×</button>
            </li>
          }
        </ul>
        <p class="total">Subtotal: \${{ cart.subtotal() }}</p>
        <button class="clear" (click)="cart.clear()">Clear</button>
      }
    </section>
  `,
  styles: `
    .cart { border: 1px solid var(--color-border); border-radius: var(--radius); padding: 1rem; background: var(--color-surface); }
    h4 { margin: 0 0 0.5rem; }
    ul { list-style: none; padding: 0; margin: 0 0 0.5rem; display: flex; flex-direction: column; gap: 0.4rem; }
    li { display: flex; align-items: center; gap: 0.5rem; font-size: 0.85rem; }
    button { padding: 0.15rem 0.4rem; border: 1px solid var(--color-border); border-radius: 4px; background: var(--color-surface); cursor: pointer; }
    .total { font-weight: 600; margin: 0.5rem 0; }
    .clear { background: transparent; border-color: #dc2626; color: #dc2626; }
    .empty { color: var(--color-muted); font-size: 0.85rem; }
  `,
})
export class CartWidgetComponent {
  protected readonly cart = inject(CartStore);
}