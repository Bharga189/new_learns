import { CommonModule } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { CodeTabsComponent } from '../../shared/code-tabs';

type Kind = 'all' | 'framework' | 'library';
type Status = 'active' | 'pending' | 'archived';

interface Tool {
  name: string;
  year: number;
  kind: Exclude<Kind, 'all'>;
  note: string;
}

@Component({
  selector: 'app-control-flow-page',
  imports: [CommonModule, CodeTabsComponent],
  template: `
    <header class="page-head">
      <p class="eyebrow">Built-in control flow · v17 preview → v18 stable</p>
      <h1>Goodbye structural directives</h1>
      <p class="lead">
        Angular 17 added block syntax directly to templates. <code>&#64;if</code>,
        <code>&#64;for</code>, <code>&#64;switch</code> and <code>&#64;empty</code> replaced
        <code>*ngIf</code>, <code>*ngFor</code> and <code>[ngSwitch]</code> — and v19 added
        <code>&#64;let</code> for local template variables. Both implementations below render the
        same filtered list, side by side.
      </p>
    </header>

    <div class="stack">
      <section class="card">
        <div class="card-head">
          <div>
            <h2>Filter the same data two ways</h2>
            <p class="sub">
              Type to filter by name, then switch the category. The v17 panel uses directives; the
              v22 panel uses blocks and <code>&#64;empty</code>.
            </p>
          </div>
        </div>

        <div class="inline-fields">
          <div class="field">
            <label for="cf-search">Search</label>
            <input
              id="cf-search"
              type="search"
              placeholder="e.g. react, svelte..."
              [value]="query()"
              (input)="query.set($any($event.target).value)"
            />
          </div>
          <div class="row">
            @for (option of kinds; track option) {
              <button
                type="button"
                class="btn small"
                [class.secondary]="kind() !== option"
                (click)="kind.set(option)"
              >
                {{ option === 'all' ? 'All tools' : option + 's' }}
              </button>
            }
          </div>
        </div>

        <div class="grid two demo-grid">
          <div class="demo">
            <p class="demo-label">Angular 17 · structural directives</p>
            <p class="small muted" *ngIf="filtered().length; else noResultsOld">
              Showing {{ filtered().length }} result(s)
            </p>
            <ng-template #noResultsOld>
              <p class="empty">No tools match your filters.</p>
            </ng-template>

            <ul class="tool-list">
              <li *ngFor="let tool of filtered(); trackBy: trackByName">
                <span class="tool-name">{{ tool.name }}</span>
                <span class="pill">{{ tool.kind }}</span>
              </li>
            </ul>
          </div>

          <div class="demo">
            <p class="demo-label">Angular 22 · built-in blocks</p>
            @let resultCount = filtered().length;
            <p class="small muted">
              @if (resultCount === 0) {
                Nothing to show
              } @else if (resultCount === 1) {
                Exactly one match
              } @else {
                {{ resultCount }} matches
              }
            </p>

            <ul class="tool-list">
              @for (tool of filtered(); track tool.name) {
                <li>
                  <span class="tool-name">{{ tool.name }}</span>
                  <span class="pill">{{ tool.kind }}</span>
                </li>
              } @empty {
                <li class="empty-row">No tools match your filters.</li>
              }
            </ul>
          </div>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <div>
            <h3>&#64;switch replaces ngSwitch</h3>
            <p class="sub">One condition, three explicit branches, no container directive.</p>
          </div>
        </div>
        <div class="row" style="margin-bottom: 0.8rem">
          @for (option of statuses; track option) {
            <button
              type="button"
              class="btn small"
              [class.secondary]="status() !== option"
              (click)="status.set(option)"
            >
              {{ option }}
            </button>
          }
        </div>

        <div class="demo">
          @switch (status()) {
            @case ('active') {
              <span class="pill ok">Active — deployments are flowing</span>
            }
            @case ('pending') {
              <span class="pill warn">Pending — waiting for approval</span>
            }
            @default {
              <span class="pill danger">Archived — read only</span>
            }
          }
        </div>
      </section>

      <section class="card">
        <h2>The code difference</h2>
        <p class="sub">
          The block syntax compiles to the same efficient instructions, but removes the extra
          container elements and the need to import <code>CommonModule</code>.
        </p>
        <app-code-tabs [v17]="v17Code" [v22]="v22Code" />
      </section>

      <div class="grid two">
        <div class="callout success">
          <strong>Why it matters:</strong> <code>&#64;for</code> requires an explicit
          <code>track</code> expression, which makes rendering bugs visible instead of silent.
        </div>
        <div class="callout">
          <strong>Migration:</strong> the official schematic rewrites existing templates —
          <code>ng generate &#64;angular/core:control-flow</code>.
        </div>
      </div>
    </div>
  `,
  styles: `
    .demo-grid {
      margin-top: 1rem;
      align-items: start;
    }

    .tool-list {
      list-style: none;
      margin: 0.5rem 0 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
    }

    .tool-list li {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
      padding: 0.35rem 0.55rem;
      border: 1px solid var(--border-soft);
      border-radius: 7px;
      background: var(--surface);
      font-size: 0.85rem;
    }

    .tool-name {
      font-weight: 600;
    }

    .empty-row {
      color: var(--faint);
      font-style: italic;
    }
  `,
})
export class ControlFlowPage {
  protected readonly kinds: Kind[] = ['all', 'framework', 'library'];
  protected readonly statuses: Status[] = ['active', 'pending', 'archived'];

  protected readonly query = signal('');
  protected readonly kind = signal<Kind>('all');
  protected readonly status = signal<Status>('active');

  private readonly tools: Tool[] = [
    { name: 'Angular', year: 2016, kind: 'framework', note: 'Signals, zoneless, forms' },
    { name: 'React', year: 2013, kind: 'library', note: 'Components and hooks' },
    { name: 'Vue', year: 2014, kind: 'framework', note: 'Progressive framework' },
    { name: 'Svelte', year: 2016, kind: 'framework', note: 'Compiled reactivity' },
    { name: 'Solid', year: 2021, kind: 'library', note: 'Fine-grained signals' },
    { name: 'Lit', year: 2018, kind: 'library', note: 'Web components' },
    { name: 'Qwik', year: 2021, kind: 'framework', note: 'Resumability' },
  ];

  protected readonly filtered = computed(() => {
    const term = this.query().trim().toLowerCase();
    const kind = this.kind();
    return this.tools.filter(
      (tool) =>
        (kind === 'all' || tool.kind === kind) &&
        (term === '' || tool.name.toLowerCase().includes(term)),
    );
  });

  protected trackByName(_index: number, tool: Tool): string {
    return tool.name;
  }

  protected readonly v17Code = `<!-- Angular 17: structural directives -->
<ul>
  <li *ngFor="let tool of filtered(); trackBy: trackByName">
    {{ tool.name }}
  </li>
</ul>

<p *ngIf="filtered().length === 0; else empty">
  {{ filtered().length }} matches
</p>
<ng-template #empty>
  <p>No tools match your filters.</p>
</ng-template>`;

  protected readonly v22Code = `<!-- Angular 22: built-in control flow -->
@let resultCount = filtered().length;

@if (resultCount === 0) {
  <p>No tools match your filters.</p>
} @else if (resultCount === 1) {
  <p>Exactly one match</p>
} @else {
  <p>{{ resultCount }} matches</p>
}

<ul>
  @for (tool of filtered(); track tool.name) {
    <li>{{ tool.name }}</li>
  } @empty {
    <li>No tools match your filters.</li>
  }
</ul>

@switch (status()) {
  @case ('active') { <span>Active</span> }
  @case ('pending') { <span>Pending</span> }
  @default { <span>Archived</span> }
}`;
}
