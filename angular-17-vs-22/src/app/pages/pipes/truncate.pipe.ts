import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'truncate' })
export class TruncatePipe implements PipeTransform {
  transform(value: unknown, limit = 40, ellipsis = '…'): string {
    const text = value == null ? '' : String(value);
    if (limit < 0 || text.length <= limit) {
      return text;
    }
    return text.slice(0, limit).trimEnd() + ellipsis;
  }
}
