import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'filterBy' })
export class FilterByPipe implements PipeTransform {
  transform<T>(items: readonly T[] | null | undefined, term: string, key?: keyof T): T[] {
    if (!items) {
      return [];
    }

    const query = term.trim().toLowerCase();
    if (!query) {
      return [...items];
    }

    return items.filter((item) => {
      const value = key ? (item as Record<string, unknown>)[String(key)] : item;
      return String(value).toLowerCase().includes(query);
    });
  }
}
