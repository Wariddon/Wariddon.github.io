// รันครั้งเดียวตอน server เริ่ม: เปิดฐานข้อมูล (migrate) แล้วใส่ข้อมูลตัวอย่างถ้ายังว่าง
// ตั้ง NUXT_SEED_PASSWORD เพื่อเปิดใช้ ไม่ตั้ง = ไม่สร้างบัญชีตัวอย่าง (เหมาะกับ production)
export default defineNitroPlugin(async () => {
  const db = useDb();
  const password = useRuntimeConfig().seedPassword;
  const { n } = db.prepare("SELECT COUNT(*) AS n FROM users").get() as { n: number };
  if (n > 0 || !password) return;

  const hash = await hashPassword(String(password));
  transaction(db, () => {
    const add = db.prepare("INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, ?)");
    const agent = Number(add.run("agent@fixit.local", "สมชาย (ไอที)", hash, "agent").lastInsertRowid);
    add.run("agent2@fixit.local", "สมหญิง (อาคาร)", hash, "agent");
    const user = Number(add.run("user@fixit.local", "วิภา", hash, "user").lastInsertRowid);
    const ticket = db.prepare("INSERT INTO tickets (title, body, category, priority, status, owner_id, assignee_id) VALUES (?, ?, ?, ?, ?, ?, ?)");
    ticket.run("เครื่องพิมพ์ชั้น 3 กระดาษติด", "พิมพ์งานแล้วกระดาษติดทุกแผ่น ไฟสีส้มกะพริบ", "it", "normal", "in_progress", user, agent);
    ticket.run("แอร์ห้องประชุม B ไม่เย็น", "เปิดแล้วมีแต่ลม ประชุมบ่ายนี้ 14:00", "building", "high", "open", user, null);
    ticket.run("ขอสิทธิ์เข้าโฟลเดอร์ฝ่ายบัญชี", "เริ่มงานวันจันทร์ ต้องใช้ไฟล์ในโฟลเดอร์ Finance", "it", "low", "resolved", user, agent);
    db.prepare("INSERT INTO comments (ticket_id, author_id, body) VALUES (1, ?, ?)").run(agent, "รับเรื่องแล้วครับ จะขึ้นไปดูภายใน 30 นาที");
  });
  console.log("[db] seeded demo users: agent@fixit.local, agent2@fixit.local, user@fixit.local");
});
