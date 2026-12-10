// หน้าของผู้ดูแลระบบ: ซ่อนจากผู้ใช้ทั่วไป (Go ตอบ 403 อยู่แล้วถ้ายิง API ตรง)
export default defineNuxtRouteMiddleware((to) => {
  const { user } = useAuth();
  if (!user.value) return navigateTo({ path: "/login", query: { next: to.fullPath } });
  if (user.value.role !== "admin") return abortNavigation(createError({ statusCode: 403, message: "เฉพาะผู้ดูแลระบบ" }));
});
