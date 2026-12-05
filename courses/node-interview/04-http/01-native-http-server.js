// =============================================================
// 01 — REST API ด้วย node:http ล้วน ๆ (เข้าใจว่า Express ทำอะไรให้เรา)
// รัน: node 04-http/01-native-http-server.js   แล้วเปิด http://localhost:4000/api/todos
// =============================================================
const http = require('node:http');
const { randomUUID } = require('node:crypto');

const PORT = Number(process.env.PORT ?? 4000);

// in-memory "database"
const todos = new Map([
  ['1', { id: '1', title: 'Learn Node.js', done: true }],
  ['2', { id: '2', title: 'Practice Linked List', done: false }],
]);

// helper: ส่ง JSON response
function sendJson(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',              // CORS (ให้ browser จาก origin อื่นเรียกได้)
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  res.end(body === undefined ? '' : JSON.stringify(body));
}

// helper: อ่าน body (request เป็น stream → ต้องรวม chunk เอง)
function readJsonBody(req, limit = 1e6) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(Object.assign(new Error('Payload too large'), { status: 413 })); req.destroy(); }
      else chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(Object.assign(new Error('Invalid JSON'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const start = Date.now();
  const url = new URL(req.url, `http://${req.headers.host}`); // แยก path + query string
  const parts = url.pathname.split('/').filter(Boolean);     // '/api/todos/1' → ['api','todos','1']

  // log หลังส่ง response เสร็จ (เหมือน middleware logger)
  res.on('finish', () => console.log(`${req.method} ${url.pathname}${url.search} → ${res.statusCode} (${Date.now() - start}ms)`));

  try {
    if (req.method === 'OPTIONS') return sendJson(res, 204); // CORS preflight

    if (url.pathname === '/' || url.pathname === '/api/health') {
      return sendJson(res, 200, { status: 'ok', uptime: process.uptime() });
    }

    // ---- Routing แบบเขียนมือ ----
    if (parts[0] === 'api' && parts[1] === 'todos') {
      const id = parts[2];

      // GET /api/todos?done=true&q=node
      if (req.method === 'GET' && !id) {
        let list = [...todos.values()];
        const done = url.searchParams.get('done');
        const q = url.searchParams.get('q');
        if (done !== null) list = list.filter((t) => String(t.done) === done);
        if (q) list = list.filter((t) => t.title.toLowerCase().includes(q.toLowerCase()));
        return sendJson(res, 200, list);
      }

      // GET /api/todos/:id
      if (req.method === 'GET' && id) {
        const todo = todos.get(id);
        return todo ? sendJson(res, 200, todo) : sendJson(res, 404, { error: 'Todo not found' });
      }

      // POST /api/todos  body: { "title": "..." }
      if (req.method === 'POST' && !id) {
        const body = await readJsonBody(req);
        if (typeof body.title !== 'string' || !body.title.trim()) {
          return sendJson(res, 400, { error: 'title is required' });
        }
        const todo = { id: randomUUID(), title: body.title.trim(), done: false };
        todos.set(todo.id, todo);
        res.setHeader('Location', `/api/todos/${todo.id}`);
        return sendJson(res, 201, todo);
      }

      // PATCH /api/todos/:id
      if (req.method === 'PATCH' && id) {
        const todo = todos.get(id);
        if (!todo) return sendJson(res, 404, { error: 'Todo not found' });
        const body = await readJsonBody(req);
        if ('title' in body) todo.title = String(body.title);
        if ('done' in body) todo.done = Boolean(body.done);
        return sendJson(res, 200, todo);
      }

      // DELETE /api/todos/:id
      if (req.method === 'DELETE' && id) {
        return todos.delete(id) ? sendJson(res, 204) : sendJson(res, 404, { error: 'Todo not found' });
      }

      return sendJson(res, 405, { error: 'Method not allowed' });
    }

    // GET /api/slow?ms=2000  — ไว้ทดสอบ timeout ฝั่ง client
    if (url.pathname === '/api/slow') {
      const ms = Number(url.searchParams.get('ms') ?? 2000);
      await new Promise((r) => setTimeout(r, ms));
      return sendJson(res, 200, { waited: ms });
    }

    // GET /api/flaky — พังแบบสุ่ม ไว้ทดสอบ retry
    if (url.pathname === '/api/flaky') {
      return Math.random() < 0.6 ? sendJson(res, 503, { error: 'Service unavailable' }) : sendJson(res, 200, { ok: true });
    }

    sendJson(res, 404, { error: `Route ${req.method} ${url.pathname} not found` });
  } catch (err) {
    sendJson(res, err.status ?? 500, { error: err.message });
  }
});

server.listen(PORT, () => {
  console.log(`node:http server → http://localhost:${PORT}/api/todos`);
  console.log('ลองใน terminal อีกอัน:  npm run http:client   หรือ   npm run http:axios');
});

// Graceful shutdown 🎯 (สำคัญบน Kubernetes: รับ SIGTERM แล้วปิดรับ request ใหม่ รอ request เดิมจบ)
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    console.log(`\n${sig} received → closing server`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 5000).unref();
  });
}

module.exports = server;
