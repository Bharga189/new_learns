import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IndexedDbService } from '../core/indexed-db.service';

@Component({
  selector: 'app-offline',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  template: `
    <h2>Offline Persistence (IndexedDB)</h2>
    <textarea [(ngModel)]="draft" rows="4" placeholder="Type a draft..."></textarea>
    <div class="row">
      <button (click)="save()">Save draft</button>
      <button (click)="load()">Load draft</button>
      <button (click)="clear()">Clear</button>
    </div>
    <p class="muted">Status: {{ status() }}</p>
  `,
  styles: `
    textarea { width: 100%; padding: 0.5rem; border: 1px solid var(--color-border); border-radius: var(--radius); font: inherit; }
    .row { display: flex; gap: 0.5rem; margin-top: 0.5rem; }
    button { padding: 0.4rem 0.8rem; border: 1px solid var(--color-border); border-radius: var(--radius); background: var(--color-surface); cursor: pointer; }
    .muted { color: var(--color-muted); font-size: 0.85rem; }
  `,
})
export class OfflineComponent {
  private readonly db = inject(IndexedDbService);
  protected draft = '';
  protected readonly status = signal('idle');

  async save(): Promise<void> {
    await this.db.set('draft', this.draft);
    this.status.set('saved');
  }

  async load(): Promise<void> {
    const v = await this.db.get<string>('draft');
    this.draft = v ?? '';
    this.status.set(v ? 'loaded' : 'empty');
  }

  async clear(): Promise<void> {
    await this.db.delete('draft');
    this.draft = '';
    this.status.set('cleared');
  }
}