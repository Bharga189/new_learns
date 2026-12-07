import { AsyncPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, DestroyRef, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
import { Quote, RealtimeStore } from '../../core/realtime-store';
import { CodeTabsComponent } from '../../shared/code-tabs';

@Component({
  selector: 'app-realtime-page',
  imports: [CodeTabsComponent, AsyncPipe, DatePipe, DecimalPipe],
  template: `
    <header class="page-head">
      <p class="eyebrow">Layer 3 · Realtime · a feed that changes without user input</p>
      <h1>Streams you subscribe to, or a graph you read</h1>
      <p class="lead">
        Realtime state is the case that exposed the old model: a socket pushes values forever, a
        component has to render them, and someone has to stop the timer. In Angular 17 that meant
        subscribing in <code>ngOnInit</code>, unsubscribing in <code>ngOnDestroy</code>, and hoping
        every derived number was shared. Here the store owns the feed, and the UI only reads.
      </p>
    </header>

    <div class="stack">
      <section class="card">
        <div class="card-head">
          <div>
            <h2>Live quote tape</h2>
            <p class="sub">
              A simulated socket updates every second. Stats, deltas and sparklines are
              <code>computed</code> from one array of quotes.
            </p>
          </div>
          <span class="pill" [class.ok]="status() === 'live'" [class.warn]="status() === 'paused'">
            {{ statusLabel() }}
          </span>
        </div>

        <div class="row between controls">
          <div class="row">
            <button
              type="button"
              class="btn small"
              [disabled]="status() === 'live'"
              (click)="store.connect()"
            >
              Connect
            </button>
            <button
              type="button"
              class="btn secondary small"
              [disabled]="status() === 'idle'"
              (click)="status() === 'live' ? store.pause() : store.resume()"
            >
              {{ status() === 'paused' ? 'Resume' : 'Pause' }}
            </button>
            <button
              type="button"
              class="btn ghost small"
              [disabled]="status() === 'idle'"
              (click)="store.disconnect()"
            >
              Disconnect
            </button>
          </div>
          <span class="small muted mono">
            updates: {{ store.updates() }} · since
            {{ store.connectedAt() ? (store.connectedAt() | date: 'HH:mm:ss') : '—' }}
          </span>
        </div>

        <div class="grid four stats-strip">
          <div class="stat-cell">
            <span class="value up">{{ store.advancing() }}</span>
            <span class="label">advancing</span>
          </div>
          <div class="stat-cell">
            <span class="value down">{{ store.declining() }}</span>
            <span class="label">declining</span>
          </div>
          <div class="stat-cell">
            <span class="value">{{ store.averageChangePct() | number: '1.2-2' }}%</span>
            <span class="label">avg change vs open</span>
          </div>
          <div class="stat-cell">
            <span class="value">{{ store.volatility() | number: '1.2-2' }}%</span>
            <span class="label">window volatility</span>
          </div>
        </div>

        <div class="quotes">
          @for (quote of store.quotes(); track quote.symbol) {
            <article class="quote" [class.flash-up]="quote.price > quote.previous" [class.flash-down]="quote.price < quote.previous">
              <div class="quote-head">
                <div>
                  <strong class="symbol">{{ quote.symbol }}</strong>
                  <span class="muted small">{{ quote.name }}</span>
                </div>
                <span
                  class="delta"
                  [class.up]="quote.price >= quote.open"
                  [class.down]="quote.price < quote.open"
                >
                  {{ pctVsOpen(quote) > 0 ? '+' : '' }}{{ pctVsOpen(quote) | number: '1.2-2' }}%
                </span>
              </div>

              <div class="quote-body">
                <div class="price">
                  &#36;{{ quote.price | number: '1.2-2' }}
                  <span class="tick" [class.up]="quote.price > quote.previous" [class.down]="quote.price < quote.previous">
                    {{ tickDelta(quote) > 0 ? '▲' : tickDelta(quote) < 0 ? '▼' : '·' }}
                    {{ tickDelta(quote) | number: '1.2-2' }}
                  </span>
                </div>

                <svg class="spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
                  <polyline
                    [attr.points]="sparkline(quote.history)"
                    [class.up]="quote.price >= quote.open"
                    [class.down]="quote.price < quote.open"
                  />
                </svg>
              </div>
            </article>
          }
        </div>

        <div class="grid two">
          <div class="demo">
            <p class="demo-label">Feed events (effect of each tick)</p>
            <ul class="log">
              @for (event of store.events(); track event.id) {
                <li [class.up]="event.kind === 'up'" [class.down]="event.kind === 'down'">
                  <span class="mono time">{{ event.at | date: 'HH:mm:ss' }}</span>
                  {{ event.text }}
                </li>
              } @empty {
                <li class="empty">Connect the feed to see events.</li>
              }
            </ul>
          </div>

          <div class="demo">
            <p class="demo-label">Derived, not stored</p>
            <p class="small muted">
              The top mover is recomputed from the same quote array. Nothing writes a
              "topMover" field, so it cannot go stale.
            </p>
            @if (store.topMover(); as mover) {
              <div class="mover">
                <strong>{{ mover.symbol }}</strong>
                <span>{{ mover.name }}</span>
                <span class="delta" [class.up]="mover.price >= mover.open" [class.down]="mover.price < mover.open">
                  {{ pctVsOpen(mover) > 0 ? '+' : '' }}{{ pctVsOpen(mover) | number: '1.2-2' }}% vs open
                </span>
              </div>
            }
            <div class="divider"></div>
            <p class="small muted" style="margin: 0">
              <strong style="color: var(--text)">Where the socket goes:</strong> replace
              <code>start()</code> in the store with a <code>WebSocket</code> and call
              <code>quotes.update()</code> from its message handler. No component changes.
            </p>
          </div>
        </div>
      </section>

      <section class="card">
        <h2>Interop: the same observable, both ways</h2>
        <p class="sub">
          <code>toSignal()</code> converts an observable into a signal that unsubscribes with the
          component. The async pipe does the same job with a pipe and a nullable type. Both clocks
          below run off the same kind of source.
        </p>
        <div class="grid two">
          <div class="demo">
            <p class="demo-label">v22 · toSignal(interval(1000))</p>
            <p class="clock mono">{{ signalClock() }}</p>
            <p class="small muted" style="margin: 0">
              A real value at all times — no <code>null</code>, no pipe.
            </p>
          </div>
          <div class="demo">
            <p class="demo-label">v17 · interval(1000) | async</p>
            <p class="clock mono">{{ (pipeClock$ | async) ?? 0 }}</p>
            <p class="small muted" style="margin: 0">
              Works, but the type is nullable and the subscription lives in the template.
            </p>
          </div>
        </div>
      </section>

      <section class="card">
        <h2>The code difference</h2>
        <p class="sub">
          The v17 version is the classic stream-in-a-service pattern. The v22 version keeps the
          timer in the store and exposes only signals.
        </p>
        <app-code-tabs [v17]="v17Code" [v22]="v22Code" />
      </section>

      <div class="grid three">
        <div class="callout success">
          <strong>One owner</strong><br />
          The store starts and stops the feed. A component cannot forget to unsubscribe, because it
          never subscribed.
        </div>
        <div class="callout success">
          <strong>Glitch-free derivation</strong><br />
          Updating four quotes produces one consistent read of every computed stat — not four
          intermediate emissions.
        </div>
        <div class="callout warn">
          <strong>Backpressure is still yours</strong><br />
          A signal holding the latest tick does not queue events. If every message matters, buffer
          them in the store or keep the RxJS pipeline.
        </div>
      </div>
    </div>
  `,
  styles: `
    .controls {
      margin-bottom: 0.9rem;
    }

    .stats-strip {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 0.5rem;
      margin-bottom: 1rem;
    }

    .stat-cell {
      display: flex;
      flex-direction: column;
      padding: 0.55rem 0.7rem;
      border: 1px solid var(--border-soft);
      border-radius: 10px;
      background: var(--surface-2);
    }

    .stat-cell .value {
      font-family: var(--mono);
      font-size: 1.05rem;
      font-weight: 700;
    }

    .stat-cell .label {
      color: var(--faint);
      font-size: 0.7rem;
      letter-spacing: 0.04em;
    }

    .up {
      color: var(--ok);
    }

    .down {
      color: var(--danger);
    }

    .quotes {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.7rem;
      margin-bottom: 1rem;
    }

    .quote {
      border: 1px solid var(--border-soft);
      border-radius: 12px;
      padding: 0.75rem 0.85rem;
      background: var(--bg-soft);
      transition: border-color 0.25s ease, background 0.25s ease;
    }

    .quote.flash-up {
      border-color: rgba(52, 211, 153, 0.45);
    }

    .quote.flash-down {
      border-color: rgba(248, 113, 113, 0.45);
    }

    .quote-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 0.5rem;
    }

    .symbol {
      font-family: var(--mono);
      letter-spacing: 0.04em;
      margin-right: 0.4rem;
    }

    .delta {
      font-family: var(--mono);
      font-size: 0.78rem;
      color: var(--muted);
    }

    .quote-body {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      margin-top: 0.35rem;
    }

    .price {
      font-family: var(--mono);
      font-size: 1.15rem;
      font-weight: 700;
      white-space: nowrap;
    }

    .tick {
      font-size: 0.7rem;
      font-weight: 600;
      margin-left: 0.3rem;
      color: var(--faint);
    }

    .spark {
      width: 46%;
      height: 32px;
      flex: none;
    }

    .spark polyline {
      fill: none;
      stroke-width: 1.6;
      vector-effect: non-scaling-stroke;
      stroke-linejoin: round;
    }

    .spark polyline.up {
      stroke: var(--ok);
    }

    .spark polyline.down {
      stroke: var(--danger);
    }

    .log {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
      min-height: 8.5rem;
    }

    .log li {
      font-size: 0.78rem;
      color: var(--muted);
      border-left: 2px solid var(--border);
      padding-left: 0.5rem;
    }

    .log li.up {
      border-left-color: var(--ok);
    }

    .log li.down {
      border-left-color: var(--danger);
    }

    .log .time {
      color: var(--faint);
      font-size: 0.68rem;
      margin-right: 0.35rem;
    }

    .log li.empty {
      font-style: italic;
      border-left-color: var(--border);
    }

    .mover {
      display: flex;
      align-items: baseline;
      gap: 0.5rem;
      flex-wrap: wrap;
      padding: 0.5rem 0.7rem;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--surface-2);
      font-size: 0.85rem;
      color: var(--muted);
    }

    .mover strong {
      font-family: var(--mono);
      color: var(--text);
    }

    .clock {
      font-size: 2rem;
      font-weight: 700;
      letter-spacing: -0.02em;
      margin: 0.2rem 0;
      color: var(--accent-3);
    }

    @media (max-width: 900px) {
      .quotes,
      .stats-strip {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 560px) {
      .quotes,
      .stats-strip {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class RealtimePage {
  protected readonly store = inject(RealtimeStore);
  private readonly destroyRef = inject(DestroyRef);

  /** RxJS value exposed as a signal — reads like state, cleans up like a subscription. */
  protected readonly signalClock = toSignal(interval(1000), { initialValue: 0 });
  protected readonly pipeClock$ = interval(1000);

  protected readonly status = this.store.status;
  protected readonly statusLabel = computed(() => {
    switch (this.status()) {
      case 'live':
        return 'live';
      case 'paused':
        return 'paused';
      default:
        return 'idle';
    }
  });

  constructor() {
    // The store is the owner of the feed; the page only asks for it to start.
    this.store.connect();
    this.destroyRef.onDestroy(() => this.store.disconnect());
  }

  protected pctVsOpen(quote: Quote): number {
    return ((quote.price - quote.open) / quote.open) * 100;
  }

  protected tickDelta(quote: Quote): number {
    return quote.price - quote.previous;
  }

  /** Turn the rolling history into a polyline inside a 100×30 viewBox. */
  protected sparkline(history: readonly number[]): string {
    if (history.length < 2) return '';
    const min = Math.min(...history);
    const max = Math.max(...history);
    const span = max - min || 1;
    return history
      .map((value, index) => {
        const x = (index / (history.length - 1)) * 100;
        const y = 28 - ((value - min) / span) * 26;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }

  protected readonly v17Code = `// Angular 17: subscribe in the component, unsubscribe on destroy
@Injectable({ providedIn: 'root' })
export class QuoteFeedService {
  readonly quotes$ = interval(1000).pipe(
    scan(quotes => quotes.map(nextTick), SEED),
    shareReplay({ bufferSize: 1, refCount: true }),
  );
}

@Directive() // or the component itself
export class QuoteTape implements OnInit, OnDestroy {
  private feed = inject(QuoteFeedService);
  private destroy$ = new Subject<void>();

  quotes: Quote[] = [];
  avgChange = 0;

  ngOnInit() {
    this.feed.quotes$
      .pipe(takeUntil(this.destroy$))
      .subscribe(quotes => {
        this.quotes = quotes;
        // derived values must be recomputed by hand
        this.avgChange = avg(quotes);
      });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}

// template (OnPush + async pipe variant)
// @for (q of feed.quotes$ | async; track q.symbol) { ... }`;

  protected readonly v22Code = `// Angular 22: the store owns the feed, the UI reads signals
@Injectable({ providedIn: 'root' })
export class RealtimeStore {
  private readonly _quotes = signal<Quote[]>(SEED);
  private readonly _status = signal<FeedStatus>('idle');

  private timer: ReturnType<typeof setInterval> | null = null;

  readonly quotes = this._quotes.asReadonly();
  readonly status = this._status.asReadonly();

  // recomputed only when quotes change, and only if read
  readonly advancing = computed(
    () => this._quotes().filter(q => q.price > q.previous).length,
  );
  readonly averageChangePct = computed(() => avg(this._quotes()));

  connect() {
    this._status.set('live');
    this.timer = setInterval(() => {
      this._quotes.update(quotes => quotes.map(nextTick));
    }, 1000);
  }

  disconnect() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this._status.set('idle');
  }
}

// component — no lifecycle methods at all
readonly store = inject(RealtimeStore);
constructor() {
  this.store.connect();
  inject(DestroyRef).onDestroy(() => this.store.disconnect());
}`;
}
