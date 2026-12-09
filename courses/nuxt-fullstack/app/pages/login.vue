<script setup lang="ts">
definePageMeta({ middleware: "guest" });
useSeoMeta({ title: "เข้าสู่ระบบ", robots: "noindex" });

const { login } = useAuth();
const route = useRoute();
const form = reactive({ email: "", password: "" });
const errors = ref<Record<string, string[]>>({});
const message = ref("");
const pending = ref(false);

async function submit() {
  message.value = "";
  errors.value = clientCheck(loginSchema, form) ?? {};
  if (Object.keys(errors.value).length) return;
  pending.value = true;
  try {
    await login(form);
    // รับเฉพาะ path ภายในเว็บ กัน open redirect เช่น ?next=https://evil.example
    const next = String(route.query.next ?? "");
    await navigateTo(next.startsWith("/") && !next.startsWith("//") ? next : "/tickets");
  } catch (err) {
    ({ message: message.value, fields: errors.value } = formErrors(err));
  } finally {
    pending.value = false;
  }
}
</script>

<template>
  <form class="card narrow" novalidate @submit.prevent="submit">
    <h1>เข้าสู่ระบบ</h1>
    <p v-if="message" class="alert" role="alert">{{ message }}</p>
    <label>อีเมล <input v-model="form.email" type="email" autocomplete="email" :aria-invalid="!!errors.email" /></label>
    <small v-if="errors.email" class="error">{{ errors.email[0] }}</small>
    <label>รหัสผ่าน <input v-model="form.password" type="password" autocomplete="current-password" /></label>
    <small v-if="errors.password" class="error">{{ errors.password[0] }}</small>
    <button :disabled="pending">{{ pending ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ" }}</button>
    <p class="muted">ยังไม่มีบัญชี? <NuxtLink to="/register">สมัคร</NuxtLink></p>
  </form>
</template>
