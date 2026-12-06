import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'statusColor', standalone: false })
export class StatusColorPipe implements PipeTransform {
  transform(status: string | null | undefined): string {
    switch ((status ?? '').toLowerCase()) {
      case 'active':
      case 'paid':
      case 'approved':
        return 'success';
      case 'pending':
      case 'submitted':
      case 'underreview':
        return 'warning';
      case 'cancelled':
      case 'expired':
      case 'rejected':
      case 'failed':
      case 'inactive':
        return 'danger';
      case 'refunded':
        return 'info';
      default:
        return 'neutral';
    }
  }
}
