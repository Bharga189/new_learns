import { Component } from '@angular/core';

@Component({
  selector: 'app-concepts-page',
  template: `
    <header class="page-head">
      <p class="eyebrow">Layer 4 · Concepts · the rules behind the demos</p>
      <h1>What actually changed in the model</h1>
      <p class="lead">
        Angular did not replace RxJS with signals; it changed what the framework itself understands.
        Before, a value was just a field and Angular reloaded a component whenever <em>anything</em>
        might have changed. Now a value tells Angular who reads it, so the framework can update
        precisely those views.
      </p>
    </header>

    <div class="stack">
      <section class="card">
        <h2>Four questions every state design answers</h2>
        <div class="grid two" style="margin-top: 0.8rem">
          <div class="qa-block">
            <h3>1. Where is the source of truth?</h3>
            <p class="small muted">
              One owner per fact. A selected plan is source state; its monthly price is not — it is
              a consequence. Storing both is how totals drift.
            </p>
          </div>
          <div class="qa-block">
            <h3>2. How does it change?</h3>
            <p class="small muted">
              Through named operations on the owner (<code>add()</code>, <code>setQuantity()</code>),
              never by mutating a shared array from a component.
            </p>
          </div>
          <div class="qa-block">
            <h3>3. How is it derived?</h3>
            <p class="small muted">
              v17: operator chains or getters. v22: <code>computed</code>. Either way the rule is
              identical — derive, don't store.
            </p>
          </div>
          <div class="qa-block">
            <h3>4. How do views learn about it?</h3>
            <p class="small muted">
              v17: zone.js says "something happened, check everything". v22: the signal says
              "these consumers changed".
            </p>
          </div>
        </div>
      </section>

      <section class="card">
        <h2>Five kinds of state, and where each lives now</h2>
        <p class="sub">Most "state management" debates are really about mixing these up.</p>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Kind</th>
                <th>Example</th>
                <th>Angular 17 home</th>
                <th>Angular 22 home</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Local UI state</td>
                <td>Open panel, draft input, seat count</td>
                <td>Component fields</td>
                <td><code>signal</code> in the component</td>
              </tr>
              <tr>
                <td>Shared client state</td>
                <td>Cart, session, filter used by two routes</td>
                <td>Injectable service + <code>BehaviorSubject</code></td>
                <td>Injectable service + private signal store</td>
              </tr>
              <tr>
                <td>Server cache</td>
                <td>Plans, orders, profile</td>
                <td>Service + <code>async</code> pipe + loading flags</td>
                <td><code>resource()</code> / <code>httpResource()</code></td>
              </tr>
              <tr>
                <td>Realtime / streaming</td>
                <td>Sockets, ticks, presence</td>
                <td>Observable + manual subscribe or async pipe</td>
                <td>Store owns the stream, exposes signals</td>
              </tr>
              <tr>
                <td>URL state</td>
                <td>Route param, query string, page number</td>
                <td><code>ActivatedRoute</code> observables</td>
                <td>Route inputs + <code>toSignal()</code></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="card">
        <h2>Change detection: the real reason the API changed</h2>
        <div class="grid two">
          <div class="demo">
            <p class="demo-label">Angular 17 · zone.js</p>
            <ul class="checks">
              <li>zone.js patches timers, XHR, promises and DOM events</li>
              <li>Any patch fires a tick from the root</li>
              <li><code>OnPush</code> components are skipped unless marked dirty</li>
              <li>Marking dirty is manual: inputs, events, <code>markForCheck()</code></li>
              <li>A field mutated in a callback that Angular cannot see stays stale</li>
            </ul>
          </div>
          <div class="demo">
            <p class="demo-label">Angular 22 · zoneless signals</p>
            <ul class="checks">
              <li>No zone.js; no monkey patching</li>
              <li>A signal read during rendering registers a consumer</li>
              <li><code>set()</code>/<code>update()</code> notifies exactly those consumers</li>
              <li><code>computed</code> marks dependents lazily and consistently</li>
              <li>No manual dirty-marking; the graph is the dependency list</li>
            </ul>
          </div>
        </div>
        <div class="callout" style="margin-top: 0.9rem">
          <strong>Consequence:</strong> "did I notify Angular?" stops being a design question. What
          remains is "is this value source or derived?" — the part that actually causes bugs.
        </div>
      </section>

      <section class="card">
        <h2>Derived state, before and after</h2>
        <div class="grid two">
          <div class="demo">
            <p class="demo-label">v17 · stored copies</p>
            <pre class="mini-code"><code>items: Item[] = [];
total = 0;          // updated in 6 places
count = 0;          // forgot to update once

add(item: Item) &#123;
  this.items.push(item);      // in-place mutation
  this.total += item.price;
  this.count++;               // easy to miss
&#125;</code></pre>
            <p class="small muted" style="margin: 0">
              Three sources of truth for one array. Every new handler is a chance to desync them.
            </p>
          </div>
          <div class="demo">
            <p class="demo-label">v22 · one source, two computations</p>
            <pre class="mini-code"><code>private readonly _items = signal&lt;Item[]&gt;([]);

readonly items = this._items.asReadonly();
readonly total = computed(() =>
  this._items().reduce((s, i) => s + i.price, 0));
readonly count = computed(() => this._items().length);

add(item: Item) &#123;
  this._items.update(items => [...items, item]);
&#125;</code></pre>
            <p class="small muted" style="margin: 0">
              Impossible to desync: the totals are functions of the array, not siblings of it.
            </p>
          </div>
        </div>
      </section>

      <section class="card">
        <h2>Async state: three booleans became one status</h2>
        <p class="sub">
          The old shape was <code>data</code>, <code>loading</code>, <code>error</code> — three
          fields that could contradict each other. <code>resource()</code> models them as one state
          machine.
        </p>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>v17 pattern</th>
                <th>v22 resource</th>
                <th>What improves</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>loading = true</code> before the call, <code>false</code> in both callbacks</td>
                <td><code>status() === 'loading'</code></td>
                <td>Cannot forget the error path; states are mutually exclusive</td>
              </tr>
              <tr>
                <td><code>error: string | null</code> set by hand</td>
                <td><code>error()</code></td>
                <td>Typed as <code>unknown</code>, no string marshalling required</td>
              </tr>
              <tr>
                <td>Reload: call the method again and reset three fields</td>
                <td><code>reload()</code></td>
                <td>One call, previous value preserved during refetch</td>
              </tr>
              <tr>
                <td><code>switchMap</code> + <code>shareReplay</code> for param-driven fetches</td>
                <td><code>resource(&#123; params, loader &#125;)</code></td>
                <td>Cancellation is built in; params are the dependency</td>
              </tr>
              <tr>
                <td><code>| async</code> with <code>?? []</code> defaults in the template</td>
                <td><code>value()</code> with a typed default</td>
                <td>No nullable values leaking into the template</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="callout warn" style="margin-top: 0.9rem">
          <strong>When to keep RxJS:</strong> request cancellation with custom operators, retry
          policies, debounced search, and anything already written as a stream. Wrap the result with
          <code>toSignal()</code> and the rest of the component reads a plain value.
        </div>
      </section>

      <section class="card">
        <h2>Choosing a store: a ladder, not a religion</h2>
        <ol class="ladder">
          <li>
            <strong>Component signal</strong>
            <span>One component needs it. No service, no ceremony.</span>
          </li>
          <li>
            <strong>Injectable signal store</strong>
            <span
              >Two or more components share it. Private writable signals, public read-only signals,
              <code>computed</code> selectors — exactly what this project's cart does.</span
            >
          </li>
          <li>
            <strong>Feature store with methods</strong>
            <span
              >Add named operations, validation and side effects (persist to storage, notify a
              toast). Still a plain service.</span
            >
          </li>
          <li>
            <strong>&#64;ngrx/signals</strong>
            <span
              >When many features share a global slice, or you want devtools, entity adapters and
              an event log. The mental model stays the same: state + computed + methods.</span
            >
          </li>
          <li>
            <strong>NgRx classic (actions/reducers/effects)</strong>
            <span
              >Large teams with strict audit requirements, time travel and effect-heavy flows. Still
              valid — heavier boilerplate, and it can now be consumed through signals.</span
            >
          </li>
        </ol>
      </section>

      <section class="card">
        <h2>Interop: neither model is a dead end</h2>
        <div class="grid two">
          <div class="demo">
            <p class="demo-label">Observable → signal</p>
            <pre class="mini-code"><code>// needs an injection context (field initializer
// or constructor)
readonly user = toSignal(this.api.user$, &#123;
  initialValue: null,
&#125;);</code></pre>
            <p class="small muted" style="margin: 0">
              Unsubscribes with the component. The template reads <code>user()</code>.
            </p>
          </div>
          <div class="demo">
            <p class="demo-label">Signal → observable</p>
            <pre class="mini-code"><code>readonly query = signal('');

readonly results$ = toObservable(this.query).pipe(
  debounceTime(300),
  switchMap(q => this.api.search(q)),
);</code></pre>
            <p class="small muted" style="margin: 0">
              Keep RxJS where its operators earn their keep, then convert back.
            </p>
          </div>
        </div>
        <div class="callout" style="margin-top: 0.9rem">
          <strong>Both directions are one call.</strong> There is no need to rewrite a working
          stream, and no need to keep a subscription just to read one value.
        </div>
      </section>

      <section class="card">
        <h2>Pitfalls that survive the migration</h2>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Pitfall</th>
                <th>Why it bites</th>
                <th>Fix</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Mutating a signal's array or object in place</td>
                <td>The reference does not change, so nobody is notified</td>
                <td>Always <code>update(v => [...v, next])</code></td>
              </tr>
              <tr>
                <td>Using <code>effect</code> to compute a value</td>
                <td>Runs after render, needs another write to show the result, can loop</td>
                <td><code>computed</code></td>
              </tr>
              <tr>
                <td>Calling <code>toSignal</code> outside an injection context</td>
                <td>No <code>DestroyRef</code> to tie the subscription to</td>
                <td>Field initializer, constructor, or pass an explicit injector</td>
              </tr>
              <tr>
                <td>Keeping the <code>BehaviorSubject</code> and adding a signal mirror</td>
                <td>Two sources of truth, synced by an effect</td>
                <td>Pick one owner, expose the other direction through <code>toSignal</code></td>
              </tr>
              <tr>
                <td>Subscribing manually in a zoneless component</td>
                <td>Nothing marks the view dirty for a plain field</td>
                <td><code>signal.set()</code>, <code>toSignal</code>, or the async pipe</td>
              </tr>
              <tr>
                <td>One giant store for unrelated features</td>
                <td>Every consumer rerenders on unrelated changes</td>
                <td>Split by feature; signals make small stores cheap</td>
              </tr>
              <tr>
                <td>Assuming signals buffer events</td>
                <td>A signal holds the latest value only</td>
                <td>Buffer in the store, or use an RxJS pipeline</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="card">
        <h2>Migration checklist</h2>
        <div class="grid two">
          <ul class="checks">
            <li>Turn the source <code>BehaviorSubject</code> into a private <code>signal</code></li>
            <li>Turn selector streams into <code>computed</code></li>
            <li>Delete <code>| async</code> from templates that read a store</li>
            <li>Replace param-driven <code>switchMap</code> fetches with <code>resource()</code></li>
            <li>Convert route params with <code>toSignal()</code> or route inputs</li>
          </ul>
          <ul class="checks">
            <li>Keep RxJS for debounce, retry, websockets, complex fan-in</li>
            <li>Replace <code>&#64;Input()</code> setters with <code>input()</code> / <code>model()</code></li>
            <li>Remove <code>ChangeDetectorRef.markForCheck()</code> calls</li>
            <li>Stop writing totals into fields — derive them</li>
            <li>Delete <code>allowSignalWrites</code>-era workarounds and manual unsubscribe lists</li>
          </ul>
        </div>
      </section>

      <section class="card">
        <h2>API cheat sheet</h2>
        <div class="cheat">
          <div><code>signal(v)</code><span>Writable source state</span></div>
          <div><code>computed(fn)</code><span>Derived, memoized, lazy</span></div>
          <div><code>linkedSignal()</code><span>Follows a source, stays overridable</span></div>
          <div><code>effect(fn)</code><span>Side effect on change; not for derivation</span></div>
          <div><code>untracked(fn)</code><span>Read without creating a dependency</span></div>
          <div><code>toSignal(obs$)</code><span>Observable → signal, auto-cleanup</span></div>
          <div><code>toObservable(sig)</code><span>Signal → stream for operators</span></div>
          <div><code>resource(&#123;...&#125;)</code><span>Async state machine: value, status, error</span></div>
          <div><code>httpResource(url)</code><span>Same, wired to HttpClient</span></div>
          <div><code>input() / model()</code><span>Reactive inputs, two-way bindable</span></div>
          <div><code>&#64;ngrx/signals</code><span>Framework store: state + computed + methods</span></div>
          <div><code>| async</code><span>Still valid, still fine, still nullable</span></div>
        </div>
      </section>
    </div>
  `,
  styles: `
    .qa-block {
      border: 1px solid var(--border-soft);
      border-radius: 10px;
      background: var(--surface-2);
      padding: 0.8rem 0.9rem;
    }

    .qa-block h3 {
      font-size: 0.9rem;
      margin-bottom: 0.25rem;
    }

    .qa-block p {
      margin: 0;
    }

    .mini-code {
      margin: 0.35rem 0 0.6rem;
      padding: 0.7rem 0.8rem;
      background: var(--code-bg);
      border: 1px solid var(--border-soft);
      border-radius: 8px;
      overflow-x: auto;
      font-size: 0.76rem;
      line-height: 1.5;
      color: #c8d3f0;
    }

    .ladder {
      margin: 0.8rem 0 0;
      padding-left: 1.2rem;
      display: flex;
      flex-direction: column;
      gap: 0.7rem;
      color: var(--muted);
    }

    .ladder li strong {
      display: block;
      color: var(--text);
      font-size: 0.92rem;
    }

    .ladder li span {
      font-size: 0.85rem;
    }

    .cheat {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.45rem;
      margin-top: 0.8rem;
    }

    .cheat > div {
      display: flex;
      flex-direction: column;
      gap: 0.1rem;
      padding: 0.55rem 0.7rem;
      border: 1px solid var(--border-soft);
      border-radius: 9px;
      background: var(--surface-2);
    }

    .cheat code {
      color: #f6c3cf;
      font-size: 0.8rem;
    }

    .cheat span {
      color: var(--muted);
      font-size: 0.76rem;
    }

    ul.checks li {
      font-size: 0.85rem;
    }

    @media (max-width: 700px) {
      .cheat {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class ConceptsPage {}
