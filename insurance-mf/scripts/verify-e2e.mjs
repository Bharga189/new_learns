// Drives the SafeGuard shell in headless Chrome: logs in, then reports the
// rendered page and every gateway response. Run with:
//   node scripts/verify-e2e.mjs
const CDP_HTTP = 'http://localhost:9222';
const APP_URL = process.env.APP_URL || 'http://localhost:4200/';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForChrome() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`${CDP_HTTP}/json/version`);
      if (res.ok) return;
    } catch {}
    await sleep(500);
  }
  throw new Error('Chrome DevTools endpoint not reachable on 9222');
}

const target = await (await fetch(`${CDP_HTTP}/json/new?${encodeURIComponent(APP_URL)}`, { method: 'PUT' })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.addEventListener('open', resolve, { once: true });
  ws.addEventListener('error', reject, { once: true });
});

let nextId = 1;
const pending = new Map();
const apiCalls = [];
const consoleErrors = [];

ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
    return;
  }
  if (msg.method === 'Network.requestWillBeSent' && msg.params.request.url.includes('/api/')) {
    apiCalls.push({ phase: 'request', method: msg.params.request.method, url: msg.params.request.url, headers: msg.params.request.headers });
  }
  if (msg.method === 'Network.responseReceived' && msg.params.response.url.includes('/api/')) {
    apiCalls.push({ phase: 'response', status: msg.params.response.status, url: msg.params.response.url });
  }
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description).join(' '));
  }
});

function send(method, params = {}) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

const evaluate = async (expression) => {
  const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
  return result.result.value;
};

await send('Page.enable');
await send('Runtime.enable');
await send('Network.enable');
await send('Page.navigate', { url: APP_URL });
await sleep(7000);

const before = await evaluate(`({ url: location.pathname, text: document.body.innerText.slice(0, 600) })`);
console.log('--- before login ---');
console.log('path:', before.url);
console.log(before.text);

await evaluate(`(() => {
  const set = (el, value) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  };
  set(document.querySelector('#email'), 'admin@safeguard.io');
  set(document.querySelector('#password'), 'admin123');
  document.querySelector('form button[type="submit"]').click();
  return true;
})()`);

await sleep(9000);
const after = await evaluate(`({ url: location.pathname, text: document.body.innerText.slice(0, 1500), hasSession: !!localStorage.getItem('safeguard.session') })`);
console.log('\n--- after login ---');
console.log('path:', after.url);
console.log('hasSession:', after.hasSession);
console.log(after.text);

// Visit each lazily loaded micro-frontend route and confirm the remote rendered.
for (const route of ['/customers', '/policies', '/claims', '/payments']) {
  await send('Page.navigate', { url: new URL(route, APP_URL).href });
  await sleep(6000);
  const page = await evaluate(`({ path: location.pathname, text: document.body.innerText.replace(/\\s+/g, ' ').slice(0, 400) })`);
  console.log(`\n--- ${route} ---`);
  console.log('path:', page.path);
  console.log(page.text);
}

console.log('\n--- gateway calls ---');
for (const call of apiCalls) {
  const auth = call.headers ? (call.headers.Authorization || call.headers.authorization || 'NO AUTH HEADER') : '';
  console.log(call.phase === 'request' ? `REQ ${call.method}` : `RES ${call.status}`, new URL(call.url).pathname, auth && `[${auth.slice(0, 20)}...]`);
}
console.log('\n--- console errors ---');
console.log(consoleErrors.length ? consoleErrors.map((e) => e.slice(0, 300)).join('\n') : 'none');

ws.close();
