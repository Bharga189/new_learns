import { computed } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
} from '@ngrx/signals';
import {
  addEntity,
  removeEntity,
  setAllEntities,
  updateEntity,
  withEntities,
} from '@ngrx/signals/entities';
import { CATALOG, Product } from './catalog';

/**
 * The catalog as an entity collection.
 *
 * `withEntities<Product>()` gives the store three signals that a plain
 * `Product[]` does not:
 *
 *  - `entities` — the array, in insertion order, for rendering
 *  - `entityMap` — an id → entity lookup, rebuilt when the collection changes
 *  - `ids` — the ordered ids, for iteration without touching the entities
 *
 * Mutations go through entity updaters (`addEntity`, `updateEntity`,
 * `removeEntity`, `setAllEntities`) instead of rewriting the array by hand.
 */
export const CatalogEntityStore = signalStore(
  { providedIn: 'root' },
  withEntities<Product>(),
  withHooks({
    onInit(store) {
      patchState(store, setAllEntities(CATALOG));
    },
  }),
  withComputed(({ entities, entityMap }) => {
    const inventoryValue = computed(() =>
      entities().reduce((sum, product) => sum + product.price, 0),
    );

    return {
      count: computed(() => entities().length),
      inventoryValue,
      averagePrice: computed(() =>
        entities().length === 0 ? 0 : round2(inventoryValue() / entities().length),
      ),
      /** Lookup by id, without `.find()` and without depending on array order. */
      monitorPrice: computed(() => entityMap()['mon-27']?.price ?? null),
    };
  }),
  withMethods((store) => ({
    addProduct(product: Product): void {
      patchState(store, addEntity(product));
    },
    changePrice(productId: string, price: number): void {
      patchState(
        store,
        updateEntity<Product>({ id: productId, changes: { price } }),
      );
    },
    removeProduct(productId: string): void {
      patchState(store, removeEntity(productId));
    },
    reset(): void {
      patchState(store, setAllEntities(CATALOG));
    },
  })),
);

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
