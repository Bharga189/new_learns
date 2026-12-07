import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AuthDemoService {
  readonly isLoggedIn = signal(false);
  readonly activity = signal<{ id: number; text: string }[]>([]);
  private nextId = 1;

  toggle(): void {
    this.isLoggedIn.update((value) => !value);
    this.log(this.isLoggedIn() ? 'Signed in as demo.user' : 'Signed out');
  }

  log(text: string): void {
    const time = new Date().toLocaleTimeString();
    this.activity.update((entries) => [
      { id: this.nextId++, text: `${time} · ${text}` },
      ...entries.slice(0, 5),
    ]);
  }
}
