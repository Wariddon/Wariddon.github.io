<script setup lang="ts">
import type { NuxtError } from "#app";

// หน้านี้แทนทั้งแอปเมื่อเกิด error ร้ายแรง (เช่น throw createError({ fatal: true }) หรือ 404 ของ route)
const props = defineProps<{ error: NuxtError }>();
const text = computed(() => (props.error.statusCode === 404 ? "ไม่พบหน้าหรือข้อมูลที่ต้องการ" : "ระบบขัดข้องชั่วคราว"));
useSeoMeta({ title: () => String(props.error.statusCode) });
</script>

<template>
  <NuxtLayout>
    <section class="card narrow">
      <h1>{{ error.statusCode }}</h1>
      <p>{{ text }}</p>
      <button type="button" @click="clearError({ redirect: '/tickets' })">กลับหน้ารายการ</button>
    </section>
  </NuxtLayout>
</template>
