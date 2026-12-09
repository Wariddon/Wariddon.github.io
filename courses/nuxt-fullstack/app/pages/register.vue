<script setup lang="ts">
definePageMeta({ middleware: "guest" });
useSeoMeta({ title: "สมัครสมาชิก", robots: "noindex" });

const { register } = useAuth();
const form = reactive({ email: "", name: "", password: "" });
const errors = ref<Record<string, string[]>>({});
const message = ref("");
const pending = ref(false);

async function submit() {
  message.value = "";
  errors.value = clientCheck(registerSchema, form) ?? {};
  if (Object.keys(errors.value).length) return;
  pending.value = true;
  try {
    await register(form);
    await navigateTo("/tickets");
  } catch (err) {
    ({ message: message.value, fields: errors.value } = formErrors(err));
  } finally {
    pending.value = false;
  }
}
</script>

<template>
  <form class="card narrow" novalidate @submit.prevent="submit">
    <h1>สมัครสมาชิก</h1>
    <p v-if="message" class="alert" role="alert">{{ message }}</p>
    <label>ชื่อ <input v-model="form.name" autocomplete="name" /></label>
    <small v-if="errors.name" class="error">{{ errors.name[0] }}</small>
    <label>อีเมล <input v-model="form.email" type="email" autocomplete="email" /></label>
    <small v-if="errors.email" class="error">{{ errors.email[0] }}</small>
    <label>รหัสผ่าน (อย่างน้อย 10 ตัว) <input v-model="form.password" type="password" autocomplete="new-password" /></label>
    <small v-if="errors.password" class="error">{{ errors.password[0] }}</small>
    <button :disabled="pending">สมัคร</button>
  </form>
</template>
