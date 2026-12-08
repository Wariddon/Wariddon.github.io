# =============================================================
# 01 — HTTP ด้วย standard library ล้วน: http.server (server) + urllib (client)
# รันได้ทันทีไม่ต้องติดตั้งอะไร: python 04-http/01_stdlib_http.py
# =============================================================
import json
import threading
import urllib.error
import urllib.request
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from _check import check

TODOS = {1: {"id": 1, "title": "อ่านบท HTTP", "done": False}}

class Handler(BaseHTTPRequestHandler):
    def _send(self, status, body=None, headers=None):
        data = b"" if body is None else json.dumps(body, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        for k, v in (headers or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path == "/todos":
            return self._send(HTTPStatus.OK, list(TODOS.values()))
        if self.path.startswith("/todos/"):
            todo = TODOS.get(int(self.path.rsplit("/", 1)[1]))
            if todo:
                return self._send(HTTPStatus.OK, todo)
        self._send(HTTPStatus.NOT_FOUND, {"error": "not found"})

    def do_POST(self):
        if self.path != "/todos":
            return self._send(HTTPStatus.NOT_FOUND, {"error": "not found"})
        length = int(self.headers.get("Content-Length", 0))
        try:
            body = json.loads(self.rfile.read(length) or b"{}")
        except json.JSONDecodeError:
            return self._send(HTTPStatus.BAD_REQUEST, {"error": "invalid JSON"})
        if not isinstance(body.get("title"), str) or not body["title"].strip():
            return self._send(HTTPStatus.UNPROCESSABLE_ENTITY, {"error": "title is required"})
        new_id = max(TODOS, default=0) + 1
        TODOS[new_id] = {"id": new_id, "title": body["title"].strip(), "done": False}
        self._send(HTTPStatus.CREATED, TODOS[new_id], {"Location": f"/todos/{new_id}"})

    def log_message(self, *args):        # ปิด log ทุก request ให้ผลลัพธ์อ่านง่าย
        pass

server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)     # port 0 = ให้ OS เลือกพอร์ตว่าง
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{server.server_port}"

# ---------- client ด้วย urllib ----------
def request(method, path, body=None):
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(BASE + path, data=data, method=method,
                                 headers={"Content-Type": "application/json", "Accept": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=5) as res:        # ใส่ timeout เสมอ
            return res.status, dict(res.headers), json.loads(res.read())
    except urllib.error.HTTPError as e:                            # 4xx/5xx เข้ามาที่นี่
        return e.code, dict(e.headers), json.loads(e.read())

status, _, body = request("GET", "/todos")
check("GET list", (status, len(body)), (200, 1))

status, headers, body = request("POST", "/todos", {"title": "  เขียน client  "})
check("POST สร้างใหม่ = 201", (status, body["title"]), (201, "เขียน client"))
check("Location header", headers["Location"], "/todos/2")

status, _, body = request("POST", "/todos", {"title": ""})
check("ข้อมูลไม่ครบ = 422", (status, body), (422, {"error": "title is required"}))

status, _, _ = request("GET", "/todos/99")
check("ไม่เจอ = 404", status, 404)

server.shutdown()
