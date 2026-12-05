// =============================================================
// 03 — axios: HTTP client ยอดนิยม (ใช้ได้ทั้ง Node และ browser)
// ติดตั้ง: npm install axios (ทำแล้วใน root package.json)
// รัน server ก่อน: npm run http:server   แล้ว: npm run http:axios
// =============================================================
const axios = require('axios');

const BASE = process.env.API_URL ?? 'http://localhost:4000';

// ---------- สร้าง instance (ตั้งค่ากลางครั้งเดียว) ----------
const api = axios.create({
  baseURL: BASE,
  timeout: 3000,
  headers: { 'X-App': 'nodejs-course' },
});

// ---------- Request interceptor: แนบ token / correlation id ทุก request ----------
api.interceptors.request.use((config) => {
  config.headers.Authorization = 'Bearer demo-token';
  config.headers['X-Request-Id'] = crypto.randomUUID();
  config.metadata = { start: Date.now() };
  return config;
});

// ---------- Response interceptor: log + แปลง error ให้อ่านง่าย + retry ----------
api.interceptors.response.use(
  (res) => {
    console.log(`  [axios] ${res.config.method.toUpperCase()} ${res.config.url} → ${res.status} (${Date.now() - res.config.metadata.start}ms)`);
    return res;
  },
  async (error) => {
    const cfg = error.config;
    // retry 5xx สูงสุด 3 ครั้ง
    if (error.response?.status >= 500 && cfg && (cfg.__retry ?? 0) < 3) {
      cfg.__retry = (cfg.__retry ?? 0) + 1;
      console.log(`  [axios] retry #${cfg.__retry} for ${cfg.url}`);
      await new Promise((r) => setTimeout(r, 100 * cfg.__retry));
      return api(cfg);
    }
    return Promise.reject(error);
  },
);

async function main() {
  // GET — axios แปลง JSON ให้แล้วใน res.data
  const { data: todos, status, headers } = await api.get('/api/todos');
  console.log('GET', status, headers['content-type'], todos);

  // query params
  const { data: filtered } = await api.get('/api/todos', { params: { done: true } });
  console.log('params:', filtered);

  // POST — ส่ง object ได้เลย axios ทำ JSON.stringify + Content-Type ให้
  const { data: created } = await api.post('/api/todos', { title: 'Learn axios' });
  console.log('POST:', created);

  await api.patch(`/api/todos/${created.id}`, { done: true });
  await api.delete(`/api/todos/${created.id}`);

  // 🎯 axios throw เมื่อ status ไม่ใช่ 2xx (ต่างจาก fetch)
  try {
    await api.get('/api/todos/does-not-exist');
  } catch (err) {
    if (axios.isAxiosError(err)) {
      if (err.response) console.log('server ตอบ error →', err.response.status, err.response.data); // 4xx/5xx
      else if (err.request) console.log('ไม่มี response (network/timeout) →', err.code);
      else console.log('ตั้งค่า request ผิด →', err.message);
    }
  }

  // validateStatus: กำหนดเองว่า status ไหนไม่ต้อง throw
  const r404 = await api.get('/api/todos/nope', { validateStatus: (s) => s < 500 });
  console.log('validateStatus → ไม่ throw, status =', r404.status);

  // timeout
  try { await api.get('/api/slow', { params: { ms: 2000 }, timeout: 300 }); }
  catch (e) { console.log('timeout →', e.code); } // ECONNABORTED

  // cancel ด้วย AbortController
  const ctrl = new AbortController();
  setTimeout(() => ctrl.abort(), 100);
  try { await api.get('/api/slow', { params: { ms: 1000 }, signal: ctrl.signal }); }
  catch (e) { console.log('cancel →', axios.isCancel(e) ? 'canceled' : e.code); }

  // retry ผ่าน interceptor
  try { console.log('flaky →', (await api.get('/api/flaky')).data); }
  catch (e) { console.log('flaky failed after retries →', e.response?.status); }

  // parallel
  const [a, b] = await Promise.all([api.get('/api/todos/1'), api.get('/api/todos/2')]);
  console.log('parallel →', a.data.title, '|', b.data.title);

  // เรียก API ภายนอก (ต้องมี internet) — ไม่ critical ถ้าพัง
  try {
    const { data } = await axios.get('https://jsonplaceholder.typicode.com/todos/1', { timeout: 3000 });
    console.log('external API →', data.title);
  } catch (e) { console.log('external API ไม่ได้ (offline/firewall) →', e.code ?? e.message); }
}

main().catch((e) => {
  if (e.code === 'ECONNREFUSED') console.error('❌ ต่อ server ไม่ได้ — รัน "npm run http:server" ก่อน');
  else console.error(e.message);
  process.exit(1);
});
