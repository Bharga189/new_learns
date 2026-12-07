import { Component, input, signal } from '@angular/core';

type Tab = 'v17' | 'v22';

/**
 * Two-panel code viewer with the Angular 17 implementation next to the
 * Angular 22 one. Defaults to the current (v22) approach.
 */
@Component({
  selector: 'app-code-tabs',
  template: `
    <div class="code-shell">
      <div class="code-head">
        <div class="tab-buttons" role="tablist" aria-label="Angular version">
          <button
            type="button"
            role="tab"
            [class.active]="tab() === 'v22'"
            [attr.aria-selected]="tab() === 'v22'"
            (click)="tab.set('v22')"
          >
            {{ labelV22() }} <span class="tag">{{ tagV22() }}</span>
          </button>
          <button
            type="button"
            role="tab"
            [class.active]="tab() === 'v17'"
            [attr.aria-selected]="tab() === 'v17'"
            (click)="tab.set('v17')"
          >
            {{ labelV17() }} <span class="tag old">{{ tagV17() }}</span>
          </button>
        </div>
        <button type="button" class="copy" (click)="copy()">
          {{ copied() ? 'Copied' : 'Copy' }}
        </button>
      </div>
      <pre><code>{{ tab() === 'v22' ? v22() : v17() }}</code></pre>
    </div>
  `,
  styles: `
    .code-shell {
      background: var(--code-bg);
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
    }

    .code-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      padding: 0.45rem 0.5rem;
      background: #0c1120;
      border-bottom: 1px solid var(--border-soft);
    }

    .tab-buttons {
      display: flex;
      gap: 0.25rem;
    }

    .tab-buttons button,
    .copy {
      border: 1px solid transparent;
      background: transparent;
      color: var(--faint);
      border-radius: 7px;
      font: inherit;
      font-size: 0.74rem;
      font-weight: 650;
      padding: 0.3rem 0.6rem;
      cursor: pointer;
    }

    .tab-buttons button:hover,
    .copy:hover {
      color: var(--text);
      background: var(--surface-2);
    }

    .tab-buttons button.active {
      color: var(--text);
      background: var(--surface-3);
      border-color: var(--border);
    }

    .tag {
      color: var(--accent);
      font-size: 0.64rem;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      margin-left: 0.2rem;
    }

    .tag.old {
      color: var(--accent-3);
    }

    pre {
      margin: 0;
      padding: 0.95rem 1rem;
      overflow-x: auto;
      font-size: 0.8rem;
      line-height: 1.55;
      color: #c8d3f0;
      tab-size: 2;
    }
  `,
})
export class CodeTabsComponent {
  readonly v17 = input.required<string>();
  readonly v22 = input.required<string>();
  readonly labelV22 = input('Angular 22');
  readonly labelV17 = input('Angular 17');
  readonly tagV22 = input('signals');
  readonly tagV17 = input('rxjs');
  readonly tab = signal<Tab>('v22');
  readonly copied = signal(false);

  async copy(): Promise<void> {
    const text = this.tab() === 'v22' ? this.v22() : this.v17();
    try {
      await navigator.clipboard.writeText(text);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1500);
    } catch {
      this.copied.set(false);
    }
  }
}
