import type { User } from "~~/shared/types/api";

// รันบน server ตอน render หน้าแรกเท่านั้น: ถามว่า cookie นี้เป็นใคร
// useRequestFetch ส่ง cookie ของ browser ต่อไปด้วย → proxy → Go (ส่วน $fetch เปล่า ๆ ตอน SSR ไม่ส่ง)
export default defineNuxtPlugin(async () => {
  const { user } = useAuth();
  user.value = await useRequestFetch()<User | null>("/api/auth/me");
});
