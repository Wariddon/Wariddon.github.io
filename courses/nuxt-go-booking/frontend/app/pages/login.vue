<script setup lang="ts">
definePageMeta({ middleware: "guest" });
useSeoMeta({ title: "เข้าสู่ระบบ", robots: "noindex" });

const { login } = useAuth();
const route = useRoute();
const form = reactive({ email: "", password: "" });
const message = ref("");
const pending = ref(false);

async function submit() {
  message.value = "";
  pending.value = true;
  try {
    await login(form);
    // รับเฉพาะ path ภายในเว็บ กัน open redirect เช่น ?next=https://evil.example
    const next = String(route.query.next ?? "");
    await navigateTo(next.startsWith("/") && !next.startsWith("//") ? next : "/schedule");
  } catch (err) {
    message.value = apiError(err).message;
  } finally {
    pending.value = false;
  }
}
</script>

<template>
  <form class="card narrow" @submit.prevent="submit">
    <h1>เข้าสู่ระบบ</h1>
    <p v-if="message" class="alert" role="alert">{{ message }}</p>
    <label>อีเมล <input v-model="form.email" type="email" autocomplete="email" required /></label>
    <label>รหัสผ่าน <input v-model="form.password" type="password" autocomplete="current-password" required /></label>
    <button :disabled="pending">{{ pending ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ" }}</button>
    <p class="muted">ยังไม่มีบัญชี? <NuxtLink to="/register">สมัคร</NuxtLink></p>
  </form>
</template>
