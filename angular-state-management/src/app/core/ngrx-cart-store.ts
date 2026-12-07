import { computed } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withState,
} from '@ngrx/signals';
import {
  addLine,
  CartLine,
  lineCount,
  Product,
  setLineQuantity,
  subtotalOf,
} from './catalog';

interface CartState {
  lines: CartLine[];
}

/**
 * The same cart as `CartStore`, rebuilt with `@ngrx/signals`.
 *
 * `signalStore` is not a different reactivity model — it is a factory that
 * assembles the same private writable signals, read-only signals and computed
 * values, plus a typed `patchState` writer. Features compose left to right:
 *
 *  - `withState`    declares the source state (what used to be private signals)
 *  - `withComputed` declares derived values (what used to be `computed`)
 *  - `withMethods`  declares the operations and writes through `patchState`
 *
 * The result is still an injectable singleton; `providedIn: 'root'` is what
 * shares it across components.
 */
export const NgRxCartStore = signalStore(
  { providedIn: 'root' },
  withState<CartState>({ lines: [] }),
  withComputed(({ lines }) => {
    const subtotal = computed(() => subtotalOf(lines()));
    const tax = computed(() => round2(subtotal() * 0.18));

    return {
      count: computed(() => lineCount(lines())),
      subtotal,
      tax,
      total: computed(() => round2(subtotal() + tax())),
      isEmpty: computed(() => lines().length === 0),
      mostExpensive: computed(() =>
        lines().reduce<CartLine | null>(
          (best, line) =>
            !best || line.product.price > best.product.price ? line : best,
          null,
        ),
      ),
    };
  }),
  withMethods((store) => ({
    add(product: Product): void {
      patchState(store, { lines: addLine(store.lines(), product) });
    },
    setQuantity(productId: string, quantity: number): void {
      patchState(store, {
        lines: setLineQuantity(store.lines(), productId, quantity),
      });
    },
    remove(productId: string): void {
      patchState(store, {
        lines: store.lines().filter((line) => line.product.id !== productId),
      });
    },
    clear(): void {
      patchState(store, { lines: [] });
    },
  })),
);

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
