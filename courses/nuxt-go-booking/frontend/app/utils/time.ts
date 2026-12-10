// เวลาในระบบนี้คิดเป็นเวลาไทยเสมอ (Go ใช้ Asia/Bangkok เหมือนกัน)
// ใช้ Intl ระบุ timeZone ตรง ๆ: ผลเหมือนกันทั้งบน server (SSR) และ browser ไม่ว่าเครื่องตั้งโซนอะไร
const TZ = "Asia/Bangkok";

export const OPEN_HOUR = 8;
export const CLOSE_HOUR = 20;

/** วันที่วันนี้ตามเวลาไทย "YYYY-MM-DD" */
export function todayBangkok(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(now); // en-CA ให้รูปแบบ 2026-12-12
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00+07:00`);
  d.setUTCDate(d.getUTCDate() + days);
  return todayBangkok(d);
}

/** "2026-12-12" + "09:30" → "2026-12-12T09:30:00+07:00" (RFC 3339 ที่ Go อ่านได้) */
export function toIso(date: string, hhmm: string): string {
  return `${date}T${hhmm}:00+07:00`;
}

/** "2026-12-12T02:30:00Z" → "09:30" */
export function hhmm(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));
}

/** นาทีนับจาก 08:00 ของวันนั้น ใช้วางกล่องการจองบนตาราง */
export function minutesFromOpen(iso: string): number {
  const [h, m] = hhmm(iso).split(":").map(Number);
  return (h! - OPEN_HOUR) * 60 + m!;
}

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat("th-TH", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(
    new Date(`${date}T12:00:00+07:00`),
  );
}

/** ตัวเลือกเวลาทุก 15 นาที 08:00–20:00 */
export const TIME_OPTIONS = Array.from({ length: (CLOSE_HOUR - OPEN_HOUR) * 4 + 1 }, (_, i) => {
  const mins = OPEN_HOUR * 60 + i * 15;
  return `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
});
