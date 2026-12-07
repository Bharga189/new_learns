import { computed, Injectable, signal, untracked } from '@angular/core';

export interface DemoItem {
  id: string;
  label: string;
  value: number;
}

@Injectable({ providedIn: 'root' })
export class CdDemoStore {
  private readonly _counterA = signal(0);
  private readonly _counterB = signal(0);
  private readonly _theme = signal<'light' | 'dark'>('light');
  private readonly _items = signal<DemoItem[]>([
    { id: 'i1', label: 'Alpha', value: 1 },
    { id: 'i2', label: 'Beta', value: 2 },
  ]);

  readonly counterA = this._counterA.asReadonly();
  readonly counterB = this._counterB.asReadonly();
  readonly theme = this._theme.asReadonly();
  readonly items = this._items.asReadonly();

  readonly doubledA = computed(() => this._counterA() * 2);
  readonly totalItems = computed(() => this._items().reduce((s, i) => s + i.value, 0));
  readonly isDark = computed(() => this._theme() === 'dark');

  incA(): void {
    this._counterA.update((v) => v + 1);
  }

  incB(): void {
    this._counterB.update((v) => v + 1);
  }

  resetA(): void {
    this._counterA.set(0);
  }

  resetB(): void {
    this._counterB.set(0);
  }

  toggleTheme(): void {
    this._theme.update((t) => (t === 'light' ? 'dark' : 'light'));
  }

  addItem(): void {
    const n = this._items().length + 1;
    this._items.update((items) => [...items, { id: `i${n}`, label: `Item ${n}`, value: n }]);
  }

  removeItem(id: string): void {
    this._items.update((items) => items.filter((i) => i.id !== id));
  }

  // Read A without subscribing (for untracked demo).
  readAUntracked(): number {
    return untracked(() => this._counterA());
  }
}
