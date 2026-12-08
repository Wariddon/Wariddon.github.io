"""Todo API: FastAPI + SQLite — CRUD, ค้นหา, เรียง, แบ่งหน้า, CORS, error format เดียว

รัน:   cd 05-fullstack
       uvicorn app.main:app --reload --port 8000
เปิด:  http://localhost:8000/docs   (Swagger UI สร้างให้เอง)
เทสต์: python -m pytest -q
"""
import os
from functools import lru_cache
from typing import Annotated, Literal

from fastapi import Depends, FastAPI, HTTPException, Query, Request, Response, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from .db import Database

app = FastAPI(title="Todo API", version="1.0.0")

# CORS: อนุญาตเฉพาะหน้าเว็บที่รู้จัก (อ่านจาก env, คั่นด้วย ,)
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(","),
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Content-Type", "Authorization"],
)

@lru_cache
def get_db() -> Database:              # สร้างครั้งแรกที่ใช้; เทสต์ override ให้ใช้ฐานชั่วคราว
    return Database(os.getenv("TODO_DB", "todos.db"))


DB = Annotated[Database, Depends(get_db)]


# ---------- schema ----------
class TodoIn(BaseModel):
    title: str = Field(min_length=1, max_length=200)


class TodoPatch(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    done: bool | None = None


class Todo(BaseModel):
    id: int
    title: str
    done: bool
    created_at: str


class Page(BaseModel):
    data: list[Todo]
    meta: dict[str, int]


def to_todo(row) -> Todo:
    return Todo(id=row["id"], title=row["title"], done=bool(row["done"]), created_at=row["created_at"])


# ---------- error format เดียวทั้งระบบ: {"error": code, "detail": ...} ----------
@app.exception_handler(HTTPException)
async def http_error(request: Request, exc: HTTPException):
    code = {404: "not_found", 409: "conflict"}.get(exc.status_code, "http_error")
    return JSONResponse(status_code=exc.status_code, content={"error": code, "detail": exc.detail})


@app.exception_handler(RequestValidationError)
async def validation_error(request: Request, exc: RequestValidationError):
    fields = [{"field": ".".join(str(p) for p in e["loc"][1:]), "message": e["msg"]} for e in exc.errors()]
    return JSONResponse(status_code=422, content={"error": "validation_error", "detail": fields})


# ---------- routes ----------
@app.get("/api/health")
def health():
    return {"status": "ok"}


SORTS = {"created_at": "created_at ASC, id ASC", "-created_at": "created_at DESC, id DESC",
         "title": "title COLLATE NOCASE ASC", "-title": "title COLLATE NOCASE DESC"}


@app.get("/api/todos", response_model=Page)
def list_todos(
    db: DB,
    q: Annotated[str | None, Query(max_length=100)] = None,
    done: bool | None = None,
    sort: Literal["created_at", "-created_at", "title", "-title"] = "-created_at",
    page: Annotated[int, Query(ge=1)] = 1,
    limit: Annotated[int, Query(ge=1, le=100)] = 10,
):
    where, params = [], []
    if q:
        where.append("title LIKE ? ESCAPE '\\'")
        params.append("%" + q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%")
    if done is not None:
        where.append("done = ?")
        params.append(int(done))
    clause = f"WHERE {' AND '.join(where)}" if where else ""
    # ค่าจากผู้ใช้ส่งผ่าน ? เสมอ; ORDER BY มาจาก dict ที่เรากำหนดเอง ไม่ใช่ต่อ string จาก input
    with db.connect() as conn:
        total = conn.execute(f"SELECT COUNT(*) FROM todos {clause}", params).fetchone()[0]
        rows = conn.execute(
            f"SELECT * FROM todos {clause} ORDER BY {SORTS[sort]} LIMIT ? OFFSET ?",
            [*params, limit, (page - 1) * limit],
        ).fetchall()
    return Page(data=[to_todo(r) for r in rows],
                meta={"page": page, "limit": limit, "total": total, "total_pages": -(-total // limit)})


@app.post("/api/todos", response_model=Todo, status_code=status.HTTP_201_CREATED)
def create_todo(body: TodoIn, db: DB, response: Response):
    title = body.title.strip()
    if not title:
        raise HTTPException(422, "title must not be blank")
    with db.connect() as conn:
        cur = conn.execute("INSERT INTO todos (title) VALUES (?)", (title,))
        row = conn.execute("SELECT * FROM todos WHERE id = ?", (cur.lastrowid,)).fetchone()
    response.headers["Location"] = f"/api/todos/{row['id']}"
    return to_todo(row)


def find(db: Database, todo_id: int):
    with db.connect() as conn:
        row = conn.execute("SELECT * FROM todos WHERE id = ?", (todo_id,)).fetchone()
    if not row:
        raise HTTPException(404, f"todo {todo_id} not found")
    return row


@app.get("/api/todos/{todo_id}", response_model=Todo)
def get_todo(todo_id: int, db: DB):
    return to_todo(find(db, todo_id))


@app.patch("/api/todos/{todo_id}", response_model=Todo)
def update_todo(todo_id: int, body: TodoPatch, db: DB):
    find(db, todo_id)
    changes = body.model_dump(exclude_unset=True)       # แก้เฉพาะฟิลด์ที่ส่งมา
    if "title" in changes:
        changes["title"] = changes["title"].strip()
    if changes:
        sets = ", ".join(f"{k} = ?" for k in changes)    # k มาจาก model ของเรา ไม่ใช่ข้อความอิสระ
        with db.connect() as conn:
            conn.execute(f"UPDATE todos SET {sets} WHERE id = ?", [*changes.values(), todo_id])
    return to_todo(find(db, todo_id))


@app.delete("/api/todos/{todo_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_todo(todo_id: int, db: DB):
    find(db, todo_id)
    with db.connect() as conn:
        conn.execute("DELETE FROM todos WHERE id = ?", (todo_id,))
