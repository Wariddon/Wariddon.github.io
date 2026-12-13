// A loopback-only teaching fixture. The role cookie is a simulation, not authentication.
const http = require('node:http');
const origin = 'http://127.0.0.1:4179';
const escapeText = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const form = `<form method="post" action="/tickets">
  <label>หัวข้อแจ้งซ่อม<input name="subject" autocomplete="off"></label>
  <button>ส่งคำขอ</button>
</form>`;

http.createServer(async (req, res) => {
  function send(status, content) {
    res.writeHead(status, {'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'no-store'});
    res.end(`<!doctype html><html lang="th"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Desk Lab</title><style>
    *{box-sizing:border-box}body{margin:0;padding:16px;color:#192f34;background:#f3f6f8;font:16px/1.6 system-ui}
    main{max-width:32rem;margin:2rem auto;padding:24px;background:white;border:1px solid #c4d3d6;border-radius:12px;overflow-wrap:anywhere}
    h1{font-size:1.45rem}input,button{display:block;font:inherit;padding:10px;border:1px solid #536970;border-radius:6px;margin:6px 0 18px}
    input{width:100%}button{background:#09594e;color:white;cursor:pointer}a{color:#09594e}[role=alert]{color:#992828}
    </style><main><h1>แจ้งซ่อมอุปกรณ์</h1>${content}</main></html>`);
  }
  if (req.headers.host !== '127.0.0.1:4179') return send(400, 'Invalid host');
  if (req.method === 'POST' && req.headers.origin !== origin) return send(403, 'Invalid origin');
  if (req.method === 'GET' && req.url === '/')
    return send(200, form + '<a href="/staff">คิวช่าง</a><form action="/demo" method="post"><button>เข้าเป็นช่างจำลอง</button></form>');
  if (req.method === 'POST' && req.url === '/tickets') {
    let body = '';
    req.setEncoding('utf8');
    for await (const part of req) {
      body += part;
      if (body.length > 4096) return send(413, 'Too large');
    }
    const title = (new URLSearchParams(body).get('subject') || '').trim();
    if (!title) return send(422, form + '<p role="alert">กรุณาระบุหัวข้อ</p>');
    return send(200, '<p role="status">รับเรื่องแล้ว · ' + escapeText(title) + '</p><a href="/">แจ้งอีกครั้ง</a>');
  }
  if (req.method === 'POST' && req.url === '/demo') {
    res.writeHead(303, {'Set-Cookie':'demoRole=staff; Path=/; HttpOnly; SameSite=Strict', Location:'/staff'});
    return res.end();
  }
  if (req.method === 'GET' && req.url === '/staff') {
    if (!(req.headers.cookie || '').split('; ').includes('demoRole=staff'))
      return send(403, '<p role="alert">เฉพาะช่าง</p>');
    return send(200, '<h2>คิวช่างวันนี้</h2><ul><li>LAB-17 · เปลี่ยนสายจอ</li></ul>');
  }
  send(404, 'Not found');
}).listen(4179, '127.0.0.1', () => console.log(origin));
