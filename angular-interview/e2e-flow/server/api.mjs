import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';

const PORT = Number(process.env.PORT ?? 3000);
const LATENCY_MS = 120;

const users = [{ email: 'demo@example.com', password: 'password', name: 'Demo User' }];

/** token -> email, kept in memory so restarting the API revokes every session. */
const sessions = new Map();

let tasks = [
  { id: 1, title: 'Review signup flow', owner: 'Ada', done: false, notes: 'Check redirect and error states.' },
  { id: 2, title: 'Add HTTP interceptor', owner: 'Grace', done: true, notes: 'Attach bearer token on /api requests.' },
  { id: 3, title: 'Write Playwright test', owner: 'Linus', done: false, notes: 'Cover the happy path end to end.' },
  { id: 4, title: 'Cache task list', owner: 'Ada', done: false, notes: 'Consider stale-while-revalidate.' },
  { id: 5, title: 'Ship the demo', owner: 'Grace', done: false, notes: 'Verify build, unit, and e2e before sharing.' },
];

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host}`);
  const path = url.pathname;
  const method = req.method ?? 'GET';

  await delay(LATENCY_MS);

  if (method === 'GET' && path === '/api/health') {
    return send(res, 200, { ok: true });
  }

  if (method === 'POST' && path === '/api/login') {
    const body = await readJson(req);
    const user = users.find((u) => u.email === body?.email && u.password === body?.password);

    if (!user) {
      return send(res, 401, { message: 'Invalid email or password' });
    }

    const token = `demo-${randomUUID()}`;
    sessions.set(token, user.email);

    return send(res, 200, {
      token,
      user: { email: user.email, name: user.name },
    });
  }

  // Everything below requires a token that this process issued.
  const token = (req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
  if (!sessions.has(token)) {
    return send(res, 401, { message: 'Missing or expired session' });
  }

  if (method === 'GET' && path === '/api/tasks') {
    return send(res, 200, tasks);
  }

  const match = /^\/api\/tasks\/(\d+)$/.exec(path);
  if (match) {
    const task = tasks.find((t) => t.id === Number(match[1]));
    if (!task) {
      return send(res, 404, { message: 'Task not found' });
    }

    if (method === 'GET') {
      return send(res, 200, task);
    }

    if (method === 'PATCH') {
      const body = await readJson(req);
      if (typeof body?.done === 'boolean') {
        task.done = body.done;
      }
      if (typeof body?.notes === 'string') {
        task.notes = body.notes;
      }
      return send(res, 200, task);
    }
  }

  return send(res, 404, { message: 'Not found' });
});

server.listen(PORT, () => {
  console.log(`Taskboard API listening on http://localhost:${PORT}`);
});

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

function readJson(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => (raw += chunk));
    req.on('end', () => {
      try {
        resolve(JSON.parse(raw || '{}'));
      } catch {
        resolve(null);
      }
    });
  });
}
