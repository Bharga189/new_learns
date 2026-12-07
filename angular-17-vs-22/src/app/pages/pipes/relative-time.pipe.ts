import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'relativeTime' })
export class RelativeTimePipe implements PipeTransform {
  transform(value: string | number | Date | null | undefined, now = Date.now()): string {
    if (value == null) {
      return '';
    }

    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) {
      return String(value);
    }

    const seconds = Math.round((now - date.getTime()) / 1000);
    const abs = Math.abs(seconds);
    const suffix = seconds >= 0 ? 'ago' : 'from now';

    if (abs < 5) return 'just now';
    if (abs < 60) return `${abs}s ${suffix}`;
    if (abs < 3600) return `${Math.round(abs / 60)}m ${suffix}`;
    if (abs < 86400) return `${Math.round(abs / 3600)}h ${suffix}`;
    return `${Math.round(abs / 86400)}d ${suffix}`;
  }
}
