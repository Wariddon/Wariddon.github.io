<script setup lang="ts">
const { user, isAgent, logout } = useAuth();
const config = useRuntimeConfig();
</script>

<template>
  <div class="shell">
    <header class="top">
      <NuxtLink to="/" class="brand">🔧 {{ config.public.appName }}</NuxtLink>
      <nav v-if="user">
        <NuxtLink to="/tickets">{{ isAgent ? "งานทั้งหมด" : "เรื่องของฉัน" }}</NuxtLink>
        <NuxtLink to="/tickets/new">แจ้งซ่อม</NuxtLink>
      </nav>
      <div class="who">
        <template v-if="user">
          <span>{{ user.name }} <small>{{ isAgent ? "เจ้าหน้าที่" : "ผู้แจ้ง" }}</small></span>
          <button type="button" class="link" @click="logout">ออกจากระบบ</button>
        </template>
        <template v-else>
          <NuxtLink to="/login">เข้าสู่ระบบ</NuxtLink>
          <NuxtLink to="/register">สมัคร</NuxtLink>
        </template>
      </div>
    </header>
    <main>
      <slot />
    </main>
  </div>
</template>
