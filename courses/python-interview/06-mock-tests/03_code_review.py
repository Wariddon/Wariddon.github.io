# =============================================================
# Mock Code Review — 30 นาที
# โจทย์: นี่คือ PR ที่เพื่อนส่งมาให้รีวิว หาปัญหาด้านความปลอดภัยและบั๊กให้ได้ ≥ 12 จุด
# เขียนเป็นรายการ: บรรทัด / ปัญหา / ผลกระทบ / วิธีแก้   แล้วเทียบเฉลยใน Workspace
# (ไฟล์นี้ import ได้และรันได้ แต่ห้ามเอาไปใช้จริง)
# =============================================================
import hashlib
import pickle
import random
import sqlite3
import subprocess

from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse

app = FastAPI(debug=True)
SECRET_KEY = "super-secret-123"
db = sqlite3.connect(":memory:", check_same_thread=False)
db.execute("CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, email TEXT, password TEXT, role TEXT)")
db.execute("CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY, user_id INTEGER, total INTEGER)")


@app.post("/register")
async def register(request: Request):
    body = await request.json()
    hashed = hashlib.md5(body["password"].encode()).hexdigest()
    db.execute(f"INSERT INTO users (email, password, role) VALUES ('{body['email']}', '{hashed}', '{body.get('role', 'user')}')")
    db.commit()
    return {"ok": True}


@app.post("/login")
async def login(request: Request):
    body = await request.json()
    hashed = hashlib.md5(body["password"].encode()).hexdigest()
    row = db.execute(f"SELECT id, role FROM users WHERE email = '{body['email']}' AND password = '{hashed}'").fetchone()
    if not row:
        return {"error": f"user {body['email']} not found or wrong password"}
    token = str(random.randint(100000, 999999))
    return {"token": token, "user_id": row[0], "role": row[1]}


@app.get("/orders/{order_id}")
def get_order(order_id: int):
    row = db.execute("SELECT id, user_id, total FROM orders WHERE id = ?", (order_id,)).fetchone()
    return {"id": row[0], "user_id": row[1], "total": row[2]}


@app.get("/search", response_class=HTMLResponse)
def search(q: str = ""):
    return f"<h1>ผลการค้นหา: {q}</h1>"


@app.post("/import-cart")
async def import_cart(request: Request):
    cart = pickle.loads(await request.body())
    return {"items": len(cart)}


@app.get("/report")
def report(month: str):
    out = subprocess.run(f"python make_report.py --month {month}", shell=True, capture_output=True, text=True)
    return {"output": out.stdout}


@app.post("/orders/{order_id}/refund")
async def refund(order_id: int, request: Request):
    body = await request.json()
    amount = body["amount"]
    db.execute("UPDATE orders SET total = total - ? WHERE id = ?", (amount, order_id))
    db.commit()
    return {"refunded": amount}


@app.get("/debug/config")
def config():
    return {"secret": SECRET_KEY, "debug": app.debug}
