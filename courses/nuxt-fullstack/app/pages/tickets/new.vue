<script setup lang="ts">
import type { Ticket } from "~~/shared/utils/schemas";

definePageMeta({ middleware: "auth" });
useSeoMeta({ title: "แจ้งซ่อม" });

const form = reactive({ title: "", body: "", category: "it", priority: "normal" });
const errors = ref<Record<string, string[]>>({});
const message = ref("");
const pending = ref(false);

async function submit() {
  message.value = "";
  errors.value = clientCheck(ticketCreateSchema, form) ?? {};
  if (Object.keys(errors.value).length) return;
  pending.value = true;
  try {
    const ticket = await $fetch<Ticket>("/api/tickets", { method: "POST", body: form });
    await navigateTo(`/tickets/${ticket.id}`);
  } catch (err) {
    ({ message: message.value, fields: errors.value } = formErrors(err));
  } finally {
    pending.value = false;
  }
}
</script>

<template>
  <form class="card" novalidate @submit.prevent="submit">
    <h1>แจ้งซ่อม</h1>
    <p v-if="message" class="alert" role="alert">{{ message }}</p>
    <label>หัวข้อ <input v-model="form.title" maxlength="120" /></label>
    <small v-if="errors.title" class="error">{{ errors.title[0] }}</small>
    <label>รายละเอียด <textarea v-model="form.body" rows="5" /></label>
    <small v-if="errors.body" class="error">{{ errors.body[0] }}</small>
    <div class="row">
      <label>หมวด
        <select v-model="form.category">
          <option v-for="c in CATEGORIES" :key="c" :value="c">{{ CATEGORY_LABEL[c] }}</option>
        </select>
      </label>
      <label>ความเร่งด่วน
        <select v-model="form.priority">
          <option value="low">ไม่รีบ</option>
          <option value="normal">ปกติ</option>
          <option value="high">ด่วน</option>
        </select>
      </label>
    </div>
    <button :disabled="pending">{{ pending ? "กำลังส่ง…" : "ส่งเรื่อง" }}</button>
  </form>
</template>
