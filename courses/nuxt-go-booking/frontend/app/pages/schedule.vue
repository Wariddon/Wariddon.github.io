<script setup lang="ts">
import type { Booking, Schedule } from "~~/shared/types/api";

definePageMeta({ middleware: "auth" });
useSeoMeta({ title: "ตารางห้อง", robots: "noindex" });

const route = useRoute();
const today = todayBangkok();
// วันที่อยู่ใน URL (?date=) กด back/แชร์ลิงก์ได้ ค่าผิดรูปแบบกลับไปเป็นวันนี้
const date = computed(() => {
  const d = String(route.query.date ?? "");
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : today;
});
const past = computed(() => date.value < today);

// useFetch: ตอน SSR ยิงผ่าน proxy ไป Go พร้อม cookie แล้วส่งผลมากับ HTML
// query เป็น computed → เปลี่ยนวันแล้วดึงใหม่เอง
const { data, error, refresh, status } = await useFetch<Schedule>("/api/schedule", { query: { date } });

const form = reactive({ roomId: 0, title: "", start: "09:00", end: "10:00" });
const fields = ref<Record<string, string>>({});
const message = ref("");
const notice = ref("");
const pending = ref(false);

function pick(roomId: number, start: string) {
  const i = TIME_OPTIONS.indexOf(start);
  Object.assign(form, { roomId, start, end: TIME_OPTIONS[Math.min(i + 4, TIME_OPTIONS.length - 1)] });
  fields.value = {};
  message.value = "";
  nextTick(() => document.getElementById("title")?.focus());
}

async function submit() {
  message.value = "";
  notice.value = "";
  fields.value = {};
  pending.value = true;
  try {
    const b = await $fetch<Booking>("/api/bookings", {
      method: "POST",
      body: { roomId: form.roomId, title: form.title, start: toIso(date.value, form.start), end: toIso(date.value, form.end) },
    });
    notice.value = `จอง ${b.roomName} ${hhmm(b.start)}–${hhmm(b.end)} แล้ว`;
    form.title = "";
    form.roomId = 0;
    await refresh();
  } catch (err) {
    const e = apiError(err);
    message.value = e.message; // 409 = มีคนจองช่วงนี้ไปแล้ว (อาจเพิ่งจองก่อนเราไม่กี่วินาที)
    fields.value = e.fields;
    if (e.status === 409) await refresh(); // ดึงตารางใหม่ให้เห็นว่าใครจองไป
  } finally {
    pending.value = false;
  }
}
</script>

<template>
  <section class="stack">
    <div class="row">
      <h1>ตารางห้อง</h1>
      <nav class="day-nav" aria-label="เลือกวัน">
        <NuxtLink :to="{ query: { date: addDays(date, -1) } }">← วันก่อน</NuxtLink>
        <strong>{{ formatDate(date) }}</strong>
        <NuxtLink :to="{ query: { date: addDays(date, 1) } }">วันถัดไป →</NuxtLink>
        <NuxtLink v-if="date !== today" :to="{ query: {} }">วันนี้</NuxtLink>
      </nav>
    </div>

    <p v-if="error" class="alert">{{ apiError(error).message }}</p>
    <p v-if="notice" class="notice" role="status">{{ notice }}</p>
    <p v-if="past" class="muted">วันที่ผ่านมาแล้ว ดูได้อย่างเดียว</p>
    <ScheduleGrid v-if="data" :rooms="data.rooms" :date="date" :past="past" :class="{ loading: status === 'pending' }" @pick="pick" />

    <form v-if="form.roomId && data" class="card" novalidate @submit.prevent="submit">
      <h2>จอง {{ data.rooms.find((r) => r.id === form.roomId)?.name }} · {{ formatDate(date) }}</h2>
      <p v-if="message" class="alert" role="alert">{{ message }}</p>
      <label>หัวข้อการประชุม <input id="title" v-model="form.title" :aria-invalid="!!fields.title" maxlength="100" /></label>
      <small v-if="fields.title" class="error">{{ fields.title }}</small>
      <div class="times">
        <label>เริ่ม <select v-model="form.start">
          <option v-for="t in TIME_OPTIONS.slice(0, -1)" :key="t">{{ t }}</option>
        </select></label>
        <label>จบ <select v-model="form.end">
          <option v-for="t in TIME_OPTIONS.slice(1)" :key="t">{{ t }}</option>
        </select></label>
      </div>
      <small v-if="fields.start || fields.end" class="error">{{ fields.start || fields.end }}</small>
      <div class="row">
        <button :disabled="pending">{{ pending ? "กำลังจอง…" : "ยืนยันการจอง" }}</button>
        <button type="button" class="link" @click="form.roomId = 0">ยกเลิก</button>
      </div>
    </form>
    <p v-else-if="!past" class="muted">คลิกช่องว่างในตารางเพื่อเริ่มจอง</p>
  </section>
</template>

<style scoped>
.day-nav { display: flex; gap: 14px; align-items: center; flex-wrap: wrap; }
.times { display: flex; gap: 12px; }
.loading { opacity: .6; }
</style>
