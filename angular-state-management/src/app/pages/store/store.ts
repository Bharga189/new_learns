import { AsyncPipe, CurrencyPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { CartStore } from '../../core/cart-store';
import { CATALOG, lineTotal } from '../../core/catalog';
import { LegacyCartService } from '../../core/legacy-cart.service';
import { CodeTabsComponent } from '../../shared/code-tabs';
import { SignalCartComponent } from './signal-cart';

@Component({
  selector: 'app-store-page',
  imports: [CodeTabsComponent, SignalCartComponent, AsyncPipe, CurrencyPipe],
  template: `
    <header class="page-head">
      <p class="eyebrow">Layer 2 · Shared state · service store, twice</p>
      <h1>The same cart, two engines</h1>
      <p class="lead">
        Both cards below are real, working carts built from the same catalog and driven by
        <code>providedIn: 'root'</code> singletons. The left one is the Angular 17 pattern — a
        <code>BehaviorSubject</code> with selector streams and <code>| async</code>. The right one is
        a signal store: private writable signals, public read-only signals, and
        <code>computed</code> selectors. Add items to both and watch which one needs an extra
        plumbing step.
      </p>
    </header>

    <div class="stack">
      <div class="grid two">
        <section class="card legacy">
          <div class="card-head">
            <div>
              <h2>Angular 17 · RxJS store</h2>
              <p class="sub"><code>LegacyCartService</code> · BehaviorSubject + shareReplay</p>
            </div>
            <span class="pill warn">subscribe</span>
          </div>

          <p class="small muted" style="margin-top: -0.4rem">
            Items in cart: <strong style="color: var(--text)">{{ (legacy.count$ | async) ?? 0 }}</strong>
            · read by this template through three separate <code>async</code> pipes
          </p>

          <div class="demo">
            <p class="demo-label">Catalog</p>
            <div class="catalog">
              @for (product of catalog; track product.id) {
                <button type="button" class="btn ghost small" (click)="legacy.add(product)">
                  {{ product.emoji }} {{ product.name }}
                  <span class="muted">{{ product.price | currency: 'USD' }}</span>
                </button>
              }
            </div>
          </div>

          <div class="demo">
            <p class="demo-label">Cart</p>
            @if (legacyLines$ | async; as lines) {
              @if (lines.length === 0) {
                <p class="empty">No items yet.</p>
              } @else {
                <ul class="list">
                  @for (line of lines; track line.product.id) {
                    <li>
                      <span>{{ line.product.emoji }} {{ line.product.name }}</span>
                      <span class="qty">
                        <button
                          type="button"
                          class="step"
                          aria-label="Decrease"
                          (click)="legacy.setQuantity(line.product.id, line.quantity - 1)"
                        >
                          −
                        </button>
                        <strong>{{ line.quantity }}</strong>
                        <button
                          type="button"
                          class="step"
                          aria-label="Increase"
                          (click)="legacy.setQuantity(line.product.id, line.quantity + 1)"
                        >
                          +
                        </button>
                      </span>
                      <strong>{{ lineTotal(line) | currency: 'USD' }}</strong>
                    </li>
                  }
                </ul>
              }
            } @else {
              <p class="empty">Waiting for the first emission…</p>
            }

            @if (legacyTotals$ | async; as totals) {
              <div class="totals">
                <div><span>Subtotal</span><strong>{{ totals.subtotal | currency: 'USD' }}</strong></div>
                <div><span>Tax (18%)</span><strong>{{ totals.tax | currency: 'USD' }}</strong></div>
                <div class="grand"><span>Total</span><strong>{{ totals.total | currency: 'USD' }}</strong></div>
              </div>
            }
          </div>
        </section>

        <section class="card modern">
          <div class="card-head">
            <div>
              <h2>Angular 22 · signal store</h2>
              <p class="sub"><code>CartStore</code> · private signal + computed selectors</p>
            </div>
            <span class="pill ok">read</span>
          </div>

          <p class="small muted" style="margin-top: -0.4rem">
            Items in cart: <strong style="color: var(--text)">{{ store.count() }}</strong>
            · read by this template and by <code>&lt;app-signal-cart&gt;</code>, with no wiring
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
      </div>

      <section class="card">
        <h2>What actually differs in the service</h2>
        <p class="sub">
          Both are singletons with the same public operations. The difference is who owns the
          subscription, and what happens when derived state composes.
        </p>
        <app-code-tabs [v17]="v17Code" [v22]="v22Code" />
      </section>

      <section class="card">
        <h2>Same feature, different contracts</h2>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Concern</th>
                <th>RxJS service (v17)</th>
                <th>Signal store (v22)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Read in a component</td>
                <td><code>store.lines$ | async</code>, or subscribe in <code>ngOnInit</code></td>
                <td><code>store.lines()</code></td>
              </tr>
              <tr>
                <td>Initial value</td>
                <td>Only if the subject is a <code>BehaviorSubject</code> with a seed</td>
                <td>Always available — signals hold a value</td>
              </tr>
              <tr>
                <td>Derived value</td>
                <td>New stream + <code>shareReplay</code> to avoid duplicate work</td>
                <td><code>computed</code>, memoized automatically per reader</td>
              </tr>
              <tr>
                <td>Reading outside a template</td>
                <td><code>take(1)</code> / <code>firstValueFrom</code>, or keep the latest in a field</td>
                <td><code>untracked(() => store.total())</code> or just call it</td>
              </tr>
              <tr>
                <td>Cleanup</td>
                <td>Every subscriber is a lifetime you must end</td>
                <td>Nothing to end unless you opened an external resource</td>
              </tr>
              <tr>
                <td>Change detection</td>
                <td>Emission inside the zone marks the component dirty</td>
                <td>The notification names the exact views that read the signal</td>
              </tr>
              <tr>
                <td>Compose five selectors</td>
                <td><code>combineLatest</code> of five streams</td>
                <td>Five <code>computed</code>s calling each other</td>
              </tr>
              <tr>
                <td>Scale to a framework store</td>
                <td>NgRx <code>Store</code> + actions/reducers/effects</td>
                <td><code>&#64;ngrx/signals</code> with the same shape as this service</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <div class="grid two">
        <div class="callout warn">
          <strong>The v17 trap:</strong> each <code>| async</code> is a subscription. Three pipes on
          the page means three subscribers to <code>lines$</code> — which is fine with
          <code>shareReplay</code>, and a duplicated database call without it. Angular 22 deleted
          this class of bug.
        </div>
        <div class="callout success">
          <strong>The v22 rule:</strong> private writable state, public read-only signals, derived
          values only in <code>computed</code>. That is the entire store contract — the DI service
          still does the sharing.
        </div>
      </div>
    </div>
  `,
  styles: `
    .legacy {
      border-top: 2px solid var(--accent-3);
    }

    .modern {
      border-top: 2px solid var(--ok);
    }

    .catalog {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
    }

    .catalog .btn {
      gap: 0.4rem;
    }

    .qty {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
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

    .list li {
      font-size: 0.84rem;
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
  `,
})
export class StorePage {
  protected readonly catalog = CATALOG;
  protected readonly store = inject(CartStore);
  protected readonly legacy = inject(LegacyCartService);

  /** Exposed for the template's async pipes — the v17 way of reading state. */
  protected readonly legacyLines$ = this.legacy.lines$;
  protected readonly legacyTotals$ = this.legacy.totals$;
  protected readonly lineTotal = lineTotal;

  protected readonly v17Code = `// Angular 17: a hot subject + selector streams
@Injectable({ providedIn: 'root' })
export class LegacyCartService {
  private state = new BehaviorSubject<CartLine[]>([]);

  readonly lines$ = this.state.pipe(
    shareReplay({ bufferSize: 1, refCount: true }),
  );
  readonly count$ = this.lines$.pipe(
    map(lines => lines.reduce((n, l) => n + l.quantity, 0)),
  );
  readonly totals$ = this.lines$.pipe(
    map(lines => {
      const subtotal = lines.reduce(
        (sum, l) => sum + l.product.price * l.quantity, 0);
      const tax = Math.round(subtotal * 0.18 * 100) / 100;
      return { subtotal, tax, total: subtotal + tax };
    }),
  );

  add(product: Product) {
    this.state.next(addLine(this.state.value, product));
  }
}

// component
readonly cart = inject(LegacyCartService);

// template — one subscription per pipe
// @if (cart.lines$ | async; as lines) { ... }
// {{ cart.count$ | async }}`;

  protected readonly v22Code = `// Angular 22: private writable signal, public computed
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
    this._lines.update(lines => addLine(lines, product));
  }
}

// component
readonly store = inject(CartStore);

// template — plain reads, no pipes, no lifecycle
// @for (line of store.lines(); track line.product.id) { ... }
// {{ store.total() | currency:'USD' }}`;
}
