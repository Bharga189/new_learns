import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { StorageService } from './storage.service';

export type Theme = 'light' | 'dark';
const THEME_KEY = 'safeguard.theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private theme: BehaviorSubject<Theme>;
  readonly theme$: Observable<Theme>;

  constructor(private storage: StorageService) {
    this.theme = new BehaviorSubject<Theme>(this.storage.get<Theme>(THEME_KEY) ?? 'light');
    this.theme$ = this.theme.asObservable();
    this.apply(this.theme.value);
  }

  toggle(): void {
    const next: Theme = this.theme.value === 'light' ? 'dark' : 'light';
    this.storage.set(THEME_KEY, next);
    this.theme.next(next);
    this.apply(next);
  }

  private apply(theme: Theme): void {
    document.documentElement.setAttribute('data-theme', theme);
  }
}
