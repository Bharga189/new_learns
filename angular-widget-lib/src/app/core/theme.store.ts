import { computed, Injectable, signal } from '@angular/core';

type Theme = 'light' | 'dark';

@Injectable({ providedIn: 'root' })
export class ThemeStore {
  private readonly _theme = signal<Theme>('light');
  private readonly _accent = signal<string>('#4f46e5');

  readonly theme = this._theme.asReadonly();
  readonly accent = this._accent.asReadonly();
  readonly isDark = computed(() => this._theme() === 'dark');

  setTheme(theme: Theme): void {
    this._theme.set(theme);
  }

  toggle(): void {
    this._theme.update((t) => (t === 'light' ? 'dark' : 'light'));
  }

  setAccent(color: string): void {
    this._accent.set(color);
  }
}