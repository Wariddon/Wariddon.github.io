"""เทสต์ Todo API ด้วย pytest: fixture, parametrize, dependency override, monkeypatch"""
import pytest
from fastapi.testclient import TestClient

import app.main as main
from app.db import Database
from app.main import app, get_db


# ---------- fixture: เตรียมของให้แต่ละเทสต์ แล้วเก็บกวาดให้เอง ----------
@pytest.fixture
def client(tmp_path):
    db = Database(tmp_path / "test.db")              # ฐานใหม่ทุกเทสต์ ไม่ปนกัน
    app.dependency_overrides[get_db] = lambda: db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture
def seeded(client):
    for title in ["Buy milk", "Write tests", "Deploy API", "Buy coffee"]:
        client.post("/api/todos", json={"title": title})
    client.patch("/api/todos/2", json={"done": True})
    return client


def test_health(client):
    assert client.get("/api/health").json() == {"status": "ok"}


def test_create_returns_201_and_location(client):
    res = client.post("/api/todos", json={"title": "  Learn FastAPI  "})
    assert res.status_code == 201
    assert res.headers["location"] == "/api/todos/1"
    assert res.json()["title"] == "Learn FastAPI"
    assert res.json()["done"] is False


# ---------- parametrize: เคสเดียวกันหลายข้อมูล ----------
@pytest.mark.parametrize(
    "body, field",
    [({}, "title"), ({"title": ""}, "title"), ({"title": "x" * 201}, "title"), ({"title": 5}, "title")],
)
def test_create_rejects_bad_input(client, body, field):
    res = client.post("/api/todos", json=body)
    assert res.status_code == 422
    assert res.json()["error"] == "validation_error"
    assert res.json()["detail"][0]["field"] == field


def test_blank_title_after_strip(client):
    res = client.post("/api/todos", json={"title": "   "})
    assert res.status_code == 422


def test_search_filter_sort_paginate(seeded):
    res = seeded.get("/api/todos", params={"q": "buy", "sort": "title"})
    assert [t["title"] for t in res.json()["data"]] == ["Buy coffee", "Buy milk"]

    res = seeded.get("/api/todos", params={"done": "true"})
    assert [t["title"] for t in res.json()["data"]] == ["Write tests"]

    res = seeded.get("/api/todos", params={"limit": 3, "page": 2, "sort": "created_at"})
    assert res.json()["meta"] == {"page": 2, "limit": 3, "total": 4, "total_pages": 2}
    assert [t["title"] for t in res.json()["data"]] == ["Buy coffee"]


def test_search_treats_percent_as_text(seeded):
    seeded.post("/api/todos", json={"title": "100% done"})
    res = seeded.get("/api/todos", params={"q": "%"})
    assert [t["title"] for t in res.json()["data"]] == ["100% done"]


@pytest.mark.parametrize("params", [{"limit": 0}, {"limit": 101}, {"page": 0}, {"sort": "id; DROP TABLE todos"}])
def test_list_rejects_bad_query(seeded, params):
    assert seeded.get("/api/todos", params=params).status_code == 422


def test_patch_only_changes_sent_fields(seeded):
    res = seeded.patch("/api/todos/1", json={"done": True})
    assert res.json()["title"] == "Buy milk"
    assert res.json()["done"] is True


def test_not_found_has_same_error_shape(client):
    for method in ("get", "delete"):
        res = getattr(client, method)("/api/todos/99")
        assert res.status_code == 404
        assert res.json() == {"error": "not_found", "detail": "todo 99 not found"}


def test_delete(seeded):
    assert seeded.delete("/api/todos/1").status_code == 204
    assert seeded.get("/api/todos/1").status_code == 404


def test_cors_preflight(client):
    res = client.options(
        "/api/todos",
        headers={"Origin": "http://localhost:3000", "Access-Control-Request-Method": "POST"},
    )
    assert res.headers["access-control-allow-origin"] == "http://localhost:3000"
    res = client.options(
        "/api/todos",
        headers={"Origin": "https://evil.example", "Access-Control-Request-Method": "POST"},
    )
    assert "access-control-allow-origin" not in res.headers


# ---------- transaction: error กลางทางต้องไม่ทิ้งข้อมูลครึ่ง ๆ ----------
def test_error_inside_transaction_rolls_back(client):
    db = app.dependency_overrides[get_db]()
    with pytest.raises(RuntimeError):
        with db.connect() as conn:
            conn.execute("INSERT INTO todos (title) VALUES ('half')")
            raise RuntimeError("crash before commit")
    assert client.get("/api/todos").json()["meta"]["total"] == 0


# ---------- monkeypatch: แทนที่ของจริงชั่วคราวในเทสต์เดียว ----------
def test_unexpected_error_returns_500(client, monkeypatch):
    def broken(*args, **kwargs):
        raise RuntimeError("db down")

    monkeypatch.setattr(main, "find", broken)         # คืนค่าเดิมให้เองหลังเทสต์จบ
    with TestClient(app, raise_server_exceptions=False) as c:
        res = c.get("/api/todos/1")
    assert res.status_code == 500
