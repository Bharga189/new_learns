import { TestBed } from '@angular/core/testing';
import { CartStore } from './cart.store';

describe('CartStore', () => {
  let store: CartStore;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    store = TestBed.inject(CartStore);
  });

  it('starts empty', () => {
    expect(store.isEmpty()).toBe(true);
    expect(store.count()).toBe(0);
    expect(store.subtotal()).toBe(0);
  });

  it('adds new items immutably', () => {
    store.add({ id: 'p1', name: 'Keyboard', price: 49 });
    expect(store.items().length).toBe(1);
    expect(store.count()).toBe(1);
    expect(store.subtotal()).toBe(49);
  });

  it('increments quantity for duplicate adds', () => {
    store.add({ id: 'p1', name: 'Keyboard', price: 49 });
    store.add({ id: 'p1', name: 'Keyboard', price: 49 });
    expect(store.items().length).toBe(1);
    expect(store.count()).toBe(2);
    expect(store.subtotal()).toBe(98);
  });

  it('removes item when quantity set to 0', () => {
    store.add({ id: 'p1', name: 'Keyboard', price: 49 });
    store.setQty('p1', 0);
    expect(store.isEmpty()).toBe(true);
  });

  it('clear resets state', () => {
    store.add({ id: 'p1', name: 'Keyboard', price: 49 });
    store.clear();
    expect(store.isEmpty()).toBe(true);
  });
});