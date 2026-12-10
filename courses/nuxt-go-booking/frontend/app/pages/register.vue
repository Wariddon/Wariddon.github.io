<script setup lang="ts">
definePageMeta({ middleware: "guest" });
useSeoMeta({ title: "สมัครสมาชิก", robots: "noindex" });

const { register } = useAuth();
const form = reactive({ email: "", name: "", password: "" });
const fields = ref<Record<string, string>>({});
const message = ref("");
const pending = ref(false);

async function submit() {
  message.value = "";
  fields.value = {};
  pending.value = true;
  try {
    await register(form);
    await navigateTo("/schedule");
  } catch (err) {
    // 422/409 จาก Go มีข้อความรายช่องมาด้วย แสดงใต้ช่องนั้นเลย
    ({ message: message.value, fields: fields.value } = apiError(err));
  } finally {
    pending.value = false;
  }
}
</script>

<template>
  <form class="card narrow" novalidate @submit.prevent="submit">
    <h1>สมัครสมาชิก</h1>
    <p v-if="message" class="alert" role="alert">{{ message }}</p>
    <label>อีเมล <input v-model="form.email" type="email" autocomplete="email" :aria-invalid="!!fields.email" /></label>
    <small v-if="fields.email" class="error">{{ fields.email }}</small>
    <label>ชื่อที่แสดง <input v-model="form.name" autocomplete="name" :aria-invalid="!!fields.name" /></label>
    <small v-if="fields.name" class="error">{{ fields.name }}</small>
    <label>รหัสผ่าน (10 ตัวอักษรขึ้นไป) <input v-model="form.password" type="password" autocomplete="new-password" :aria-invalid="!!fields.password" /></label>
    <small v-if="fields.password" class="error">{{ fields.password }}</small>
    <button :disabled="pending">{{ pending ? "กำลังสมัคร…" : "สมัคร" }}</button>
  </form>
</template>
