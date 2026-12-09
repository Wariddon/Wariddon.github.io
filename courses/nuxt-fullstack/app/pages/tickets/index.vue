<script setup lang="ts">
definePageMeta({ middleware: "auth" });
useSeoMeta({ title: "รายการแจ้งซ่อม" });

const route = useRoute();
const { isAgent } = useAuth();

// query ผูกกับ URL: เปลี่ยน ?q= ?status= ?page= แล้ว useFetch ดึงข้อมูลใหม่ให้เอง
const query = computed(() => ({
  q: route.query.q || undefined,
  status: route.query.status || undefined,
  page: route.query.page || undefined,
  mine: route.query.mine || undefined,
}));
const { data, status, error } = await useFetch("/api/tickets", { query });

const search = ref(String(route.query.q ?? ""));
function applySearch() {
  navigateTo({ query: { ...route.query, q: search.value || undefined, page: undefined } });
}
function setStatus(s: string) {
  navigateTo({ query: { ...route.query, status: s || undefined, page: undefined } });
}
</script>

<template>
  <section>
    <div class="row">
      <h1>{{ isAgent ? "งานแจ้งซ่อมทั้งหมด" : "เรื่องที่ฉันแจ้ง" }}</h1>
      <NuxtLink to="/tickets/new" class="button">+ แจ้งเรื่องใหม่</NuxtLink>
    </div>

    <form class="filters" role="search" @submit.prevent="applySearch">
      <input v-model="search" type="search" placeholder="ค้นหาหัวข้อหรือรายละเอียด" aria-label="ค้นหา" />
      <select :value="route.query.status ?? ''" aria-label="สถานะ" @change="setStatus(($event.target as HTMLSelectElement).value)">
        <option value="">ทุกสถานะ</option>
        <option v-for="s in STATUSES" :key="s" :value="s">{{ STATUS_LABEL[s] }}</option>
      </select>
      <button>ค้นหา</button>
    </form>

    <p v-if="error" class="alert">โหลดรายการไม่สำเร็จ</p>
    <p v-else-if="status === 'pending'" class="muted">กำลังโหลด…</p>
    <p v-else-if="!data?.items.length" class="muted">ยังไม่มีรายการ</p>
    <ul v-else class="tickets">
      <li v-for="t in data.items" :key="t.id">
        <NuxtLink :to="`/tickets/${t.id}`">
          <strong>#{{ t.id }} {{ t.title }}</strong>
          <StatusBadge :status="t.status" />
        </NuxtLink>
        <small class="muted">
          {{ CATEGORY_LABEL[t.category] }} · {{ t.ownerName }} · {{ t.commentCount }} ความคิดเห็น
          <template v-if="t.priority === 'high'"> · <b class="urgent">ด่วน</b></template>
        </small>
      </li>
    </ul>
    <p v-if="data" class="muted">ทั้งหมด {{ data.total }} เรื่อง</p>
    <AppPager v-if="data" :page="data.page" :pages="data.pages" />
  </section>
</template>
