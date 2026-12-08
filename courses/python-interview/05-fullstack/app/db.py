"""ชั้นฐานข้อมูล: sqlite3 ล้วน (ไม่ใช้ ORM) เพื่อให้เห็น SQL ตรง ๆ"""
import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path

SCHEMA = """
CREATE TABLE IF NOT EXISTS todos (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    title      TEXT    NOT NULL,
    done       INTEGER NOT NULL DEFAULT 0,
    created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_todos_done ON todos(done);
"""


class Database:
    def __init__(self, path: str | Path):
        self.path = str(path)
        with self.connect() as conn:
            conn.executescript(SCHEMA)

    @contextmanager
    def connect(self) -> Iterator[sqlite3.Connection]:
        conn = sqlite3.connect(self.path)
        conn.row_factory = sqlite3.Row            # อ่านคอลัมน์ด้วยชื่อ row["title"]
        try:
            yield conn
            conn.commit()                          # ไม่มี error → commit
        except Exception:
            conn.rollback()                        # มี error → ย้อนทั้งหมด
            raise
        finally:
            conn.close()
