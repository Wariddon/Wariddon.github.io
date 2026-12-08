# =============================================================
# 02 — httpx: client ที่ใช้ได้ทั้ง sync และ async + timeout, retry, mock
# ต้องติดตั้ง: python -m pip install httpx
# ไฟล์นี้ไม่ออกเน็ตจริง ใช้ MockTransport จำลอง server (วิธีเดียวกับที่ใช้ในเทสต์)
# =============================================================
import asyncio
import httpx
from _check import check

calls = {"flaky": 0}

def fake_api(request: httpx.Request) -> httpx.Response:
    if request.url.path == "/users/1":
        return httpx.Response(200, json={"id": 1, "name": "ann"})
    if request.url.path == "/flaky":
        calls["flaky"] += 1
        if calls["flaky"] < 3:
            return httpx.Response(503, json={"error": "try later"})
        return httpx.Response(200, json={"ok": True})
    if request.url.path == "/echo":
        return httpx.Response(200, json={"q": request.url.params.get("q"), "auth": request.headers.get("authorization")})
    return httpx.Response(404, json={"error": "not found"})

# ---------- 1) Client: reuse connection, base_url, header กลาง, timeout ----------
client = httpx.Client(
    base_url="https://api.example.test",
    transport=httpx.MockTransport(fake_api),
    headers={"Authorization": "Bearer demo-token"},
    timeout=httpx.Timeout(5.0, connect=2.0),     # ไม่ใส่ timeout = อาจค้างตลอดไป
)

res = client.get("/users/1")
check("GET JSON", (res.status_code, res.json()["name"]), (200, "ann"))
check("query params ถูก encode ให้", client.get("/echo", params={"q": "กาแฟ เย็น"}).json(),
      {"q": "กาแฟ เย็น", "auth": "Bearer demo-token"})

res = client.get("/missing")
check("404 ไม่ raise เอง", res.status_code, 404)
try:
    res.raise_for_status()                       # อยากให้ 4xx/5xx เป็น exception ต้องเรียกเอง
except httpx.HTTPStatusError as e:
    check("raise_for_status", e.response.status_code, 404)

# ---------- 2) retry เฉพาะ error ชั่วคราว (5xx, timeout) พร้อม backoff ----------
def get_with_retry(client, url, attempts=3):
    for i in range(attempts):
        try:
            res = client.get(url)
            if res.status_code < 500:
                return res
        except httpx.TransportError:
            if i == attempts - 1:
                raise
        # จริง ๆ ควร sleep(0.2 * 2**i) ตรงนี้ (ตัดออกให้ไฟล์รันเร็ว)
    return res

check("retry จนได้", (get_with_retry(client, "/flaky").json(), calls["flaky"]), ({"ok": True}, 3))
client.close()

# ---------- 3) AsyncClient: ยิงหลาย request พร้อมกัน ----------
async def main():
    async with httpx.AsyncClient(base_url="https://api.example.test",
                                 transport=httpx.MockTransport(fake_api)) as ac:
        results = await asyncio.gather(*(ac.get(p) for p in ["/users/1", "/missing", "/users/1"]))
        check("async gather", [r.status_code for r in results], [200, 404, 200])

asyncio.run(main())

# ---------- 4) requests vs httpx vs urllib ----------
# urllib   : มากับ Python ไม่ต้องติดตั้ง แต่ API ยาว
# requests : นิยมที่สุด sync อย่างเดียว
# httpx    : API คล้าย requests + async + HTTP/2 + MockTransport สำหรับเทสต์ (FastAPI TestClient ก็ใช้ httpx)
