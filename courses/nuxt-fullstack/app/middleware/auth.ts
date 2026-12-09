// route middleware: หน้าไหนใส่ definePageMeta({ middleware: "auth" }) ต้อง login ก่อน
// นี่คือความสะดวกของผู้ใช้ ไม่ใช่ความปลอดภัย: API ทุกตัวตรวจ session เองอีกชั้น
export default defineNuxtRouteMiddleware((to) => {
  const { user } = useAuth();
  if (!user.value) return navigateTo({ path: "/login", query: { next: to.fullPath } });
});
