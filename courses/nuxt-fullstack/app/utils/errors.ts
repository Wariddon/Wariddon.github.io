// แปลง error จาก $fetch เป็น { ข้อความรวม, error รายช่อง } ไว้แสดงในฟอร์ม
// รูปแบบ body จาก createError: { statusCode, statusMessage, data: { fields: { email: ["..."] } } }
export function formErrors(err: unknown): { message: string; fields: Record<string, string[]> } {
  const e = err as { statusCode?: number; data?: { statusMessage?: string; data?: { fields?: Record<string, string[]> } } };
  const fields = e.data?.data?.fields ?? {};
  const known: Record<number, string> = {
    401: "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
    403: "ไม่มีสิทธิ์ทำรายการนี้",
    409: "ทำรายการนี้ไม่ได้ในสถานะปัจจุบัน",
    422: "กรุณาตรวจข้อมูลที่ไฮไลต์",
  };
  const message = Object.keys(fields).length ? known[422]! : (known[e.statusCode ?? 0] ?? "ระบบขัดข้อง ลองใหม่อีกครั้ง");
  return { message, fields };
}

/** ตรวจด้วย zod schema เดียวกับ server ก่อนส่ง: ผิดตั้งแต่ใน browser ไม่ต้องรอ server */
export function clientCheck(schema: { safeParse: (v: unknown) => { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } } }, value: unknown) {
  const r = schema.safeParse(value);
  if (r.success) return null;
  const fields: Record<string, string[]> = {};
  for (const issue of r.error!.issues) (fields[String(issue.path[0])] ??= []).push(issue.message);
  return fields;
}
