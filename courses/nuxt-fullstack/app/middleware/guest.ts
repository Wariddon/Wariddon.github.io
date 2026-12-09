// หน้า login/register: login อยู่แล้วไม่ต้องเห็นฟอร์ม
export default defineNuxtRouteMiddleware(() => {
  const { user } = useAuth();
  if (user.value) return navigateTo("/tickets");
});
