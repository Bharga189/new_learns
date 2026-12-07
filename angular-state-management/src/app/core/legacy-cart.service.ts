import { Injectable } from '@angular/core';
import { BehaviorSubject, combineLatest, map, Observable, shareReplay } from 'rxjs';
import { addLine, CartLine, lineCount, Product, setLineQuantity, subtotalOf } from './catalog';

/**
 * Angular 17 style "store".
 *
 * The same feature as `CartStore`, built from a hot `BehaviorSubject` and
 * selector streams. It still works in Angular 22 — the framework kept RxJS
 * interop — and it is the code most 2023 codebases are shaped like:
 *
 *   • state lives in a Subject (or a plain `@Input`/field),
 *   • derivation is a new observable with `combineLatest` + `map`,
 *   • templates subscribe with `| async` (or manually, in the component),
 *   • every derived stream must be shared or each subscriber re-runs the work.
 *
 * The page renders both carts live so the difference is behaviour, not just syntax.
 */
@Injectable({ providedIn: 'root' })
export class LegacyCartService {
  private readonly state = new BehaviorSubject<CartLine[]>([]);

  readonly lines$: Observable<CartLine[]> = this.state.pipe(
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly count$: Observable<number> = this.lines$.pipe(map((lines) => lineCount(lines)));
  readonly subtotal$: Observable<number> = this.lines$.pipe(map((lines) => subtotalOf(lines)));

  readonly totals$: Observable<{ subtotal: number; tax: number; total: number }> =
    this.subtotal$.pipe(
      map((subtotal) => {
        const tax = round2(subtotal * 0.18);
        return { subtotal, tax, total: round2(subtotal + tax) };
      }),
    );

  /** Two streams combined — the classic `combineLatest` selector. */
  readonly summary$: Observable<{ lines: CartLine[]; count: number }> = combineLatest([
    this.lines$,
    this.count$,
  ]).pipe(map(([lines, count]) => ({ lines, count })));

  add(product: Product): void {
    this.state.next(addLine(this.state.value, product));
  }

  setQuantity(productId: string, quantity: number): void {
    this.state.next(setLineQuantity(this.state.value, productId, quantity));
  }

  remove(productId: string): void {
    this.state.next(this.state.value.filter((line) => line.product.id !== productId));
  }

  clear(): void {
    this.state.next([]);
  }
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
