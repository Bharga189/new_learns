import { createStore, formatCurrency, debounce, clamp } from '../lib/index.js';
import './style.css';

const products = [
  { id: 'p1', name: 'Keyboard', price: 79 },
  { id: 'p2', name: 'Mouse', price: 39 },
  { id: 'p3', name: 'Monitor', price: 249 },
  { id: 'p4', name: 'Headphones', price: 129 },
];

const cartStore = createStore({ items: [], query: '' });

const app = document.querySelector('#app');
if (!app) throw new Error('Missing #app root');

app.innerHTML = `
  <div class="app">
    <header class="hero">
      <h1>Bundle Library Usage</h1>
      <p>Consume a bundled library in a real-time demo: reactive store, debounced search and currency formatting.</p>
    </header>

    <section class="card">
      <h2>Product search</h2>
      <input id="search" placeholder="Search products..." />
      <ul id="results" class="list"></ul>
    </section>

    <section class="card">
      <h2>Cart</h2>
      <div id="cart-items" class="list"></div>
      <p class="total">Total: <strong id="total">$0.00</strong></p>
      <button id="clear-cart" class="btn secondary">Clear cart</button>
    </section>

    <section class="card">
      <h2>Bundled library info</h2>
      <button id="load-bundle" class="btn">Load built bundle</button>
      <pre id="bundle-info" class="code">Not loaded yet.</pre>
    </section>
  </div>
`;

const searchInput = document.querySelector('#search');
const resultsEl = document.querySelector('#results');
const cartItemsEl = document.querySelector('#cart-items');
const totalEl = document.querySelector('#total');
const clearBtn = document.querySelector('#clear-cart');
const loadBundleBtn = document.querySelector('#load-bundle');
const bundleInfoEl = document.querySelector('#bundle-info');

function renderResults(query) {
  const normalized = query.trim().toLowerCase();
  const filtered = products.filter((product) =>
    product.name.toLowerCase().includes(normalized),
  );
  resultsEl.innerHTML = filtered
    .map(
      (product) => `
        <li>
          <span>${product.name}</span>
          <button data-id="${product.id}" class="btn small">Add</button>
        </li>
      `,
    )
    .join('');
}

const debouncedSearch = debounce((value) => {
  cartStore.setState((state) => ({ ...state, query: value }));
}, 150);

searchInput.addEventListener('input', (event) => {
  debouncedSearch(event.target.value);
});

resultsEl.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-id]');
  if (!button) return;
  const product = products.find((item) => item.id === button.dataset.id);
  if (!product) return;
  cartStore.setState((state) => ({
    ...state,
    items: [...state.items, { ...product, qty: 1 }],
  }));
});

function renderCart(state) {
  renderResults(state.query);
  cartItemsEl.innerHTML = state.items
    .map(
      (item) => `
        <li>
          <span>${item.name}</span>
          <span>${formatCurrency(item.price)}</span>
        </li>
      `,
    )
    .join('');
  const total = state.items.reduce((sum, item) => sum + item.price, 0);
  totalEl.textContent = formatCurrency(total);
  const clamped = clamp(state.items.length, 0, 99);
  document.title = `Cart (${clamped})`;
}

cartStore.subscribe(renderCart);

clearBtn.addEventListener('click', () => {
  cartStore.setState((state) => ({ ...state, items: [] }));
});

loadBundleBtn.addEventListener('click', async () => {
  try {
    const bundle = await import('../../dist-lib/realtime-kit.es.js');
    bundleInfoEl.textContent = JSON.stringify(bundle.libraryInfo ?? bundle, null, 2);
  } catch (error) {
    bundleInfoEl.textContent = `Bundle not built yet. Run npm run build:lib first.\n${error.message}`;
  }
});
