// =============================================================
// Mock Code Review / Security Test — 30 นาที
// โจทย์: API นี้ "ทำงานได้" แต่มีปัญหาอย่างน้อย 12 จุด (security, bug, design, performance)
// ให้เขียนรายการ: บรรทัด → ปัญหา → ผลกระทบ → วิธีแก้   แล้วค่อยเทียบเฉลยใน Workspace บทที่ 34
// (ไฟล์นี้ไว้อ่าน ไม่ต้องรัน)
// =============================================================
const express = require('express');
const mysql = require('mysql2');
const crypto = require('crypto');
const app = express();
app.use(express.json());
app.use(require('cors')());                                               // (A)

const db = mysql.createConnection({ host: 'db', user: 'root', password: 'P@ssw0rd', database: 'gov' }); // (B)
const JWT_SECRET = 'secret';                                              // (C)

app.post('/login', (req, res) => {
  const { username, password } = req.body;
  const hash = crypto.createHash('md5').update(password).digest('hex');  // (D)
  db.query(`SELECT * FROM users WHERE username = '${username}' AND password = '${hash}'`, (err, rows) => { // (E)
    if (rows.length === 0) return res.status(200).json({ ok: false, msg: 'user not found' });            // (F)
    const token = require('jsonwebtoken').sign({ id: rows[0].id, role: rows[0].role }, JWT_SECRET);      // (G)
    res.json({ token, user: rows[0] });                                   // (H)
  });
});

app.get('/requests/:id', auth, (req, res) => {
  db.query('SELECT * FROM requests WHERE id = ?', [req.params.id], (err, rows) => {
    res.json(rows[0]);                                                    // (I)
  });
});

app.get('/requests', auth, async (req, res) => {
  db.query('SELECT * FROM requests', async (err, rows) => {              // (J)
    for (const r of rows) {
      r.citizen = await new Promise((ok) => db.query('SELECT * FROM citizens WHERE id = ?', [r.citizen_id], (e, c) => ok(c[0]))); // (K)
    }
    res.json(rows);
  });
});

app.post('/requests/:id/approve', auth, (req, res) => {
  db.query("UPDATE requests SET status = 'approved' WHERE id = ?", [req.params.id]);                    // (L)
  db.query('UPDATE quotas SET used = used + 1 WHERE dept_id = ?', [req.user.deptId]);                    // (M)
  res.send('ok');
});

app.get('/export', (req, res) => {
  const file = req.query.file;
  res.sendFile('/var/app/exports/' + file);                               // (N)
});

app.use((err, req, res, next) => res.status(500).json({ error: err.stack })); // (O)

function auth(req, res, next) {
  const token = req.headers.authorization;
  const user = require('jsonwebtoken').decode(token);                     // (P)
  if (!user) return res.sendStatus(401);
  req.user = user;
  next();
}

app.listen(3000);
