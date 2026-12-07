/**
 * Shared demo data.
 *
 * `Product` is intentionally plain data: no classes, no observables, no signals.
 * Only the *container* of state changes between Angular 17 and Angular 22.
 */
export interface Product {
  id: string;
  name: string;
  price: number;
  emoji: string;
}

export interface CartLine {
  product: Product;
  quantity: number;
}

export const CATALOG: Product[] = [
  { id: 'kb-75', name: 'Mechanical keyboard', price: 89, emoji: '⌨️' },
  { id: 'ms-ergo', name: 'Ergonomic mouse', price: 54, emoji: '🖱️' },
  { id: 'mon-27', name: '27" 4K monitor', price: 329, emoji: '🖥️' },
  { id: 'dock-usb', name: 'USB-C dock', price: 119, emoji: '🔌' },
];

export function lineTotal(line: CartLine): number {
  return line.product.price * line.quantity;
}

export function lineCount(lines: readonly CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

export function subtotalOf(lines: readonly CartLine[]): number {
  return lines.reduce((sum, line) => sum + lineTotal(line), 0);
}

export function addLine(lines: readonly CartLine[], product: Product, quantity = 1): CartLine[] {
  const existing = lines.find((line) => line.product.id === product.id);
  if (!existing) {
    return [...lines, { product, quantity }];
  }
  return lines.map((line) =>
    line.product.id === product.id ? { ...line, quantity: line.quantity + quantity } : line,
  );
}

export function setLineQuantity(
  lines: readonly CartLine[],
  productId: string,
  quantity: number,
): CartLine[] {
  if (quantity <= 0) {
    return lines.filter((line) => line.product.id !== productId);
  }
  return lines.map((line) => (line.product.id === productId ? { ...line, quantity } : line));
}
