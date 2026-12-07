import { CurrencyPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { CartStore } from '../../core/cart-store';
import { lineTotal } from '../../core/catalog';

/**
 * One of two components reading the same `CartStore` on the store page.
 *
 * It never receives the cart through an input and never subscribes: it reads
 * `store.lines()` in the template, so it re-renders only when that signal changes.
 */
@Component({
  selector: 'app-signal-cart',
  imports: [CurrencyPipe],
  template: `
    @if (store.isEmpty()) {
      <p class="empty">Cart is empty — add something from the catalog.</p>
    } @else {
      <ul class="list">
        @for (line of store.lines(); track line.product.id) {
          <li>
            <span class="name">
              <span aria-hidden="true">{{ line.product.emoji }}</span>
              {{ line.product.name }}
              <span class="unit muted small">{{ line.product.price | currency: 'USD' }} ea</span>
            </span>
            <span class="qty">
              <button
                type="button"
                class="step"
                aria-label="Decrease quantity"
                (click)="store.setQuantity(line.product.id, line.quantity - 1)"
              >
                −
              </button>
              <strong>{{ line.quantity }}</strong>
              <button
                type="button"
                class="step"
                aria-label="Increase quantity"
                (click)="store.setQuantity(line.product.id, line.quantity + 1)"
              >
                +
              </button>
            </span>
            <strong class="line-total">{{ lineTotal(line) | currency: 'USD' }}</strong>
          </li>
        }
      </ul>

      <div class="totals">
        <div><span>Subtotal</span><strong>{{ store.subtotal() | currency: 'USD' }}</strong></div>
        <div><span>Tax (18%)</span><strong>{{ store.tax() | currency: 'USD' }}</strong></div>
        <div class="grand"><span>Total</span><strong>{{ store.total() | currency: 'USD' }}</strong></div>
      </div>

      <div class="row between" style="margin-top: 0.7rem">
        <span class="small muted">
          Most expensive:
          <strong style="color: var(--text)">{{ store.mostExpensive()?.product?.name ?? '—' }}</strong>
        </span>
        <button type="button" class="btn ghost small" (click)="store.clear()">Clear</button>
      </div>
    }
  `,
  styles: `
    .name {
      display: flex;
      flex-direction: column;
      gap: 0.05rem;
      min-width: 0;
    }

    .unit {
      font-size: 0.72rem;
    }

    .qty {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      font-size: 0.85rem;
    }

    .step {
      width: 22px;
      height: 22px;
      display: grid;
      place-items: center;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text);
      font: inherit;
      line-height: 1;
      cursor: pointer;
      padding: 0;
    }

    .step:hover {
      background: var(--surface-3);
    }

    .line-total {
      font-size: 0.85rem;
      white-space: nowrap;
    }

    .totals {
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
      margin-top: 0.8rem;
      padding-top: 0.65rem;
      border-top: 1px solid var(--border-soft);
    }

    .totals > div {
      display: flex;
      justify-content: space-between;
      font-size: 0.85rem;
      color: var(--muted);
    }

    .totals .grand {
      color: var(--text);
      font-size: 1rem;
      font-weight: 650;
      padding-top: 0.25rem;
    }

    .list li {
      gap: 0.5rem;
    }
  `,
})
export class SignalCartComponent {
  protected readonly store = inject(CartStore);
  protected readonly lineTotal = lineTotal;
}
