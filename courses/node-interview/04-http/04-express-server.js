// =============================================================
// 04 — Express 5: framework ยอดนิยมที่สุดของ Node
// รัน: npm run http:express → http://localhost:4001/api/users
// =============================================================
const express = require('express');

const app = express();
const PORT = Number(process.env.PORT ?? 4001);

// ---------- Middleware 🎯 = ฟังก์ชัน (req, res, next) ที่รันเรียงกันก่อนถึง route ----------
// request → [json parser] → [cors] → [logger] → [auth] → route handler → [error handler] → response
app.use(express.json({ limit: '1mb' }));   // parse JSON body → req.body

app.use((req, res, next) => {               // CORS แบบเขียนเอง (ใช้จริงนิยม lib `cors`)
  res.set({
    'Access-Control-Allow-Origin': process.env.CORS_ORIGIN ?? '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.use((req, res, next) => {               // logger
  const start = Date.now();
  res.on('finish', () => console.log(`${req.method} ${req.originalUrl} → ${res.statusCode} ${Date.now() - start}ms`));
  next();                                   // 🎯 ลืมเรียก next() = request ค้าง
});

// ---------- Auth middleware (ใช้เฉพาะบาง route) ----------
function requireAuth(req, res, next) {
  const token = req.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (token !== 'secret-token') return res.status(401).json({ error: 'Unauthorized' });
  req.user = { id: 'admin' };
  next();
}

// ---------- Validation middleware factory ----------
const validate = (rules) => (req, res, next) => {
  const errors = {};
  for (const [field, check] of Object.entries(rules)) {
    const msg = check(req.body?.[field]);
    if (msg) errors[field] = msg;
  }
  return Object.keys(errors).length ? res.status(400).json({ error: 'Validation failed', details: errors }) : next();
};
const userRules = {
  name: (v) => (typeof v === 'string' && v.trim().length >= 2 ? null : 'name ต้องยาวอย่างน้อย 2 ตัวอักษร'),
  email: (v) => (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v ?? '') ? null : 'email ไม่ถูกต้อง'),
};

// ---------- Data ----------
let nextId = 3;
const users = [
  { id: 1, name: 'Wariddon', email: 'wa@example.com' },
  { id: 2, name: 'Somchai', email: 'somchai@example.com' },
];

// ---------- Router (แยกไฟล์ได้ในโปรเจคจริง: routes/users.js) ----------
const router = express.Router();

router.get('/', (req, res) => {
  // pagination: /api/users?page=1&limit=10
  const page = Math.max(1, Number(req.query.page ?? 1));
  const limit = Math.min(100, Math.max(1, Number(req.query.limit ?? 10)));
  const items = users.slice((page - 1) * limit, page * limit);
  res.json({ data: items, meta: { page, limit, total: users.length } });
});

router.get('/:id', (req, res) => {
  const user = users.find((u) => u.id === Number(req.params.id)); // req.params = path variable
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

router.post('/', requireAuth, validate(userRules), (req, res) => {
  const user = { id: nextId++, name: req.body.name.trim(), email: req.body.email };
  users.push(user);
  res.status(201).location(`/api/users/${user.id}`).json(user);
});

router.delete('/:id', requireAuth, (req, res) => {
  const i = users.findIndex((u) => u.id === Number(req.params.id));
  if (i === -1) return res.status(404).json({ error: 'User not found' });
  users.splice(i, 1);
  res.sendStatus(204);
});

// Express 5: async error ส่งต่อไป error handler อัตโนมัติ (Express 4 ต้อง try/catch + next(err))
router.get('/boom/async', async () => {
  await new Promise((r) => setTimeout(r, 10));
  throw Object.assign(new Error('Something exploded'), { status: 502 });
});

app.use('/api/users', router);
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// ---------- 404 handler (ต้องอยู่หลัง route ทั้งหมด) ----------
app.use((req, res) => res.status(404).json({ error: `Cannot ${req.method} ${req.path}` }));

// ---------- Error handler 🎯 (มี 4 parameter → Express รู้ว่าเป็น error middleware) ----------
app.use((err, req, res, _next) => {
  console.error('error handler:', err.message);
  res.status(err.status ?? 500).json({
    error: err.status ? err.message : 'Internal Server Error', // ไม่ส่ง stack/รายละเอียดภายในให้ client
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Express → http://localhost:${PORT}/api/users`);
    console.log('ลอง POST: curl -X POST localhost:' + PORT + '/api/users -H "Authorization: Bearer secret-token" -H "Content-Type: application/json" -d "{\\"name\\":\\"Nok\\",\\"email\\":\\"nok@x.com\\"}"');
  });
}

module.exports = app; // export ไว้ให้ test (เช่น supertest) import ไปใช้ได้
