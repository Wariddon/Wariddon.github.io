// ฐานข้อมูล SQLite ที่มากับ Node 24 (node:sqlite) — ไม่ต้องลงอะไรเพิ่ม ไฟล์อยู่ที่ data/shop.db
//
// ทำไมไม่เก็บใน array ธรรมดา? Next แยก bundle ของ Route Handler กับหน้าเว็บออกจากกัน
// ตัวแปรระดับ module จึงไม่ใช่ก้อนเดียวกัน (POST เพิ่มสินค้าแล้วหน้าเว็บไม่เห็น) และหายเมื่อรีสตาร์ท
// และบน serverless แต่ละ request อาจอยู่คนละเครื่อง → state ต้องอยู่นอกโปรเซสเสมอ
import "server-only";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const SEED = [
  ["latte", "ลาเต้", 65, "coffee", "เอสเปรสโซ่กับนมสด"],
  ["americano", "อเมริกาโน่", 55, "coffee", "เอสเปรสโซ่กับน้ำร้อน"],
  ["cold-brew", "โคลด์บรูว์", 80, "coffee", "สกัดเย็น 18 ชั่วโมง"],
  ["thai-tea", "ชาไทย", 50, "tea", "ชาไทยใบชาคัด"],
  ["matcha", "มัทฉะลาเต้", 75, "tea", "มัทฉะจากอูจิ"],
  ["croissant", "ครัวซองต์", 70, "bakery", "เนยฝรั่งเศส อบทุกเช้า"],
] as const;

function open(): DatabaseSync {
  const dir = join(process.cwd(), "data");
  mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(process.env.SHOP_DB ?? join(dir, "shop.db"));
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 3000;
    CREATE TABLE IF NOT EXISTS products (
      slug TEXT PRIMARY KEY, name TEXT NOT NULL, price INTEGER NOT NULL CHECK (price > 0),
      category TEXT NOT NULL, description TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY, slug TEXT NOT NULL REFERENCES products(slug), name TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5), comment TEXT NOT NULL, at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expires_at INTEGER NOT NULL);
  `);
  // ตอน build Next ใช้หลาย worker เปิดไฟล์พร้อมกัน → ล็อกก่อนแล้วค่อยเช็คว่าต้อง seed ไหม
  db.exec("BEGIN IMMEDIATE");
  try {
    const { n } = db.prepare("SELECT COUNT(*) AS n FROM products").get() as { n: number };
    if (n === 0) {
      const insert = db.prepare("INSERT INTO products VALUES (?, ?, ?, ?, ?)");
      for (const row of SEED) insert.run(...row);
      db.prepare("INSERT INTO reviews (slug, name, rating, comment, at) VALUES (?, ?, ?, ?, ?)")
        .run("latte", "ฝน", 5, "นมหอม", "2026-12-01T09:00:00.000Z");
    }
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
  return db;
}

// เปิดครั้งเดียวต่อโปรเซส (ระหว่าง dev ที่ hot reload ให้เก็บไว้บน globalThis ไม่งั้นเปิดซ้ำทุกครั้งที่แก้ไฟล์)
const g = globalThis as unknown as { shopDb?: DatabaseSync };
export const db = g.shopDb ?? (g.shopDb = open());
