import type { AuthUser } from "~~/shared/utils/schemas";

// สถานะผู้ใช้ที่ login อยู่ แชร์ทั้งแอปด้วย useState (SSR-safe: ค่าจาก server ส่งต่อมา browser ได้)
// อย่าใช้ ref() ระดับ module เก็บ user: บน server ตัวแปรนั้นถูกแชร์ข้ามผู้ใช้ทุกคน
export function useAuth() {
  const user = useState<AuthUser | null>("user", () => null);

  async function login(body: { email: string; password: string }) {
    user.value = await $fetch<AuthUser>("/api/auth/login", { method: "POST", body });
  }

  async function register(body: { email: string; name: string; password: string }) {
    user.value = await $fetch<AuthUser>("/api/auth/register", { method: "POST", body });
  }

  async function logout() {
    await $fetch("/api/auth/logout", { method: "POST" });
    user.value = null;
    await navigateTo("/login");
  }

  return { user, login, register, logout, isAgent: computed(() => user.value?.role === "agent") };
}
