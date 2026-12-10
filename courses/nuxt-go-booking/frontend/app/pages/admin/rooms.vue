<script setup lang="ts">
import type { Room } from "~~/shared/types/api";

definePageMeta({ middleware: "admin" });
useSeoMeta({ title: "จัดการห้อง", robots: "noindex" });

const { data: rooms, refresh } = await useFetch<Room[]>("/api/rooms");
const form = reactive({ name: "", floor: "", capacity: 6 });
const fields = ref<Record<string, string>>({});
const message = ref("");
const pending = ref(false);

async function submit() {
  fields.value = {};
  message.value = "";
  pending.value = true;
  try {
    await $fetch<Room>("/api/rooms", { method: "POST", body: form });
    Object.assign(form, { name: "", floor: "", capacity: 6 });
    await refresh();
  } catch (err) {
    ({ message: message.value, fields: fields.value } = apiError(err));
  } finally {
    pending.value = false;
  }
}
</script>

<template>
  <section class="stack">
    <h1>จัดการห้อง</h1>
    <ul class="list">
      <li v-for="r in rooms" :key="r.id">
        <strong>{{ r.name }}</strong><small class="muted">{{ r.floor }} · {{ r.capacity }} ที่นั่ง</small>
      </li>
    </ul>
    <form class="card" novalidate @submit.prevent="submit">
      <h2>เพิ่มห้อง</h2>
      <p v-if="message" class="alert" role="alert">{{ message }}</p>
      <label>ชื่อห้อง <input v-model="form.name" :aria-invalid="!!fields.name" /></label>
      <small v-if="fields.name" class="error">{{ fields.name }}</small>
      <label>ชั้น <input v-model="form.floor" :aria-invalid="!!fields.floor" /></label>
      <small v-if="fields.floor" class="error">{{ fields.floor }}</small>
      <label>จำนวนที่นั่ง <input v-model.number="form.capacity" type="number" min="1" :aria-invalid="!!fields.capacity" /></label>
      <small v-if="fields.capacity" class="error">{{ fields.capacity }}</small>
      <button :disabled="pending">เพิ่มห้อง</button>
    </form>
  </section>
</template>
