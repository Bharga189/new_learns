const lib = require('../lib/index.js');

const style = document.createElement('style');
style.textContent = `
  body { margin: 0; font-family: system-ui, sans-serif; background: #0b1020; color: #e9edf9; }
  .app { max-width: 900px; margin: 0 auto; padding: 2rem 1rem 3rem; display: flex; flex-direction: column; gap: 1rem; }
  .hero h1 { margin: 0 0 .5rem; }
  .hero p { color: #9aa6c7; max-width: 72ch; }
  .card { background: #121a33; border: 1px solid #2a3766; border-radius: 16px; padding: 1.25rem; box-shadow: 0 18px 50px rgba(0,0,0,.35); }
  .card h2 { margin: 0 0 .8rem; }
  input { width: 100%; background: #0b1020; border: 1px solid #2a3766; border-radius: 10px; color: #e9edf9; padding: .6rem .75rem; font: inherit; }
  .list { list-style: none; margin: .75rem 0 0; padding: 0; display: flex; flex-direction: column; gap: .5rem; }
  .list li { display: flex; align-items: center; justify-content: space-between; gap: .8rem; background: #1a2445; border: 1px solid #2a3766; border-radius: 10px; padding: .6rem .75rem; }
  .btn { border: 1px solid transparent; border-radius: 999px; background: linear-gradient(135deg, #f97316, #ea580c); color: #fff; font: inherit; font-weight: 650; padding: .5rem .9rem; cursor: pointer; }
  .btn.secondary { background: #1a2445; border-color: #2a3766; color: #e9edf9; }
  .btn.small { padding: .3rem .65rem; font-size: .8rem; }
  .total { margin: .75rem 0; font-size: 1.05rem; }
  .code { background: #070a12; border: 1px solid #2a3766; border-radius: 10px; padding: .9rem 1rem; font-family: monospace; font-size: .82rem; color: #c8d3f0; white-space: pre; }
`;
document.head.appendChild(style);

const products = [
  { id: 'p1', name: 'Keyboard', price: 79 },
  { id: 'p2', name: 'Mouse', price: 39 },
  { id: 'p3', name: 'Monitor', price: 249 },
  { id: 'p4', name: 'Headphones', price: 129 },
];

const cartStore = lib.createStore({ items: [], query: '' });

const app = document.getElementById('app');
app.innerHTML = `
  <div class="app">
    <header class="hero">
      <h1>Webpack Library Usage</h1>
      <p>Consume a Webpack-bundled library in a real-time demo: reactive store, debounced search and currency formatting.</p>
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

const searchInput = document.getElementById('search');
const resultsEl = document.getElementById('results');
const cartItemsEl = document.getElementById('cart-items');
const totalEl = document.getElementById('total');
const clearBtn = document.getElementById('clear-cart');
const loadBundleBtn = document.getElementById('load-bundle');
const bundleInfoEl = document.getElementById('bundle-info');

function renderResults(query) {
  const normalized = String(query || '').trim().toLowerCase();
  const filtered = products.filter(function (product) {
    return product.name.toLowerCase().includes(normalized);
  });
  resultsEl.innerHTML = filtered
    .map(function (product) {
      return '<li><span>' + product.name + '</span><button data-id="' + product.id + '" class="btn small">Add</button></li>';
    })
    .join('');
}

const debouncedSearch = lib.debounce(function (value) {
  cartStore.setState(function (state) {
    return { items: state.items, query: value };
  });
}, 150);

searchInput.addEventListener('input', function (event) {
  debouncedSearch(event.target.value);
});

resultsEl.addEventListener('click', function (event) {
  const button = event.target.closest('button[data-id]');
  if (!button) return;
  const product = products.find(function (item) {
    return item.id === button.getAttribute('data-id');
  });
  if (!product) return;
  cartStore.setState(function (state) {
    return {
      items: state.items.concat([{ name: product.name, price: product.price }]),
      query: state.query,
    };
  });
});

function renderCart(state) {
  renderResults(state.query);
  cartItemsEl.innerHTML = state.items
    .map(function (item) {
      return '<li><span>' + item.name + '</span><span>' + lib.formatCurrency(item.price) + '</span></li>';
    })
    .join('');
  const total = state.items.reduce(function (sum, item) {
    return sum + item.price;
  }, 0);
  totalEl.textContent = lib.formatCurrency(total);
  document.title = 'Cart (' + lib.clamp(state.items.length, 0, 99) + ')';
}

cartStore.subscribe(renderCart);

clearBtn.addEventListener('click', function () {
  cartStore.setState(function (state) {
    return { items: [], query: state.query };
  });
});

loadBundleBtn.addEventListener('click', function () {
  bundleInfoEl.textContent = JSON.stringify(lib.libraryInfo, null, 2);
});
