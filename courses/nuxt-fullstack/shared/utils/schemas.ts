import { z } from "zod";

// โฟลเดอร์ shared/ ใน Nuxt 4 ใช้ได้ทั้งฝั่ง app และ server (auto-import)
// กฎตรวจข้อมูลชุดเดียว ใช้ทั้งในฟอร์มและใน API: ฝั่ง browser ช่วยบอกผู้ใช้เร็ว ฝั่ง server คือด่านจริง

export const CATEGORIES = ["it", "building", "other"] as const;
export const PRIORITIES = ["low", "normal", "high"] as const;
export const STATUSES = ["open", "in_progress", "resolved", "closed"] as const;

export const STATUS_LABEL: Record<(typeof STATUSES)[number], string> = {
  open: "รอรับเรื่อง",
  in_progress: "กำลังดำเนินการ",
  resolved: "แก้แล้ว",
  closed: "ปิดงาน",
};
export const CATEGORY_LABEL: Record<(typeof CATEGORIES)[number], string> = {
  it: "ไอที",
  building: "อาคาร",
  other: "อื่น ๆ",
};

export const registerSchema = z.object({
  email: z.email("อีเมลไม่ถูกต้อง").trim().toLowerCase(),
  name: z.string().trim().min(2, "ชื่ออย่างน้อย 2 ตัวอักษร").max(60),
  password: z.string().min(10, "รหัสผ่านอย่างน้อย 10 ตัวอักษร").max(200),
});

export const loginSchema = z.object({
  email: z.email("อีเมลไม่ถูกต้อง").trim().toLowerCase(),
  password: z.string().min(1, "กรอกรหัสผ่าน").max(200),
});

export const ticketCreateSchema = z.object({
  title: z.string().trim().min(5, "หัวข้ออย่างน้อย 5 ตัวอักษร").max(120),
  body: z.string().trim().min(10, "รายละเอียดอย่างน้อย 10 ตัวอักษร").max(5000),
  category: z.enum(CATEGORIES, "เลือกหมวด"),
  priority: z.enum(PRIORITIES).default("normal"),
});

// เจ้าหน้าที่ (agent) เปลี่ยนสถานะ/ผู้รับผิดชอบ ส่วนเจ้าของแก้ได้แค่หัวข้อกับรายละเอียด
export const ticketUpdateSchema = z
  .object({
    title: ticketCreateSchema.shape.title.optional(),
    body: ticketCreateSchema.shape.body.optional(),
    status: z.enum(STATUSES).optional(),
    assigneeId: z.number().int().positive().nullable().optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), "ไม่มีอะไรให้แก้");

export const ticketListQuery = z.object({
  q: z.string().trim().max(100).optional().default(""),
  status: z.enum(STATUSES).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(1000).catch(1).default(1),
  mine: z.enum(["1"]).optional().catch(undefined),
});

export const commentSchema = z.object({
  body: z.string().trim().min(1, "พิมพ์ข้อความก่อนส่ง").max(2000),
});

export type AuthUser = { id: number; email: string; name: string; role: "user" | "agent" };

export type TicketComment = { id: number; body: string; createdAt: string; authorName: string; authorRole: string };

export type Ticket = {
  id: number;
  title: string;
  body: string;
  category: (typeof CATEGORIES)[number];
  priority: (typeof PRIORITIES)[number];
  status: (typeof STATUSES)[number];
  ownerId: number;
  ownerName: string;
  assigneeId: number | null;
  assigneeName: string | null;
  createdAt: string;
  updatedAt: string;
  commentCount?: number;
};
