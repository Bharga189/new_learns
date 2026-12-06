import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { ToastMessage } from '../models/insurance.models';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private messages = new BehaviorSubject<ToastMessage[]>([]);
  readonly messages$ = this.messages.asObservable();
  private nextId = 1;

  success(text: string): void { this.push('success', text); }
  error(text: string): void { this.push('error', text); }
  info(text: string): void { this.push('info', text); }

  dismiss(id: number): void {
    this.messages.next(this.messages.value.filter((m) => m.id !== id));
  }

  private push(type: ToastMessage['type'], text: string): void {
    const message: ToastMessage = { id: this.nextId++, type, text };
    this.messages.next([...this.messages.value, message]);
    setTimeout(() => this.dismiss(message.id), 4000);
  }
}
