import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { migrations } from "../database/migrations";

// เปิดฐานข้อมูลครั้งเดียวต่อ process แล้วใช้ซ้ำ (เก็บใน globalThis กัน HMR ตอน dev เปิดซ้ำ)
const g = globalThis as unknown as { __fixitDb?: DatabaseSync };

export function useDb(): DatabaseSync {
  if (g.__fixitDb) return g.__fixitDb;
  const file = resolve(useRuntimeConfig().dbPath);
  mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  migrate(db);
  g.__fixitDb = db;
  return db;
}

function migrate(db: DatabaseSync) {
  db.exec(
    "CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TEXT NOT NULL DEFAULT (datetime('now')))",
  );
  const done = new Set(
    (db.prepare("SELECT version FROM schema_migrations").all() as { version: number }[]).map((r) => r.version),
  );
  for (const m of migrations) {
    if (done.has(m.version)) continue;
    transaction(db, () => {
      db.exec(m.sql);
      db.prepare("INSERT INTO schema_migrations (version, name) VALUES (?, ?)").run(m.version, m.name);
    });
    console.log(`[db] migrated v${m.version} ${m.name}`);
  }
}

/** รันหลายคำสั่งแบบทั้งหมดหรือไม่มีเลย */
export function transaction<T>(db: DatabaseSync, fn: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
