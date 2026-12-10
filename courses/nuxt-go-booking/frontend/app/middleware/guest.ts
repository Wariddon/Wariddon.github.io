// login แล้วไม่ต้องเห็นหน้า login/register
export default defineNuxtRouteMiddleware(() => {
  const { user } = useAuth();
  if (user.value) return navigateTo("/schedule");
});
