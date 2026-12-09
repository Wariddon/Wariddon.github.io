import type { AuthUser } from "~~/shared/utils/schemas";

// .server.ts = รันเฉพาะบน server ตอน render หน้าแรก
// useRequestFetch ส่ง cookie ของ request ต่อให้ API (ส่วน $fetch เปล่า ๆ บน server ไม่ส่ง cookie ให้)
export default defineNuxtPlugin(async () => {
  const { user } = useAuth();
  user.value = await useRequestFetch()<AuthUser | null>("/api/auth/me");
});
