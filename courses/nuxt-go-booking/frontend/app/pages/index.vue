<script setup lang="ts">
useSeoMeta({ title: "จองห้องประชุม", description: "ดูห้องว่างและจองห้องประชุมได้ในไม่กี่คลิก" });
const { user } = useAuth();
</script>

<template>
  <section class="hero">
    <h1>จองห้องประชุมโดยไม่ชนกัน</h1>
    <p class="muted">ดูตารางทุกห้องในหน้าเดียว คลิกช่องว่างเพื่อจอง ระบบกันการจองซ้อนให้แม้กดพร้อมกัน</p>
    <NuxtLink v-if="user" to="/schedule" class="button">ไปที่ตารางห้อง</NuxtLink>
    <NuxtLink v-else to="/login" class="button">เข้าสู่ระบบเพื่อจอง</NuxtLink>
  </section>
</template>
