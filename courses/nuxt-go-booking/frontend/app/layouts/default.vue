<script setup lang="ts">
const { user, isAdmin, logout } = useAuth();
const config = useRuntimeConfig();
</script>

<template>
  <div class="shell">
    <header class="top">
      <NuxtLink to="/" class="brand">📅 {{ config.public.appName }}</NuxtLink>
      <nav v-if="user">
        <NuxtLink to="/schedule">ตารางห้อง</NuxtLink>
        <NuxtLink to="/bookings">การจองของฉัน</NuxtLink>
        <NuxtLink v-if="isAdmin" to="/admin/rooms">จัดการห้อง</NuxtLink>
      </nav>
      <div class="who">
        <template v-if="user">
          <span>{{ user.name }} <small v-if="isAdmin">(ผู้ดูแล)</small></span>
          <button type="button" class="link" @click="logout">ออกจากระบบ</button>
        </template>
        <NuxtLink v-else to="/login">เข้าสู่ระบบ</NuxtLink>
      </div>
    </header>
    <main><slot /></main>
  </div>
</template>
