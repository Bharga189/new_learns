export const sections = [
  {
    id: 'optional-chaining',
    title: 'Optional chaining and nullish coalescing',
    level: 'Basic',
    explanation:
      'Safely access nested values and provide fallbacks only for null or undefined.',
    usage: 'Use for API payloads, configuration objects, user profiles and optional DOM elements.',
    code: `const user = { profile: { name: 'Ada' } };\nconst city = user?.address?.city ?? 'Unknown';`,
    run: () => {
      const user = { profile: { name: 'Ada' } };
      const city = user?.address?.city ?? 'Unknown';
      const displayName = user?.profile?.name ?? 'Anonymous';
      return `city=${city}, name=${displayName}`;
    },
  },
  {
    id: 'logical-assignment',
    title: 'Logical assignment operators',
    level: 'Basic',
    explanation:
      'Combine logical checks with assignment for concise default and guard logic.',
    usage: 'Use for caching, lazy initialization, feature flags and default configuration.',
    code: `cache ??= new Map();\nuser.role ||= 'guest';\nsettings.debug &&= isDev;`,
    run: () => {
      const cache = null;
      const state = { cache, user: { role: '' }, settings: { debug: true } };
      state.cache ??= new Map();
      state.user.role ||= 'guest';
      const isDev = false;
      state.settings.debug &&= isDev;
      return JSON.stringify(state);
    },
  },
  {
    id: 'bigint',
    title: 'BigInt and numeric separators',
    level: 'Basic',
    explanation:
      'BigInt supports integers beyond Number.MAX_SAFE_INTEGER. Numeric separators improve readability.',
    usage: 'Use for IDs, timestamps, financial amounts, cryptography and large counters.',
    code: `const maxSafe = 9_007_199_254_740_991;\nconst big = 9_007_199_254_740_992n;`,
    run: () => {
      const maxSafe = 9_007_199_254_740_991;
      const big = 9_007_199_254_740_992n;
      return `maxSafe=${maxSafe}, big=${big}, safe=${Number.isSafeInteger(Number(big))}`;
    },
  },
  {
    id: 'array-object-methods',
    title: 'Array.at, Object.hasOwn and structuredClone',
    level: 'Intermediate',
    explanation:
      'Modern helpers make negative indexing, own-property checks and deep cloning safer.',
    usage: 'Use in data transforms, immutable updates, cache invalidation and defensive parsing.',
    code: `const last = items.at(-1);\nconst has = Object.hasOwn(obj, 'id');\nconst copy = structuredClone(value);`,
    run: () => {
      const items = ['a', 'b', 'c'];
      const obj = Object.create({ inherited: true });
      obj.id = 1;
      const value = { nested: { count: 2 } };
      const copy = structuredClone(value);
      copy.nested.count = 9;
      return `last=${items.at(-1)}, hasOwn=${Object.hasOwn(obj, 'id')}, original=${value.nested.count}`;
    },
  },
  {
    id: 'promise-allsettled',
    title: 'Promise.allSettled and async orchestration',
    level: 'Intermediate',
    explanation:
      'Wait for all promises regardless of failures and inspect each outcome independently.',
    usage: 'Use for parallel API calls, batch processing, dashboards and partial-failure handling.',
    code: `const results = await Promise.allSettled([loadA(), loadB()]);`,
    run: async () => {
      const loadA = () => Promise.resolve('A ok');
      const loadB = () => Promise.reject(new Error('B failed'));
      const results = await Promise.allSettled([loadA(), loadB()]);
      return results.map((r) => (r.status === 'fulfilled' ? r.value : r.reason.message)).join(', ');
    },
  },
  {
    id: 'classes-private',
    title: 'Classes, private fields and static blocks',
    level: 'Intermediate',
    explanation:
      'Private fields enforce encapsulation. Static blocks initialize class-level state safely.',
    usage: 'Use for services, stores, SDK clients and stateful domain models.',
    code: `class Counter {\n  #value = 0;\n  increment() { this.#value += 1; }\n  get value() { return this.#value; }\n}`,
    run: () => {
      class Counter {
        #value = 0;
        static instances = 0;
        static {
          Counter.instances += 1;
        }
        increment() {
          this.#value += 1;
        }
        get value() {
          return this.#value;
        }
      }
      const counter = new Counter();
      counter.increment();
      counter.increment();
      return `value=${counter.value}, instances=${Counter.instances}`;
    },
  },
  {
    id: 'generators',
    title: 'Generators and async iterators',
    level: 'Advanced',
    explanation:
      'Generators produce values lazily. Async iterators handle streams and paginated data.',
    usage: 'Use for large datasets, streaming responses, pagination and event pipelines.',
    code: `function* range(start, end) {\n  for (let i = start; i <= end; i++) yield i;\n}`,
    run: async () => {
      function* range(start, end) {
        for (let i = start; i <= end; i++) yield i;
      }
      const values = [...range(1, 5)];

      async function* pages() {
        yield 'page-1';
        yield 'page-2';
      }
      const collected = [];
      for await (const page of pages()) collected.push(page);

      return `range=${values.join(',')}, pages=${collected.join(',')}`;
    },
  },
  {
    id: 'weakref',
    title: 'WeakRef and FinalizationRegistry',
    level: 'Advanced',
    explanation:
      'Weak references allow objects to be collected when no strong references remain.',
    usage: 'Use for caches, metadata and avoiding memory leaks in long-lived applications.',
    code: `const ref = new WeakRef(target);\nconst value = ref.deref();`,
    run: () => {
      const target = { name: 'cached' };
      const ref = new WeakRef(target);
      return `deref=${ref.deref()?.name ?? 'collected'}`;
    },
  },
  {
    id: 'proxy',
    title: 'Proxy for reactive state',
    level: 'Advanced',
    explanation:
      'Proxy intercepts get and set operations to build reactive stores and validation layers.',
    usage: 'Use for form state, reactive stores, validation and change tracking.',
    code: `const state = new Proxy(base, {\n  set(target, key, value) { ... }\n});`,
    run: () => {
      const changes = [];
      const base = { count: 0 };
      const state = new Proxy(base, {
        set(target, key, value) {
          changes.push(`${String(key)}: ${target[key]} -> ${value}`);
          target[key] = value;
          return true;
        },
      });
      state.count = 1;
      state.count = 2;
      return changes.join('; ');
    },
  },
  {
    id: 'live-search',
    title: 'Realtime: debounced live search',
    level: 'Realtime',
    explanation:
      'Debounce user input to avoid excessive work and keep the UI responsive.',
    usage: 'Use for search boxes, autocomplete, filters and typeahead.',
    code: `function debounce(fn, delay) {\n  let timer;\n  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); };\n}`,
    run: async () => {
      const items = ['Angular', 'JavaScript', 'TypeScript', 'Signals', 'RxJS'];
      function debounce(fn, delay) {
        let timer;
        return (...args) => {
          clearTimeout(timer);
          timer = setTimeout(() => fn(...args), delay);
        };
      }

      let result = '';
      const search = debounce((query) => {
        result = items.filter((item) => item.toLowerCase().includes(query.toLowerCase())).join(', ');
      }, 10);

      search('script');
      await new Promise((resolve) => setTimeout(resolve, 30));
      return `matches=${result}`;
    },
  },
  {
    id: 'live-cart',
    title: 'Realtime: reactive cart',
    level: 'Realtime',
    explanation:
      'A small store with immutable updates and derived totals keeps UI state predictable.',
    usage: 'Use for carts, wishlists, dashboards and any client-side aggregate state.',
    code: `const cart = { items: [], total: 0 };\nfunction add(item) { cart.items = [...cart.items, item]; }`,
    run: () => {
      const cart = { items: [], total: 0 };
      function add(item) {
        cart.items = [...cart.items, item];
        cart.total = cart.items.reduce((sum, current) => sum + current.price, 0);
      }
      add({ name: 'Book', price: 12 });
      add({ name: 'Pen', price: 3 });
      return `items=${cart.items.map((item) => item.name).join(', ')}, total=${cart.total}`;
    },
  },
  {
    id: 'event-stream',
    title: 'Realtime: typed event stream',
    level: 'Realtime',
    explanation:
      'An emitter with a typed event map keeps producers and consumers aligned.',
    usage: 'Use for websockets, UI events, analytics and cross-component messaging.',
    code: `const emitter = new EventEmitter();\nemitter.on('message', handler);\nemitter.emit('message', payload);`,
    run: () => {
      class EventEmitter {
        #handlers = new Map();
        on(event, handler) {
          const list = this.#handlers.get(event) ?? [];
          list.push(handler);
          this.#handlers.set(event, list);
        }
        emit(event, payload) {
          for (const handler of this.#handlers.get(event) ?? []) handler(payload);
        }
      }

      const emitter = new EventEmitter();
      const received = [];
      emitter.on('message', (payload) => received.push(payload.text));
      emitter.emit('message', { text: 'hello' });
      emitter.emit('message', { text: 'world' });
      return `received=${received.join(', ')}`;
    },
  },
];
