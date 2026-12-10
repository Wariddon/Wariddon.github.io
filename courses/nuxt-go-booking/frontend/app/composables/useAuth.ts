import type { User } from "~~/shared/types/api";

// ผู้ใช้ที่ login อยู่ เก็บด้วย useState: แยกต่อ request บน server และส่งต่อไป browser ใน payload
export function useAuth() {
  const user = useState<User | null>("user", () => null);

  async function login(body: { email: string; password: string }) {
    // Go ตอบ Set-Cookie: br_session=... (httpOnly) ผ่าน proxy ของ Nuxt browser เก็บเอง
    user.value = await $fetch<User>("/api/auth/login", { method: "POST", body });
  }

  async function register(body: { email: string; name: string; password: string }) {
    await $fetch<User>("/api/auth/register", { method: "POST", body });
    await login({ email: body.email, password: body.password });
  }

  async function logout() {
    await $fetch("/api/auth/logout", { method: "POST" });
    user.value = null;
    await navigateTo("/login");
  }

  return { user, login, register, logout, isAdmin: computed(() => user.value?.role === "admin") };
}
