<script setup lang="ts">
useSeoMeta({ title: "แจ้งซ่อมออนไลน์", description: "แจ้งปัญหาไอทีและอาคาร ติดตามสถานะได้ทันที" });
const { user } = useAuth();
</script>

<template>
  <section class="hero">
    <h1>แจ้งซ่อมออนไลน์</h1>
    <p>แจ้งปัญหาไอทีหรืออาคาร ติดตามสถานะ และคุยกับเจ้าหน้าที่ได้ในที่เดียว</p>
    <NuxtLink v-if="user" to="/tickets/new" class="button">แจ้งเรื่องใหม่</NuxtLink>
    <NuxtLink v-else to="/login" class="button">เข้าสู่ระบบเพื่อแจ้งเรื่อง</NuxtLink>
  </section>
</template>
