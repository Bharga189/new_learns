import { Component, OnDestroy, computed, effect, signal } from '@angular/core';
import { CodeTabsComponent } from '../../shared/code-tabs';

interface AppNotification {
  id: number;
  title: string;
  body: string;
  at: string;
  read: boolean;
}

@Component({
  selector: 'app-notifications-page',
  imports: [CodeTabsComponent],
  template: `
    <header class="page-head">
      <p class="eyebrow">Realtime · notifications and push</p>
      <h1>Push notifications: permission, delivery and fallbacks</h1>
      <p class="lead">
        Browser notifications, in-app centers, service-worker push and polling all solve different
        parts of the problem. This page runs the client-side pieces and compares the approaches.
      </p>
    </header>

    <div class="stack">
      <section class="card">
        <div class="card-head">
          <div>
            <h2>1. Permission and local notification</h2>
            <p class="sub">
              The Notification API requires explicit permission. Request it, then trigger a system
              notification from the page.
            </p>
          </div>
          <span class="pill" [class.ok]="permission() === 'granted'">
            {{ permission() }}
          </span>
        </div>

        <div class="row" style="margin-bottom: 0.75rem">
          <button type="button" class="btn small" (click)="requestPermission()">Request permission</button>
          <button type="button" class="btn small secondary" (click)="sendLocal()">Send local notification</button>
        </div>

        <div class="demo">
          <p class="small muted" style="margin: 0">
            Support: <strong style="color: var(--text)">{{ notificationSupport() }}</strong>
          </p>
          <p class="small muted" style="margin: 0.35rem 0 0">
            Permission changes require a user gesture in most browsers.
          </p>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>2. In-app notification center</h2>
            <p class="sub">
              A signal-backed feed is the foundation for toasts and notification centers. It works
              even when the browser blocks system notifications.
            </p>
          </div>
          <span class="pill info">{{ unreadCount() }} unread</span>
        </div>

        <div class="row" style="margin-bottom: 0.75rem">
          <button type="button" class="btn small" (click)="simulateIncoming()">Simulate incoming</button>
          <button type="button" class="btn small secondary" (click)="markAllRead()">Mark all read</button>
          <button type="button" class="btn small ghost" (click)="clearAll()">Clear all</button>
        </div>

        <div class="demo">
          <ul class="list">
            @for (item of notifications(); track item.id) {
              <li>
                <div>
                  <strong style="color: var(--text)">{{ item.title }}</strong>
                  <div class="small muted">{{ item.body }}</div>
                </div>
                <span class="pill" [class.ok]="item.read">{{ item.read ? 'read' : 'new' }}</span>
              </li>
            } @empty {
              <li class="empty">No notifications yet.</li>
            }
          </ul>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>3. Polling for updates</h2>
            <p class="sub">
              When push is unavailable, poll a lightweight endpoint and update the feed. Stop polling
              when the view is inactive.
            </p>
          </div>
          <span class="pill">{{ polling() ? 'polling' : 'stopped' }}</span>
        </div>

        <div class="row" style="margin-bottom: 0.75rem">
          <button type="button" class="btn small" (click)="polling.set(!polling())">
            {{ polling() ? 'Stop polling' : 'Start polling' }}
          </button>
          <span class="small muted">Polls: {{ pollCount() }}</span>
        </div>

        <div class="demo">
          <p class="small muted" style="margin: 0">
            Polling interval: 3 seconds. Each poll adds a simulated notification.
          </p>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h2>4. Push subscription capability check</h2>
            <p class="sub">
              Real Web Push requires a service worker, a push server (VAPID) and a backend. This
              panel checks browser support and shows the subscription flow.
            </p>
          </div>
          <span class="pill info">{{ pushSupport() }}</span>
        </div>

        <div class="row" style="margin-bottom: 0.75rem">
          <button type="button" class="btn small secondary" (click)="checkPushSupport()">Check support</button>
        </div>

        <div class="demo">
          <p class="small muted" style="margin: 0">
            Service worker support: <strong style="color: var(--text)">{{ swSupport() }}</strong>
          </p>
          <p class="small muted" style="margin: 0.35rem 0 0">
            Push subscription support: <strong style="color: var(--text)">{{ pushSupport() }}</strong>
          </p>
          <p class="small muted" style="margin: 0.35rem 0 0">
            {{ pushNote() }}
          </p>
        </div>
      </section>

      <section class="card">
        <h2>The code difference</h2>
        <p class="sub">
          Notification APIs are browser APIs; Angular’s role is permission/state management and
          wiring to services.
        </p>
        <app-code-tabs [v17]="v17Code" [v22]="v22Code" />
      </section>

      <section class="card">
        <h2>Comparison and best fits</h2>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Approach</th>
                <th>Best for</th>
                <th>Pros</th>
                <th>Limitations</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Browser Notification API</td>
                <td>Immediate, OS-level alerts</td>
                <td>Native UX, works outside tab</td>
                <td>Permission required; not supported everywhere</td>
              </tr>
              <tr>
                <td>In-app notification center</td>
                <td>Toasts, feeds, unread badges</td>
                <td>Always available, easy to style</td>
                <td>Only visible while app is open</td>
              </tr>
              <tr>
                <td>Service Worker Push</td>
                <td>True background push</td>
                <td>Works when app is closed</td>
                <td>Needs SW, VAPID keys and backend</td>
              </tr>
              <tr>
                <td>Firebase Cloud Messaging</td>
                <td>Cross-platform push</td>
                <td>Managed infra, analytics</td>
                <td>Vendor lock-in, quota/privacy considerations</td>
              </tr>
              <tr>
                <td>Polling</td>
                <td>Simple status updates</td>
                <td>No permission, easy fallback</td>
                <td>Latency and battery cost</td>
              </tr>
              <tr>
                <td>WebSockets / SSE</td>
                <td>Real-time in-app updates</td>
                <td>Low latency, bidirectional (WS)</td>
                <td>Connection management, no OS notification by itself</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <div class="grid two">
        <section class="card">
          <h3>Recommended defaults</h3>
          <ul class="checks">
            <li>Always provide an in-app notification center.</li>
            <li>Request notification permission after user intent.</li>
            <li>Use polling as a fallback for unsupported browsers.</li>
            <li>Use service-worker push only when background delivery is required.</li>
          </ul>
        </section>

        <section class="card">
          <h3>Anti-patterns</h3>
          <ul class="checks">
            <li>Do not request permission on page load.</li>
            <li>Do not spam notifications; group and throttle.</li>
            <li>Do not rely on push without an in-app fallback.</li>
            <li>Do not store sensitive data in notification payloads.</li>
          </ul>
        </section>
      </div>
    </div>
  `,
  styles: ``,
})
export class NotificationsPage implements OnDestroy {
  private notificationId = 0;
  private pollHandle: ReturnType<typeof setInterval> | null = null;

  protected readonly permission = signal<string>(this.getPermission());
  protected readonly notifications = signal<AppNotification[]>([]);
  protected readonly polling = signal(false);
  protected readonly pollCount = signal(0);

  protected readonly unreadCount = computed(
    () => this.notifications().filter((item) => !item.read).length,
  );

  protected readonly notificationSupport = computed(() =>
    'Notification' in window ? 'supported' : 'unsupported',
  );

  protected readonly swSupport = signal<string>('not checked');
  protected readonly pushSupport = signal<string>('not checked');
  protected readonly pushNote = signal<string>(
    'Click “Check support” to inspect service worker and Push API availability.',
  );

  protected readonly v17Code = `// Angular 17: service-based state
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly notifications = new BehaviorSubject<Notification[]>([]);
  readonly notifications$ = this.notifications.asObservable();

  push(item: Notification) {
    this.notifications.next([item, ...this.notifications.value]);
  }
}

// Component
export class InboxComponent implements OnInit, OnDestroy {
  notifications: Notification[] = [];
  private sub?: Subscription;

  ngOnInit() {
    this.sub = this.service.notifications$.subscribe((items) => {
      this.notifications = items;
    });
  }

  ngOnDestroy() {
    this.sub?.unsubscribe();
  }
}`;

  protected readonly v22Code = `// Angular 22: signals + effect
@Injectable({ providedIn: 'root' })
export class NotificationService {
  readonly notifications = signal<Notification[]>([]);

  push(item: Notification) {
    this.notifications.update((items) => [item, ...items]);
  }
}

// Component
export class InboxComponent {
  private readonly service = inject(NotificationService);
  readonly notifications = this.service.notifications;
  readonly unread = computed(() =>
    this.notifications().filter((n) => !n.read).length,
  );

  constructor() {
    effect(() => {
      if (this.unread() > 0) {
        document.title = \`(\${this.unread()}) Inbox\`;
      }
    });
  }
}`;

  ngOnDestroy(): void {
    if (this.pollHandle) {
      clearInterval(this.pollHandle);
    }
  }

  protected async requestPermission(): Promise<void> {
    if (!('Notification' in window)) {
      this.permission.set('unsupported');
      return;
    }
    const result = await Notification.requestPermission();
    this.permission.set(result);
  }

  protected sendLocal(): void {
    if ('Notification' in window && this.permission() === 'granted') {
      new Notification('Angular demo notification', {
        body: 'This was triggered from the page.',
      });
    }
    this.addNotification('Local notification', 'Triggered from the demo page.');
  }

  protected simulateIncoming(): void {
    this.addNotification('New update', 'A simulated realtime event arrived.');
  }

  protected markAllRead(): void {
    this.notifications.update((items) => items.map((item) => ({ ...item, read: true })));
  }

  protected clearAll(): void {
    this.notifications.set([]);
  }

  protected checkPushSupport(): void {
    this.swSupport.set('serviceWorker' in navigator ? 'supported' : 'unsupported');
    this.pushSupport.set('PushManager' in window ? 'supported' : 'unsupported');
    this.pushNote.set(
      this.pushSupport() === 'supported'
        ? 'Push is available. A production flow still needs VAPID keys and a backend.'
        : 'Push is unavailable here; use polling or in-app updates instead.',
    );
  }

  private addNotification(title: string, body: string): void {
    const item: AppNotification = {
      id: ++this.notificationId,
      title,
      body,
      at: new Date().toLocaleTimeString(),
      read: false,
    };
    this.notifications.update((items) => [item, ...items].slice(0, 20));
  }

  private getPermission(): string {
    if (!('Notification' in window)) {
      return 'unsupported';
    }
    return Notification.permission;
  }

  constructor() {
    effect(() => {
      const enabled = this.polling();
      if (this.pollHandle) {
        clearInterval(this.pollHandle);
        this.pollHandle = null;
      }
      if (enabled) {
        this.pollHandle = setInterval(() => {
          this.pollCount.update((value) => value + 1);
          this.simulateIncoming();
        }, 3000);
      }
    });
  }

  // Override polling setter behavior by watching in template? Use effect instead.
}
