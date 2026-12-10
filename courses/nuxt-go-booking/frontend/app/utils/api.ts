import type { ApiErrorBody } from "~~/shared/types/api";

// แปลง error จาก $fetch (FetchError) เป็นข้อความรวม + ข้อความรายช่อง สำหรับแสดงในฟอร์ม
// ข้อความมาจาก Go โดยตรง: กฎตรวจข้อมูลมีที่เดียวคือ backend
export function apiError(err: unknown): { status: number; code: string; message: string; fields: Record<string, string> } {
  const e = err as { statusCode?: number; data?: ApiErrorBody };
  const body = e?.data?.error;
  if (body) return { status: e.statusCode ?? 0, code: body.code, message: body.message, fields: body.fields ?? {} };
  return { status: e?.statusCode ?? 0, code: "network", message: "เชื่อมต่อระบบไม่ได้ ลองใหม่อีกครั้ง", fields: {} };
}
