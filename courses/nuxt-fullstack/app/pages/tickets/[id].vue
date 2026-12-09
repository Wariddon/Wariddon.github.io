<script setup lang="ts">
import type { Ticket, TicketComment } from "~~/shared/utils/schemas";

definePageMeta({ middleware: "auth" });

const route = useRoute();
const { user, isAgent } = useAuth();
const id = route.params.id as string;

const { data: ticket, error, refresh } = await useFetch<Ticket & { comments: TicketComment[] }>(`/api/tickets/${id}`);
// 404/403 จาก API → แสดงหน้า error ของ Nuxt พร้อม status code ที่ถูกต้อง
// ข้อความภาษาไทยใส่ใน message (statusMessage ไปอยู่ในบรรทัดสถานะ HTTP ต้องเป็น ASCII)
if (error.value) {
  throw createError({ statusCode: error.value.statusCode ?? 500, message: "ไม่พบเรื่องนี้", fatal: true });
}
useSeoMeta({ title: () => `#${ticket.value?.id} ${ticket.value?.title ?? ""}` });

// รายชื่อเจ้าหน้าที่โหลดเฉพาะเมื่อเป็น agent (immediate: false = ยังไม่ยิง)
const { data: agents, execute: loadAgents } = useFetch("/api/agents", { immediate: false, server: false });
if (isAgent.value) loadAgents();

const comment = ref("");
const message = ref("");
const busy = ref(false);

async function send(path: string, method: "POST" | "PATCH", body: object) {
  message.value = "";
  busy.value = true;
  try {
    await $fetch(path, { method, body });
    await refresh();
    return true;
  } catch (err) {
    message.value = formErrors(err).message;
    return false;
  } finally {
    busy.value = false;
  }
}

async function addComment() {
  if (await send(`/api/tickets/${id}/comments`, "POST", { body: comment.value })) comment.value = "";
}
const update = (patch: object) => send(`/api/tickets/${id}`, "PATCH", patch);
</script>

<template>
  <article v-if="ticket" class="card">
    <NuxtLink to="/tickets" class="muted">← กลับรายการ</NuxtLink>
    <div class="row">
      <h1>#{{ ticket.id }} {{ ticket.title }}</h1>
      <StatusBadge :status="ticket.status" />
    </div>
    <p class="muted">
      {{ CATEGORY_LABEL[ticket.category] }} · แจ้งโดย {{ ticket.ownerName }} · {{ ticket.createdAt }} ·
      ผู้รับผิดชอบ: {{ ticket.assigneeName ?? "ยังไม่มี" }}
    </p>
    <p class="body">{{ ticket.body }}</p>

    <section v-if="isAgent" class="panel" aria-label="จัดการงาน">
      <label>สถานะ
        <select :value="ticket.status" :disabled="busy" @change="update({ status: ($event.target as HTMLSelectElement).value })">
          <option v-for="s in STATUSES" :key="s" :value="s">{{ STATUS_LABEL[s] }}</option>
        </select>
      </label>
      <label>ผู้รับผิดชอบ
        <select :value="ticket.assigneeId ?? ''" :disabled="busy" @change="update({ assigneeId: Number(($event.target as HTMLSelectElement).value) || null })">
          <option value="">— ยังไม่มอบหมาย —</option>
          <option v-for="a in agents ?? []" :key="a.id" :value="a.id">{{ a.name }}</option>
        </select>
      </label>
      <button v-if="ticket.assigneeId !== user?.id" type="button" :disabled="busy" @click="update({ assigneeId: user!.id, status: 'in_progress' })">
        รับงานนี้
      </button>
    </section>

    <p v-if="message" class="alert" role="alert">{{ message }}</p>

    <h2>ความคิดเห็น ({{ ticket.comments.length }})</h2>
    <ol class="comments">
      <li v-for="c in ticket.comments" :key="c.id" :class="{ staff: c.authorRole === 'agent' }">
        <b>{{ c.authorName }}</b> <small class="muted">{{ c.createdAt }}</small>
        <!-- ข้อความผู้ใช้แสดงด้วย {{ }} เสมอ (escape ให้อัตโนมัติ) ห้ามใช้ v-html -->
        <p>{{ c.body }}</p>
      </li>
    </ol>
    <form v-if="ticket.status !== 'closed'" @submit.prevent="addComment">
      <label>ตอบกลับ <textarea v-model="comment" rows="3" /></label>
      <button :disabled="busy || !comment.trim()">ส่ง</button>
    </form>
  </article>
</template>
