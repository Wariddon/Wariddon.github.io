<script setup>
// ไฟล์ pages/index.vue → route "/"  (file-based routing เหมือน Next)
const config = useRuntimeConfig();
const todoApi = useTodoApi();

const q = ref('');
const newTitle = ref('');
const errorMsg = ref('');

// useFetch 🎯 = fetch ตอน SSR (บน server ของ Nuxt) แล้วส่งข้อมูลมากับ HTML
// → หน้าเว็บแสดงข้อมูลทันที + browser ไม่ต้องยิงซ้ำ (hydration)
// watch: [q] → ยิงใหม่อัตโนมัติเมื่อ q เปลี่ยน
const { data, pending, error, refresh } = await useFetch('/api/todos', {
  baseURL: config.public.apiBase,
  query: { q },
  watch: [q],
});

const todos = computed(() => data.value?.data ?? []);
const doneCount = computed(() => todos.value.filter((t) => t.done).length);

// $fetch (ผ่าน useTodoApi) = ใช้กับ action ที่ผู้ใช้กด (POST/PATCH/DELETE) — ไม่ต้อง SSR
async function addTodo() {
  errorMsg.value = '';
  try {
    await todoApi.create(newTitle.value);
    newTitle.value = '';
    await refresh();
  } catch (e) {
    errorMsg.value = e.data?.error ?? e.message; // ofetch เก็บ body ของ error ไว้ใน e.data
  }
}

async function toggle(todo) {
  await todoApi.update(todo.id, { done: !todo.done });
  await refresh();
}

async function remove(todo) {
  await todoApi.remove(todo.id);
  await refresh();
}
</script>

<template>
  <section>
    <div class="card">
      <p class="muted">
        หน้านี้เรียก backend ตรง ๆ ที่ <code>{{ config.public.apiBase }}</code> (คนละ origin → ต้องเปิด CORS ฝั่ง Next)
      </p>
      <form class="row" @submit.prevent="addTodo">
        <input v-model="newTitle" type="text" placeholder="เพิ่ม todo ใหม่..." />
        <button class="primary" type="submit">เพิ่ม</button>
      </form>
      <p v-if="errorMsg" class="error">{{ errorMsg }}</p>
    </div>

    <div class="card">
      <div class="row">
        <input v-model="q" type="text" placeholder="ค้นหา..." />
        <span class="muted">{{ doneCount }}/{{ todos.length }} เสร็จ</span>
      </div>

      <p v-if="pending" class="muted">กำลังโหลด...</p>
      <p v-else-if="error" class="error">
        โหลดไม่ได้: {{ error.message }} — เปิด backend แล้วหรือยัง? (<code>cd backend-next && npm run dev</code>)
      </p>
      <ul v-else style="list-style: none; padding: 0">
        <li v-for="t in todos" :key="t.id" class="row" style="padding: 6px 0; border-bottom: 1px solid #eee">
          <input type="checkbox" :checked="t.done" @change="toggle(t)" />
          <span :style="{ flex: 1, textDecoration: t.done ? 'line-through' : 'none' }">{{ t.title }}</span>
          <button @click="remove(t)">ลบ</button>
        </li>
        <li v-if="!todos.length" class="muted">ไม่มีรายการ</li>
      </ul>
    </div>
  </section>
</template>
