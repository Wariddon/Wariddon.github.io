<script setup lang="ts">
// เปลี่ยนหน้าด้วย query ?page= ใน URL: กด back ได้ แชร์ลิงก์ได้ และ useFetch ดึงใหม่เอง
const props = defineProps<{ page: number; pages: number }>();
const route = useRoute();
const to = (page: number) => ({ query: { ...route.query, page: page === 1 ? undefined : page } });
</script>

<template>
  <nav v-if="props.pages > 1" class="pager" aria-label="เปลี่ยนหน้า">
    <NuxtLink v-if="props.page > 1" :to="to(props.page - 1)">← ก่อนหน้า</NuxtLink>
    <span>หน้า {{ props.page }} / {{ props.pages }}</span>
    <NuxtLink v-if="props.page < props.pages" :to="to(props.page + 1)">ถัดไป →</NuxtLink>
  </nav>
</template>
