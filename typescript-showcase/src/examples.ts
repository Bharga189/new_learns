export interface Section {
  id: string;
  title: string;
  level: 'Basic' | 'Intermediate' | 'Advanced' | 'Realtime';
  explanation: string;
  usage: string;
  code: string;
  run: () => string | Promise<string>;
}

const lines = (...values: string[]): string => values.join('\n');

export const sections: Section[] = [
  {
    id: 'basic-types',
    title: 'Basic types and inference',
    level: 'Basic',
    explanation:
      'TypeScript infers types from values, but explicit annotations make contracts clear at boundaries.',
    usage: 'Use for function parameters, public APIs, configuration objects and data returned from services.',
    code: lines(
      'type User = { name: string; age: number; active: boolean };',
      '',
      'function formatUser(user: User): string {',
      '  return `${user.name} (${user.age})${user.active ? " - active" : ""}`;',
      '}',
      '',
      'const ada: User = { name: "Ada", age: 36, active: true };',
      'formatUser(ada);',
    ),
    run: () => {
      type User = { name: string; age: number; active: boolean };
      function formatUser(user: User): string {
        return `${user.name} (${user.age})${user.active ? ' - active' : ''}`;
      }
      const ada: User = { name: 'Ada', age: 36, active: true };
      return formatUser(ada);
    },
  },
  {
    id: 'unions',
    title: 'Union types and narrowing',
    level: 'Basic',
    explanation:
      'A value can be one of several types. Narrowing with typeof, in or custom guards unlocks safe access.',
    usage: 'Use for API responses, optional fields, form values and state that can be loading, success or error.',
    code: lines(
      'type Result<T> =',
      '  | { ok: true; value: T }',
      '  | { ok: false; error: string };',
      '',
      'function unwrap<T>(result: Result<T>): T {',
      '  if (result.ok) return result.value;',
      '  throw new Error(result.error);',
      '}',
    ),
    run: () => {
      type Result<T> = { ok: true; value: T } | { ok: false; error: string };
      function unwrap<T>(result: Result<T>): T {
        if (result.ok) return result.value;
        throw new Error(result.error);
      }
      const success: Result<number> = { ok: true, value: 42 };
      const failure: Result<number> = { ok: false, error: 'Not found' };
      return `success=${unwrap(success)}, failure=${failure.ok ? 'unexpected' : failure.error}`;
    },
  },
  {
    id: 'generics',
    title: 'Generics and constraints',
    level: 'Intermediate',
    explanation:
      'Generics let one implementation work across types while preserving type information at call sites.',
    usage: 'Use for collections, caches, API clients, reusable hooks and component stores.',
    code: lines(
      'function groupBy<T, K extends string | number>(',
      '  items: T[],',
      '  key: (item: T) => K,',
      '): Record<K, T[]> {',
      '  const result = {} as Record<K, T[]>;',
      '  for (const item of items) {',
      '    const group = key(item);',
      '    (result[group] ??= []).push(item);',
      '  }',
      '  return result;',
      '}',
    ),
    run: () => {
      function groupBy<T, K extends string | number>(
        items: T[],
        key: (item: T) => K,
      ): Record<K, T[]> {
        const result = {} as Record<K, T[]>;
        for (const item of items) {
          const group = key(item);
          (result[group] ??= []).push(item);
        }
        return result;
      }
      const users = [
        { name: 'Ada', role: 'admin' },
        { name: 'Lin', role: 'user' },
        { name: 'Max', role: 'admin' },
      ];
      const grouped = groupBy(users, (user) => user.role);
      return JSON.stringify(grouped, null, 2);
    },
  },
  {
    id: 'classes',
    title: 'Classes, inheritance and access modifiers',
    level: 'Basic',
    explanation:
      'Classes model state and behavior. Abstract classes define contracts that subclasses must implement.',
    usage: 'Use for domain models, services, stores and framework components where encapsulation matters.',
    code: lines(
      'abstract class Shape {',
      '  abstract area(): number;',
      '  describe(): string { return `area=${this.area()}`; }',
      '}',
      '',
      'class Circle extends Shape {',
      '  constructor(private readonly radius: number) { super(); }',
      '  area(): number { return Math.PI * this.radius ** 2; }',
      '}',
    ),
    run: () => {
      abstract class Shape {
        abstract area(): number;
        describe(): string {
          return `area=${this.area().toFixed(2)}`;
        }
      }
      class Circle extends Shape {
        constructor(private readonly radius: number) {
          super();
        }
        area(): number {
          return Math.PI * this.radius ** 2;
        }
      }
      return new Circle(3).describe();
    },
  },
  {
    id: 'utility-types',
    title: 'Utility types',
    level: 'Intermediate',
    explanation:
      'Partial, Pick, Omit, Record and Readonly derive new types from existing ones without duplication.',
    usage: 'Use for update payloads, projections, lookup tables and immutable state.',
    code: lines(
      'type User = { id: string; name: string; email: string; age: number };',
      'type UserPreview = Pick<User, "id" | "name">;',
      'type UserUpdate = Partial<Omit<User, "id">>;',
      'type RoleMap = Record<"admin" | "user", number>;',
    ),
    run: () => {
      type User = { id: string; name: string; email: string; age: number };
      type UserPreview = Pick<User, 'id' | 'name'>;
      type UserUpdate = Partial<Omit<User, 'id'>>;
      type RoleMap = Record<'admin' | 'user', number>;

      const preview: UserPreview = { id: 'u-1', name: 'Ada' };
      const update: UserUpdate = { age: 37 };
      const counts: RoleMap = { admin: 2, user: 10 };
      return JSON.stringify({ preview, update, counts }, null, 2);
    },
  },
  {
    id: 'type-guards',
    title: 'Type guards and narrowing unknown',
    level: 'Intermediate',
    explanation:
      'Custom type guards convert unknown input into a trusted shape and keep runtime checks reusable.',
    usage: 'Use at API boundaries, JSON parsing, message handlers and user input processing.',
    code: lines(
      'function isApiError(value: unknown): value is { message: string; status: number } {',
      '  return (',
      '    typeof value === "object" &&',
      '    value !== null &&',
      '    "message" in value &&',
      '    "status" in value',
      '  );',
      '}',
    ),
    run: () => {
      function isApiError(value: unknown): value is { message: string; status: number } {
        return (
          typeof value === 'object' &&
          value !== null &&
          'message' in value &&
          'status' in value
        );
      }
      const input: unknown = { message: 'Timeout', status: 504 };
      return isApiError(input)
        ? `${input.status}: ${input.message}`
        : 'not an API error';
    },
  },
  {
    id: 'conditional-mapped',
    title: 'Conditional and mapped types',
    level: 'Advanced',
    explanation:
      'Conditional types choose a type based on another type. Mapped types transform every property.',
    usage: 'Use for event handlers, form models, DTO transformations and permission-based views.',
    code: lines(
      'type EventPayload = { click: MouseEvent; input: string };',
      'type Handler<T extends keyof EventPayload> = (payload: EventPayload[T]) => void;',
      '',
      'type ReadonlyDeep<T> = { readonly [K in keyof T]: T[K] };',
    ),
    run: () => {
      type EventPayload = { click: MouseEvent; input: string };
      type Handler<T extends keyof EventPayload> = (payload: EventPayload[T]) => void;

      const clickHandler: Handler<'click'> = (event) => {
        void event.clientX;
      };
      const inputHandler: Handler<'input'> = (value) => {
        void value.toUpperCase();
      };

      type ReadonlyDeep<T> = { readonly [K in keyof T]: T[K] };
      const config: ReadonlyDeep<{ retries: number }> = { retries: 3 };

      void clickHandler;
      void inputHandler;
      return `handlers compiled; retries=${config.retries}`;
    },
  },
  {
    id: 'template-literals',
    title: 'Template literal types',
    level: 'Advanced',
    explanation:
      'Template literal types model string patterns and can generate unions of valid string values.',
    usage: 'Use for route names, CSS units, event names, API endpoints and strongly typed identifiers.',
    code: lines(
      'type Route = `/users/${string}` | `/posts/${number}`;',
      'type CssUnit = `${number}px` | `${number}rem`;',
      '',
      'const route: Route = "/users/42";',
      'const size: CssUnit = "1.5rem";',
    ),
    run: () => {
      type Route = `/users/${string}` | `/posts/${number}`;
      type CssUnit = `${number}px` | `${number}rem`;

      const route: Route = '/users/42';
      const size: CssUnit = '1.5rem';
      return `route=${route}, size=${size}`;
    },
  },
  {
    id: 'branded-types',
    title: 'Branded (nominal) types',
    level: 'Advanced',
    explanation:
      'Branded types prevent mixing values that have the same primitive type but different meaning.',
    usage: 'Use for IDs, money, email addresses and other values where accidental misuse is dangerous.',
    code: lines(
      'type UserId = string & { readonly brand: unique symbol };',
      'type OrderId = string & { readonly brand: unique symbol };',
      '',
      'function userId(raw: string): UserId { return raw as UserId; }',
      'function orderId(raw: string): OrderId { return raw as OrderId; }',
    ),
    run: () => {
      type UserId = string & { readonly brand: unique symbol };
      type OrderId = string & { readonly brand: unique symbol };

      function userId(raw: string): UserId {
        return raw as UserId;
      }
      function orderId(raw: string): OrderId {
        return raw as OrderId;
      }

      const user = userId('u-1');
      const order = orderId('o-9');
      return `user=${user}, order=${order}`;
    },
  },
  {
    id: 'api-client',
    title: 'Realtime: typed API client',
    level: 'Realtime',
    explanation:
      'A generic request function centralizes base URL, parsing and error handling while preserving response types.',
    usage: 'Use in service layers and data-access modules to keep components free of fetch boilerplate.',
    code: lines(
      'interface ApiResponse<T> { data: T; status: number; }',
      '',
      'async function request<T>(path: string): Promise<ApiResponse<T>> {',
      '  const response = await fetch(path);',
      '  if (!response.ok) throw new Error(`HTTP ${response.status}`);',
      '  return { data: (await response.json()) as T, status: response.status };',
      '}',
    ),
    run: async () => {
      interface ApiResponse<T> {
        data: T;
        status: number;
      }

      async function request<T>(path: string): Promise<ApiResponse<T>> {
        void path;
        // Simulated network response for an offline-safe realtime example.
        await new Promise((resolve) => setTimeout(resolve, 150));
        const payload = { id: 'u-1', name: 'Ada' };
        return { data: payload as T, status: 200 };
      }

      const response = await request<{ id: string; name: string }>('/api/users/u-1');
      return `status=${response.status}, user=${response.data.name}`;
    },
  },
  {
    id: 'form-state',
    title: 'Realtime: typed form state machine',
    level: 'Realtime',
    explanation:
      'Discriminated unions model async form status precisely and prevent impossible states.',
    usage: 'Use for login, checkout, search and any async action with loading, success and error states.',
    code: lines(
      'type FormState =',
      '  | { status: "idle" }',
      '  | { status: "submitting" }',
      '  | { status: "success"; id: string }',
      '  | { status: "error"; message: string };',
    ),
    run: () => {
      type FormState =
        | { status: 'idle' }
        | { status: 'submitting' }
        | { status: 'success'; id: string }
        | { status: 'error'; message: string };

      let state: FormState = { status: 'idle' };
      const transitions: string[] = [state.status];

      state = { status: 'submitting' };
      transitions.push(state.status);

      state = { status: 'success', id: 'order-42' };
      transitions.push(state.status);

      return `transitions=${transitions.join(' -> ')}`;
    },
  },
  {
    id: 'event-emitter',
    title: 'Realtime: typed event emitter',
    level: 'Realtime',
    explanation:
      'A generic event map keeps event names and payloads type-safe across producers and consumers.',
    usage: 'Use for UI events, websocket messages, analytics and cross-component communication.',
    code: lines(
      'type Events = {',
      '  "user:login": { id: string };',
      '  "cart:add": { sku: string; qty: number };',
      '};',
      '',
      'class Emitter<Events> {',
      '  on<K extends keyof Events>(event: K, handler: (payload: Events[K]) => void) {}',
      '  emit<K extends keyof Events>(event: K, payload: Events[K]) {}',
      '}',
    ),
    run: () => {
      type Events = {
        'user:login': { id: string };
        'cart:add': { sku: string; qty: number };
      };

      class Emitter<TEvents> {
        private handlers = new Map<keyof TEvents, Array<(payload: unknown) => void>>();

        on<K extends keyof TEvents>(event: K, handler: (payload: TEvents[K]) => void): void {
          const list = this.handlers.get(event) ?? [];
          list.push(handler as (payload: unknown) => void);
          this.handlers.set(event, list);
        }

        emit<K extends keyof TEvents>(event: K, payload: TEvents[K]): void {
          for (const handler of this.handlers.get(event) ?? []) {
            handler(payload);
          }
        }
      }

      const emitter = new Emitter<Events>();
      const received: string[] = [];

      emitter.on('user:login', (payload) => {
        received.push(`login:${payload.id}`);
      });
      emitter.on('cart:add', (payload) => {
        received.push(`cart:${payload.sku}x${payload.qty}`);
      });

      emitter.emit('user:login', { id: 'u-1' });
      emitter.emit('cart:add', { sku: 'book', qty: 2 });

      return received.join(', ');
    },
  },
];
