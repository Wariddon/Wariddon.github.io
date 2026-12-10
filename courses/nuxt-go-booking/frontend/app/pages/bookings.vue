<script setup lang="ts">
import type { Booking } from "~~/shared/types/api";

definePageMeta({ middleware: "auth" });
useSeoMeta({ title: "การจองของฉัน", robots: "noindex" });

const { data, refresh } = await useFetch<Booking[]>("/api/bookings/mine");
const message = ref("");
const busy = ref<number | null>(null);

async function cancel(b: Booking) {
  if (!window.confirm(`ยกเลิก "${b.title}" ?`)) return;
  busy.value = b.id;
  message.value = "";
  try {
    await $fetch(`/api/bookings/${b.id}`, { method: "DELETE" });
    await refresh();
  } catch (err) {
    message.value = apiError(err).message;
  } finally {
    busy.value = null;
  }
}

function day(iso: string) {
  return formatDate(todayBangkok(new Date(iso)));
}
</script>

<template>
  <section class="stack">
    <h1>การจองของฉัน</h1>
    <p v-if="message" class="alert" role="alert">{{ message }}</p>
    <p v-if="!data?.length" class="muted">ยังไม่มีการจองที่กำลังจะถึง <NuxtLink to="/schedule">ไปจองห้อง</NuxtLink></p>
    <ul v-else class="list">
      <li v-for="b in data" :key="b.id">
        <div>
          <strong>{{ b.title }}</strong>
          <small class="muted">{{ b.roomName }} · {{ day(b.start) }} · {{ hhmm(b.start) }}–{{ hhmm(b.end) }}</small>
        </div>
        <button type="button" class="link" :disabled="busy === b.id" @click="cancel(b)">ยกเลิก</button>
      </li>
    </ul>
  </section>
</template>
