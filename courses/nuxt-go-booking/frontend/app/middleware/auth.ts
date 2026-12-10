// หน้าที่ต้อง login: ไม่มีผู้ใช้ → ไปหน้า login แล้วกลับมาที่เดิม
// เป็นแค่ความสะดวก ความปลอดภัยจริงอยู่ที่ Go ตรวจ session ทุก request
export default defineNuxtRouteMiddleware((to) => {
  const { user } = useAuth();
  if (!user.value) return navigateTo({ path: "/login", query: { next: to.fullPath } });
});
