import { CurrencyPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartStore } from '../../core/cart-store';
import { CATALOG, Product } from '../../core/catalog';
import { CatalogEntityStore } from '../../core/catalog-entity-store';
import { NgRxCartStore } from '../../core/ngrx-cart-store';
import { CodeTabsComponent } from '../../shared/code-tabs';
import { SignalCartComponent } from '../store/signal-cart';
import { NgRxCartComponent } from './ngrx-cart';

@Component({
  selector: 'app-ngrx-page',
  imports: [
    CodeTabsComponent,
    SignalCartComponent,
    NgRxCartComponent,
    RouterLink,
    CurrencyPipe,
  ],
  template: `
    <header class="page-head">
      <p class="eyebrow">Layer 2 · Shared state · the library version</p>
      <h1>The same cart, assembled by <span class="nowrap">&#64;ngrx/signals</span></h1>
      <p class="lead">
        The right-hand card is the same cart as the left one, rebuilt with the
        <code>&#64;ngrx/signals</code> package. It holds the same
        <code>CartLine[]</code>, exposes the same signals and methods, and is still a
        <code>providedIn: 'root'</code> singleton. What changes is who assembles the pieces:
        <code>signalStore</code> builds the private signals, read-only selectors and
        <code>computed</code> values from declarative features. Add to both and compare the totals.
      </p>
    </header>

    <div class="stack">
      <div class="grid two">
        <section class="card plain">
          <div class="card-head">
            <div>
              <h2>Hand-written signal store</h2>
              <p class="sub"><code>CartStore</code> · private signal + computed</p>
            </div>
            <span class="pill info">no dependency</span>
          </div>

          <p class="small muted" style="margin-top: -0.4rem">
            Items in cart: <strong style="color: var(--text)">{{ store.count() }}</strong>
            · state is declared with <code>signal()</code> and never exposed for writing
          </p>

          <div class="demo">
            <p class="demo-label">Catalog</p>
            <div class="catalog">
              @for (product of catalog; track product.id) {
                <button type="button" class="btn ghost small" (click)="store.add(product)">
                  {{ product.emoji }} {{ product.name }}
                  <span class="muted">{{ product.price | currency: 'USD' }}</span>
                </button>
              }
            </div>
          </div>

          <div class="demo">
            <p class="demo-label">Cart</p>
            <app-signal-cart />
          </div>
        </section>

        <section class="card ngrx">
          <div class="card-head">
            <div>
              <h2>&#64;ngrx/signals store</h2>
              <p class="sub"><code>NgRxCartStore</code> · signalStore + patchState</p>
            </div>
            <span class="pill ok">library</span>
          </div>

          <p class="small muted" style="margin-top: -0.4rem">
            Items in cart: <strong style="color: var(--text)">{{ ngrx.count() }}</strong>
            · the same shape, assembled from <code>withState</code>,
            <code>withComputed</code> and <code>withMethods</code>
          </p>

          <div class="demo">
            <p class="demo-label">Catalog</p>
            <div class="catalog">
              @for (product of catalog; track product.id) {
                <button type="button" class="btn ghost small" (click)="ngrx.add(product)">
                  {{ product.emoji }} {{ product.name }}
                  <span class="muted">{{ product.price | currency: 'USD' }}</span>
                </button>
              }
            </div>
          </div>

          <div class="demo">
            <p class="demo-label">Cart</p>
            <app-ngrx-cart />
          </div>
        </section>
      </div>

      <section class="card">
        <h2>What <code>signalStore</code> adds at the code level</h2>
        <p class="sub">
          It is not a second reactivity model. The library assembles the same signals and computed
          values; the difference is the declarative feature pipeline and a typed writer.
        </p>
        <app-code-tabs
          [v22]="plainCode"
          [v17]="ngrxCode"
          labelV22="CartStore"
          tagV22="plain signals"
          labelV17="@ngrx/signals"
          tagV17="library"
        />
      </section>

      <section class="card">
        <h2>Same contract, different assembly</h2>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Concern</th>
                <th>Hand-written <code>CartStore</code></th>
                <th><code>&#64;ngrx/signals</code></th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Declaring state</td>
                <td><code>private readonly _lines = signal([])</code></td>
                <td><code>withState&lt;CartState&gt;(&#123; lines: [] &#125;)</code></td>
              </tr>
              <tr>
                <td>Public reads</td>
                <td><code>_lines.asReadonly()</code></td>
                <td><code>store.lines</code>, generated read-only signal</td>
              </tr>
              <tr>
                <td>Derived state</td>
                <td><code>computed()</code> in the class</td>
                <td><code>withComputed()</code>, same <code>computed()</code> inside</td>
              </tr>
              <tr>
                <td>Writing state</td>
                <td><code>_lines.set()</code> / <code>_lines.update()</code></td>
                <td><code>patchState(store, update)</code></td>
              </tr>
              <tr>
                <td>Sharing</td>
                <td><code>&#64;Injectable(&#123; providedIn: 'root' &#125;)</code></td>
                <td><code>signalStore(&#123; providedIn: 'root' &#125;, …)</code></td>
              </tr>
              <tr>
                <td>Reuse across stores</td>
                <td>Inheritance, helper functions or copy-paste</td>
                <td><code>withFeature()</code> composes shared features</td>
              </tr>
              <tr>
                <td>More built-ins</td>
                <td>Whatever you write yourself</td>
                <td>
                  <code>withHooks</code>, <code>withProps</code>, <code>withLinkedState</code>,
                  <code>withEntities</code>
                </td>
              </tr>
              <tr>
                <td>Trade-off</td>
                <td>Zero dependencies, every line visible</td>
                <td>One dependency, a feature vocabulary to learn</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="card entity-card">
        <div class="card-head">
          <div>
            <h2>Entity collections: the catalog as a map</h2>
            <p class="sub">
              <code>CatalogEntityStore</code> · <code>withEntities&lt;Product&gt;()</code>
            </p>
          </div>
          <span class="pill info">entities</span>
        </div>

        <p class="sub">
          The store above owns one array. This one owns a collection: <code>entities()</code> for
          rendering, <code>entityMap()</code> for O(1) lookup by id, and <code>ids()</code> for
          ordered iteration. Update a price or remove a product and the derived count and inventory
          value follow. These edits are local to this collection; <em>Reset from CATALOG</em> seeds
          it again.
        </p>

        <div class="grid three entity-stats">
          <div class="stat entity-stat">
            <span class="value">{{ entity.count() }}</span>
            <span class="label">products in the collection</span>
          </div>
          <div class="stat entity-stat">
            <span class="value">{{ entity.inventoryValue() | currency: 'USD' }}</span>
            <span class="label">inventory value</span>
          </div>
          <div class="stat entity-stat">
            <span class="value">{{ entity.averagePrice() | currency: 'USD' }}</span>
            <span class="label">average price</span>
          </div>
        </div>

        <div class="row between entity-actions">
          <button
            type="button"
            class="btn small"
            [disabled]="!!entity.entityMap()[newProduct.id]"
            (click)="entity.addProduct(newProduct)"
          >
            Add {{ newProduct.emoji }} {{ newProduct.name }} ·
            {{ newProduct.price | currency: 'USD' }}
          </button>
          <button type="button" class="btn ghost small" (click)="entity.reset()">
            Reset from CATALOG
          </button>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Id / map key</th>
                <th>Price</th>
                <th>Entity updater</th>
              </tr>
            </thead>
            <tbody>
              @for (product of entity.entities(); track product.id) {
                <tr>
                  <td>{{ product.emoji }} {{ product.name }}</td>
                  <td><code>{{ product.id }}</code></td>
                  <td>{{ product.price | currency: 'USD' }}</td>
                  <td>
                    <div class="row">
                      <button
                        type="button"
                        class="patch-btn"
                        aria-label="Decrease price"
                        [disabled]="product.price <= 10"
                        (click)="entity.changePrice(product.id, product.price - 10)"
                      >
                        −10
                      </button>
                      <button
                        type="button"
                        class="patch-btn"
                        aria-label="Increase price"
                        (click)="entity.changePrice(product.id, product.price + 10)"
                      >
                        +10
                      </button>
                      <button
                        type="button"
                        class="patch-btn danger"
                        aria-label="Remove product"
                        (click)="entity.removeProduct(product.id)"
                      >
                        Remove
                      </button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="4" class="empty">The collection is empty — reset it from CATALOG.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <p class="small muted" style="margin: 0.8rem 0 0">
          Keyed lookup without <code>find()</code>:
          <code>entityMap()['mon-27']</code> →
          <strong style="color: var(--text)">
            {{ (entity.monitorPrice() | currency: 'USD') ?? '—' }}
          </strong>
          for the monitor. Change its price above and read this same map again.
        </p>
      </section>

      <section class="card">
        <h2>The entity feature, in code</h2>
        <p class="sub">
          <code>withEntities</code> adds the normalized state; the updater functions are the only
          supported way to change it. The left panel is the entity store, the right panel is the
          same catalog managed as one plain array.
        </p>
        <app-code-tabs
          [v22]="entityCode"
          [v17]="arrayCode"
          labelV22="CatalogEntityStore"
          tagV22="withEntities"
          labelV17="Plain array"
          tagV17="manual"
        />
      </section>

      <div class="grid two">
        <div class="callout success">
          <strong>Stay with a plain store when</strong> the state is one slice, the team is small,
          and the service already fits in your head. The signal store on
          <a routerLink="/store">/store</a> is the whole pattern; no library needed.
        </div>
        <div class="callout warn">
          <strong>Reach for &#64;ngrx/signals when</strong> several features should compose
          (entities, hooks, persistence), when stores need to be tested and reused as features, or
          when the team wants one enforced way to write state instead of a convention.
        </div>
      </div>

      <section class="card">
        <h2>What did <em>not</em> change</h2>
        <ul class="checks">
          <li>Both stores are DI singletons, so any component can inject either one.</li>
          <li>Both expose read-only signals; neither lets a component write <code>lines</code> directly.</li>
          <li>Both derive totals through <code>computed()</code>, so no effect or subscription is needed.</li>
          <li>Both are zoneless-friendly: a <code>patchState</code> write marks exactly the views that read the changed signals.</li>
        </ul>
        <p class="small muted" style="margin: 0.9rem 0 0">
          The two carts on this page keep separate state on purpose. Add the same products to each
          to see identical line totals, tax and grand total — same data, same derivation, different
          container.
        </p>
      </section>
    </div>
  `,
  styles: `
    .plain {
      border-top: 2px solid var(--accent-3);
    }

    .ngrx {
      border-top: 2px solid var(--accent-2);
    }

    .nowrap {
      white-space: nowrap;
    }

    .catalog {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
    }

    .catalog .btn {
      gap: 0.4rem;
    }

    .entity-card {
      border-top: 2px solid var(--accent-2);
    }

    .entity-stats {
      margin: 1rem 0;
    }

    .entity-stat {
      padding: 0.7rem 0.8rem;
      border: 1px solid var(--border-soft);
      border-radius: 10px;
      background: var(--bg-soft);
    }

    .entity-stat .value {
      font-size: 1.25rem;
    }

    .entity-actions {
      margin-bottom: 0.8rem;
    }

    .patch-btn {
      border: 1px solid var(--border);
      border-radius: 7px;
      background: var(--surface-2);
      color: var(--text);
      font: inherit;
      font-size: 0.72rem;
      font-weight: 650;
      padding: 0.22rem 0.5rem;
      cursor: pointer;
      white-space: nowrap;
    }

    .patch-btn:hover:not(:disabled) {
      background: var(--surface-3);
    }

    .patch-btn:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }

    .patch-btn.danger {
      color: var(--danger);
    }
  `,
})
export class NgRxPage {
  protected readonly catalog = CATALOG;
  protected readonly store = inject(CartStore);
  protected readonly ngrx = inject(NgRxCartStore);
  protected readonly entity = inject(CatalogEntityStore);
  protected readonly newProduct: Product = {
    id: 'mic-usb',
    name: 'USB microphone',
    price: 149,
    emoji: '🎙️',
  };

  protected readonly plainCode = `// Hand-written: every piece is explicit
@Injectable({ providedIn: 'root' })
export class CartStore {
  private readonly _lines = signal<CartLine[]>([]);

  readonly lines = this._lines.asReadonly();
  readonly count = computed(() =>
    lineCount(this._lines()));
  readonly subtotal = computed(() =>
    subtotalOf(this._lines()));
  readonly tax = computed(() =>
    round2(this.subtotal() * 0.18));
  readonly total = computed(() =>
    round2(this.subtotal() + this.tax()));

  add(product: Product) {
    this._lines.update(lines =>
      addLine(lines, product));
  }

  clear() {
    this._lines.set([]);
  }
}

// component
readonly store = inject(CartStore);
// template
// {{ store.total() | currency:'USD' }}`;

  protected readonly ngrxCode = `// @ngrx/signals: the same pieces, declared as features
interface CartState {
  lines: CartLine[];
}

export const NgRxCartStore = signalStore(
  { providedIn: 'root' },
  withState<CartState>({ lines: [] }),

  withComputed(({ lines }) => {
    const subtotal = computed(() =>
      subtotalOf(lines()));
    const tax = computed(() =>
      round2(subtotal() * 0.18));

    return {
      count: computed(() => lineCount(lines())),
      subtotal,
      tax,
      total: computed(() =>
        round2(subtotal() + tax())),
    };
  }),

  withMethods((store) => ({
    add(product: Product) {
      patchState(store, {
        lines: addLine(store.lines(), product),
      });
    },
    clear() {
      patchState(store, { lines: [] });
    },
  })),
);

// component
readonly store = inject(NgRxCartStore);
// template — identical reads
// {{ store.total() | currency:'USD' }}`;

  protected readonly entityCode = `// Entity collection, seeded from the same catalog
import {
  addEntity, removeEntity, setAllEntities,
  updateEntity, withEntities,
} from '@ngrx/signals/entities';

export const CatalogEntityStore = signalStore(
  { providedIn: 'root' },
  withEntities<Product>(),

  withHooks({
    onInit(store) {
      patchState(store, setAllEntities(CATALOG));
    },
  }),

  withComputed(({ entities, entityMap }) => ({
    count: computed(() => entities().length),
    inventoryValue: computed(() =>
      entities().reduce((sum, p) => sum + p.price, 0)),
    monitorPrice: computed(() =>
      entityMap()['mon-27']?.price ?? null),
  })),

  withMethods((store) => ({
    addProduct: (product: Product) =>
      patchState(store, addEntity(product)),
    changePrice: (id: string, price: number) =>
      patchState(store,
        updateEntity<Product>({ id, changes: { price } })),
    removeProduct: (id: string) =>
      patchState(store, removeEntity(id)),
    reset: () =>
      patchState(store, setAllEntities(CATALOG)),
  })),
);

// template
// @for (product of store.entities(); track product.id) { ... }
// store.entityMap()['mon-27'] — direct lookup`;

  protected readonly arrayCode = `// Without entities: one array, every lookup hand-written
@Injectable({ providedIn: 'root' })
export class CatalogStore {
  private readonly _products = signal<Product[]>(CATALOG);
  readonly products = this._products.asReadonly();

  add(product: Product) {
    this._products.update(list => [...list, product]);
  }

  changePrice(id: string, price: number) {
    this._products.update(list =>
      list.map(p =>
        p.id === id ? { ...p, price } : p));
  }

  remove(id: string) {
    this._products.update(list =>
      list.filter(p => p.id !== id));
  }

  byId(id: string) {
    return this._products().find(p => p.id === id);
  }
}

// template
// @for (product of store.products(); track product.id) { ... }
// store.byId('mon-27') — array scan on every call`;
}
