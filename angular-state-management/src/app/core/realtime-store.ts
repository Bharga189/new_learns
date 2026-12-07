import { computed, Injectable, signal } from '@angular/core';

export type FeedStatus = 'idle' | 'live' | 'paused';

export interface Quote {
  symbol: string;
  name: string;
  price: number;
  open: number;
  previous: number;
  history: number[];
}

export interface FeedEvent {
  id: number;
  at: Date;
  kind: 'info' | 'up' | 'down';
  text: string;
}

const HISTORY_LENGTH = 28;
const TICK_MS = 1000;

const SEED: Omit<Quote, 'history'>[] = [
  { symbol: 'NGX', name: 'Nimbus Grid', price: 184.2, open: 181.4, previous: 184.2 },
  { symbol: 'HLX', name: 'Helix Labs', price: 92.55, open: 94.1, previous: 92.55 },
  { symbol: 'ORB', name: 'Orbit Freight', price: 311.8, open: 305.2, previous: 311.8 },
  { symbol: 'QTZ', name: 'Quartz Energy', price: 47.9, open: 48.6, previous: 47.9 },
];

/**
 * A signal-based realtime store.
 *
 * The "socket" is simulated with an interval so the demo is self-contained and
 * deployable as a static site. Replace `start()`/`stop()` with a WebSocket and
 * the rest of the graph — derived stats, events, UI reads — does not change.
 *
 * Everything the UI needs is either:
 *   • a writable signal owned here (`quotes`, `status`, `events`), or
 *   • a `computed` that derives from those signals (`advancing`, `topMover`, ...).
 *
 * No subscription is stored in a component, so no component can leak a timer.
 */
@Injectable({ providedIn: 'root' })
export class RealtimeStore {
  private readonly _quotes = signal<Quote[]>(
    SEED.map((quote) => ({
      ...quote,
      history: Array.from({ length: HISTORY_LENGTH }, (_, i) =>
        round2(quote.open + ((quote.price - quote.open) * i) / (HISTORY_LENGTH - 1)),
      ),
    })),
  );
  private readonly _status = signal<FeedStatus>('idle');
  private readonly _events = signal<FeedEvent[]>([]);
  private readonly _updates = signal(0);
  private readonly _connectedAt = signal<Date | null>(null);

  private timer: ReturnType<typeof setInterval> | null = null;
  private eventId = 0;

  readonly quotes = this._quotes.asReadonly();
  readonly status = this._status.asReadonly();
  readonly events = this._events.asReadonly();
  readonly updates = this._updates.asReadonly();
  readonly connectedAt = this._connectedAt.asReadonly();

  readonly advancing = computed(() => this._quotes().filter((q) => q.price > q.previous).length);
  readonly declining = computed(() => this._quotes().filter((q) => q.price < q.previous).length);

  readonly averageChangePct = computed(() => {
    const quotes = this._quotes();
    if (!quotes.length) return 0;
    const total = quotes.reduce((sum, q) => sum + (q.price - q.open) / q.open, 0);
    return (total / quotes.length) * 100;
  });

  readonly topMover = computed(() => {
    const [best] = [...this._quotes()].sort(
      (a, b) => Math.abs(b.price - b.open) / b.open - Math.abs(a.price - a.open) / a.open,
    );
    return best ?? null;
  });

  readonly volatility = computed(() => {
    const quotes = this._quotes();
    if (!quotes.length) return 0;
    const total = quotes.reduce((sum, q) => {
      const min = Math.min(...q.history);
      const max = Math.max(...q.history);
      return sum + (max ? (max - min) / max : 0);
    }, 0);
    return (total / quotes.length) * 100;
  });

  connect(): void {
    if (this._status() === 'live') return;
    this._status.set('live');
    this._connectedAt.set(new Date());
    this.pushEvent('info', 'Feed connected — streaming simulated quotes every 1s');
    this.start();
  }

  pause(): void {
    if (this._status() !== 'live') return;
    this._status.set('paused');
    this.stop();
    this.pushEvent('info', 'Feed paused — the last snapshot stays readable');
  }

  resume(): void {
    if (this._status() !== 'paused') return;
    this._status.set('live');
    this.pushEvent('info', 'Feed resumed');
    this.start();
  }

  disconnect(): void {
    this.stop();
    this._status.set('idle');
    this._connectedAt.set(null);
    this.pushEvent('info', 'Feed disconnected — interval cleared');
  }

  private start(): void {
    this.stop();
    this.timer = setInterval(() => this.tick(), TICK_MS);
  }

  private stop(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private tick(): void {
    this._quotes.update((quotes) =>
      quotes.map((quote) => {
        const drift = (Math.random() - 0.48) * 0.011;
        const price = Math.max(1, round2(quote.price * (1 + drift)));
        const deltaPct = ((price - quote.price) / quote.price) * 100;

        if (Math.abs(deltaPct) > 0.6) {
          this.pushEvent(
            deltaPct > 0 ? 'up' : 'down',
            `${quote.symbol} ${deltaPct > 0 ? '+' : ''}${deltaPct.toFixed(2)}% in one tick`,
          );
        }

        return {
          ...quote,
          previous: quote.price,
          price,
          history: [...quote.history.slice(1), price],
        };
      }),
    );
    this._updates.update((count) => count + 1);
  }

  private pushEvent(kind: FeedEvent['kind'], text: string): void {
    const at = new Date();
    this._events.update((events) => [
      { id: ++this.eventId, at, kind, text },
      ...events.slice(0, 7),
    ]);
  }
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
