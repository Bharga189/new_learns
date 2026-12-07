import { computed, Injectable, signal } from '@angular/core';
import {
  addLine,
  CartLine,
  lineCount,
  Product,
  setLineQuantity,
  subtotalOf,
} from './catalog';

/**
 * Angular 22 style store.
 *
 * Rules that make the signal store work:
 *  1. State is private and writable  (`_lines`).
 *  2. Everything consumers see is a read-only `Signal` or a `computed`.
 *  3. Derivation is never stored back into state.
 *
 * The service is the same DI singleton as before, so sharing is unchanged —
 * what changed is that consumers read a value instead of subscribing to a stream.
 */
@Injectable({ providedIn: 'root' })
export class CartStore {
  private readonly _lines = signal<CartLine[]>([]);

  readonly lines = this._lines.asReadonly();
  readonly count = computed(() => lineCount(this._lines()));
  readonly subtotal = computed(() => subtotalOf(this._lines()));
  readonly tax = computed(() => round2(this.subtotal() * 0.18));
  readonly total = computed(() => round2(this.subtotal() + this.tax()));
  readonly isEmpty = computed(() => this._lines().length === 0);

  /** Computed selectors compose, just like RxJS operator chains did. */
  readonly mostExpensive = computed(() =>
    this._lines().reduce<CartLine | null>(
      (best, line) =>
        !best || line.product.price > best.product.price ? line : best,
      null,
    ),
  );

  add(product: Product): void {
    this._lines.update((lines) => addLine(lines, product));
  }

  setQuantity(productId: string, quantity: number): void {
    this._lines.update((lines) => setLineQuantity(lines, productId, quantity));
  }

  remove(productId: string): void {
    this._lines.update((lines) => lines.filter((line) => line.product.id !== productId));
  }

  clear(): void {
    this._lines.set([]);
  }
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
