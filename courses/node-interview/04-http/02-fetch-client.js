// =============================================================
// 02 — fetch (built-in Node 18+) — ไม่ต้องติดตั้งอะไร
// รัน server ก่อน: npm run http:server   แล้ว: npm run http:client
// =============================================================
const BASE = process.env.API_URL ?? 'http://localhost:4000';

async function main() {
  // ---------- GET ----------
  const res = await fetch(`${BASE}/api/todos`);
  console.log('GET status:', res.status, res.statusText, '| content-type:', res.headers.get('content-type'));
  const todos = await res.json(); // 🎯 body อ่านได้ครั้งเดียว (stream) — json(), text(), arrayBuffer(), blob()
  console.log('todos:', todos);

  // ---------- query string ----------
  const qs = new URLSearchParams({ done: 'false', q: 'linked' });
  console.log('GET with query:', await (await fetch(`${BASE}/api/todos?${qs}`)).json());

  // ---------- POST JSON ----------
  const created = await fetch(`${BASE}/api/todos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer demo-token' },
    body: JSON.stringify({ title: 'Prepare interview' }),
  });
  const todo = await created.json();
  console.log('POST', created.status, 'Location:', created.headers.get('location'), todo);

  // ---------- PATCH / DELETE ----------
  const patched = await fetch(`${BASE}/api/todos/${todo.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ done: true }),
  });
  console.log('PATCH', patched.status, await patched.json());
  console.log('DELETE', (await fetch(`${BASE}/api/todos/${todo.id}`, { method: 'DELETE' })).status);

  // ---------- 🎯 fetch ไม่ throw เมื่อได้ 4xx/5xx! ต้องเช็ค res.ok เอง ----------
  const notFound = await fetch(`${BASE}/api/todos/nope`);
  console.log('404 → res.ok =', notFound.ok, '(ไม่ throw)', await notFound.json());

  // ---------- Timeout ด้วย AbortSignal ----------
  try {
    await fetch(`${BASE}/api/slow?ms=2000`, { signal: AbortSignal.timeout(500) });
  } catch (e) {
    console.log('timeout →', e.name); // TimeoutError
  }

  // ---------- Cancel เอง ด้วย AbortController ----------
  const ctrl = new AbortController();
  setTimeout(() => ctrl.abort(), 100);
  try { await fetch(`${BASE}/api/slow?ms=1000`, { signal: ctrl.signal }); } catch (e) { console.log('abort   →', e.name); }

  // ---------- Parallel requests ----------
  const [health, list] = await Promise.all([fetch(`${BASE}/api/health`).then((r) => r.json()), fetch(`${BASE}/api/todos`).then((r) => r.json())]);
  console.log('parallel → health:', health.status, '| todos:', list.length);

  // ---------- เขียน wrapper ให้ใช้ง่ายแบบ axios (pattern ที่ใช้ในโปรเจคจริง) ----------
  const api = createClient(BASE, { retries: 3 });
  console.log('wrapper GET:', (await api.get('/api/todos/1')).title);
  try { await api.get('/api/todos/missing'); } catch (e) { console.log('wrapper error →', e.status, e.body); }
  try { console.log('wrapper retry flaky →', await api.get('/api/flaky')); } catch (e) { console.log('flaky still failing after retries →', e.status); }
}

class HttpError extends Error {
  constructor(status, body) { super(`HTTP ${status}`); this.status = status; this.body = body; }
}

function createClient(baseURL, { timeout = 3000, retries = 0, headers = {} } = {}) {
  async function request(method, path, body) {
    for (let attempt = 0; ; attempt++) {
      const res = await fetch(baseURL + path, {
        method,
        headers: { Accept: 'application/json', ...(body && { 'Content-Type': 'application/json' }), ...headers },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(timeout),
      });
      const data = res.status === 204 ? null : await res.json().catch(() => null);
      if (res.ok) return data;
      // retry เฉพาะ error ที่ "ลองใหม่แล้วอาจหาย" (5xx, 429) ไม่ retry 4xx อื่น
      if ((res.status >= 500 || res.status === 429) && attempt < retries) {
        const delay = 100 * 2 ** attempt;
        console.log(`  retry #${attempt + 1} after ${res.status} in ${delay}ms`);
        await new Promise((r) => setTimeout(r, delay));
        continue;
      }
      throw new HttpError(res.status, data);
    }
  }
  return {
    get: (p) => request('GET', p),
    post: (p, b) => request('POST', p, b),
    patch: (p, b) => request('PATCH', p, b),
    delete: (p) => request('DELETE', p),
  };
}

main().catch((e) => {
  if (e.cause?.code === 'ECONNREFUSED') console.error('❌ ต่อ server ไม่ได้ — รัน "npm run http:server" ก่อน');
  else console.error(e);
  process.exit(1);
});
