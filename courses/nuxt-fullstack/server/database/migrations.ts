// migration เรียงตามเวอร์ชัน รันครั้งเดียวต่อฐานข้อมูล (จำไว้ในตาราง schema_migrations)
// แก้ schema = เพิ่ม migration ใหม่ต่อท้าย ห้ามแก้ของเก่าที่รันไปแล้ว
export const migrations: { version: number; name: string; sql: string }[] = [
  {
    version: 1,
    name: "users-sessions-tickets",
    sql: `
      CREATE TABLE users (
        id            INTEGER PRIMARY KEY AUTOINCREMENT,
        email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
        name          TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'agent')),
        created_at    TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE sessions (
        id         TEXT PRIMARY KEY,           -- sha256 ของ token ใน cookie (ไม่เก็บ token ตรง ๆ)
        user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at TEXT NOT NULL
      );
      CREATE TABLE tickets (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        title       TEXT NOT NULL,
        body        TEXT NOT NULL,
        category    TEXT NOT NULL CHECK (category IN ('it', 'building', 'other')),
        priority    TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high')),
        status      TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
        owner_id    INTEGER NOT NULL REFERENCES users(id),
        assignee_id INTEGER REFERENCES users(id),
        created_at  TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX tickets_owner ON tickets(owner_id, created_at);
      CREATE INDEX tickets_status ON tickets(status, created_at);
    `,
  },
  {
    version: 2,
    name: "comments",
    sql: `
      CREATE TABLE comments (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        ticket_id  INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
        author_id  INTEGER NOT NULL REFERENCES users(id),
        body       TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX comments_ticket ON comments(ticket_id, id);
    `,
  },
];
