import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="wrap">
      <table>
        <thead>
          <tr>
            @for (col of columns(); track col) {
              <th>{{ col }}</th>
            }
          </tr>
        </thead>
        <tbody>
          @for (row of rows(); track $index) {
            <tr>
              @for (col of columns(); track col) {
                <td>{{ row[col] }}</td>
              }
            </tr>
          } @empty {
            <tr><td class="empty" [attr.colspan]="columns().length">No data</td></tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: `
    .wrap { overflow: auto; border: 1px solid var(--color-border); border-radius: var(--radius); }
    table { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
    th, td { padding: 0.5rem 0.75rem; text-align: left; border-bottom: 1px solid var(--color-border); }
    th { background: #f9fafb; font-weight: 600; }
    .empty { text-align: center; color: var(--color-muted); }
  `,
})
export class TableComponent {
  readonly columns = input<string[]>([]);
  readonly rows = input<Record<string, unknown>[]>([]);
}