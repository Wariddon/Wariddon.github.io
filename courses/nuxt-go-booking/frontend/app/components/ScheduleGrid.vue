<script setup lang="ts">
import type { RoomSchedule } from "~~/shared/types/api";

// ตารางรายวัน: แถว = ห้อง, คอลัมน์ = ช่องละ 15 นาที ตั้งแต่ 08:00 ถึง 20:00 (48 ช่อง)
// ใช้ CSS grid วางกล่องการจองด้วย grid-column ตามเวลาเริ่ม/จบ
const props = defineProps<{ rooms: RoomSchedule[]; date: string; past: boolean }>();
const emit = defineEmits<{ pick: [roomId: number, start: string] }>();

const SLOT = 15;
const hours = Array.from({ length: CLOSE_HOUR - OPEN_HOUR }, (_, i) => OPEN_HOUR + i);
// ปุ่มช่องว่างทุก 30 นาที (ช่องละ 2 คอลัมน์) ให้คลิกง่ายพอบนมือถือ
const halfHours = Array.from({ length: (CLOSE_HOUR - OPEN_HOUR) * 2 }, (_, i) => i);

function col(iso: string) {
  // +2: คอลัมน์ที่ 1 คือชื่อห้อง และ grid นับจาก 1
  return Math.round(minutesFromOpen(iso) / SLOT) + 2;
}
function slotLabel(i: number) {
  const mins = OPEN_HOUR * 60 + i * 30;
  return `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
}
</script>

<template>
  <div class="grid-scroll">
    <div class="grid" role="table" :aria-label="`ตารางห้องวันที่ ${props.date}`">
      <div class="corner" />
      <div v-for="h in hours" :key="h" class="hour" :style="{ gridColumn: `${(h - OPEN_HOUR) * 4 + 2} / span 4` }">
        {{ String(h).padStart(2, "0") }}:00
      </div>

      <template v-for="(room, r) in rooms" :key="room.id">
        <div class="room" :style="{ gridRow: r + 2 }">
          <strong>{{ room.name }}</strong>
          <small>{{ room.floor }} · {{ room.capacity }} ที่นั่ง</small>
        </div>
        <button
          v-for="i in halfHours"
          :key="i"
          type="button"
          class="free"
          :disabled="past"
          :style="{ gridRow: r + 2, gridColumn: `${i * 2 + 2} / span 2` }"
          :aria-label="`จอง ${room.name} เวลา ${slotLabel(i)}`"
          @click="emit('pick', room.id, slotLabel(i))"
        />
        <div
          v-for="b in room.bookings"
          :key="b.id"
          class="booking"
          :class="{ mine: b.mine }"
          :style="{ gridRow: r + 2, gridColumn: `${col(b.start)} / ${col(b.end)}` }"
          :title="`${b.title} · ${hhmm(b.start)}–${hhmm(b.end)} · ${b.ownerName}`"
        >
          <strong>{{ b.title }}</strong>
          <small>{{ hhmm(b.start) }}–{{ hhmm(b.end) }} · {{ b.ownerName }}</small>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.grid-scroll { overflow-x: auto; border: 1px solid var(--line); border-radius: 10px; background: #fff; }
.grid { display: grid; grid-template-columns: 150px repeat(48, minmax(14px, 1fr)); grid-template-rows: 32px; grid-auto-rows: 64px; min-width: 860px; }
.grid > * { border-bottom: 1px solid var(--line); }
.corner { grid-row: 1; grid-column: 1; height: 32px; }
.hour { grid-row: 1; height: 32px; font-size: .75rem; color: var(--muted); border-left: 1px solid var(--line); padding: 8px 4px; }
.room { grid-column: 1; display: grid; align-content: center; padding: 0 10px; border-right: 1px solid var(--line); }
.room small { color: var(--muted); }
.free { background: none; border: 0; border-left: 1px dashed #edf1f3; border-radius: 0; padding: 0; border-bottom: 1px solid var(--line); }
.free:hover:not(:disabled) { background: #e8f4f0; }
.free:disabled { background: #f6f7f8; cursor: not-allowed; opacity: 1; }
.booking { z-index: 1; margin: 6px 2px; border-radius: 6px; background: #e3e8ec; border: 1px solid #c9d2d8; padding: 4px 8px; overflow: hidden; display: grid; align-content: center; font-size: .8rem; }
.booking small { color: var(--muted); white-space: nowrap; }
.booking strong { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.booking.mine { background: #d6efe7; border-color: var(--accent); }
</style>
