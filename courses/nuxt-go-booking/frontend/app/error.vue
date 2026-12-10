<script setup lang="ts">
import type { NuxtError } from "#app";

const props = defineProps<{ error: NuxtError }>();
const text = computed(() =>
  props.error.statusCode === 404 ? "ไม่พบหน้าที่ต้องการ" : props.error.statusCode === 403 ? "หน้านี้สำหรับผู้ดูแลระบบ" : "ระบบขัดข้องชั่วคราว",
);
useSeoMeta({ title: () => String(props.error.statusCode) });
</script>

<template>
  <NuxtLayout>
    <section class="card narrow">
      <h1>{{ error.statusCode }}</h1>
      <p>{{ text }}</p>
      <button type="button" @click="clearError({ redirect: '/schedule' })">กลับตารางห้อง</button>
    </section>
  </NuxtLayout>
</template>
