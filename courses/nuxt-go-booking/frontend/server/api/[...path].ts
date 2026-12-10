// BFF (Backend for Frontend): ทุก request ที่ขึ้นต้นด้วย /api ส่งต่อไปให้ Go API
//
//   browser ──/api/bookings──▶ Nuxt (ไฟล์นี้) ──▶ http://127.0.0.1:8088/api/bookings (Go)
//
// ผลดี: browser เห็นแค่โดเมนเดียว → cookie ใช้ได้ตรง ๆ ไม่ต้องตั้ง CORS และ Go ไม่ต้องเปิดออกอินเทอร์เน็ต
export default defineEventHandler((event) => {
  const { apiBase } = useRuntimeConfig(event);
  // event.path คือ path + query เช่น "/api/schedule?date=2026-12-12" ต่อท้าย apiBase ได้เลย
  // proxyRequest ส่ง method, header (รวม cookie), body ต่อไป และส่ง status + header (รวม set-cookie) กลับมาให้
  return proxyRequest(event, apiBase + event.path, {
    headers: { "x-forwarded-for": getRequestIP(event, { xForwardedFor: true }) ?? "" },
  });
});
