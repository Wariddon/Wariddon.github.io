<script setup>
const config = useRuntimeConfig();

// 1) useFetch — SSR-friendly, reactive, auto key (ใช้บ่อยสุดสำหรับ "โหลดข้อมูลมาแสดง")
const { data: a } = await useFetch('/api/health', { baseURL: config.public.apiBase });

// 2) useAsyncData — เหมือน useFetch แต่ใส่ logic อะไรก็ได้ (เรียกหลาย API แล้วรวมกัน)
const { data: b } = await useAsyncData('summary', async () => {
  const api = useApi();
  const [health, todos] = await Promise.all([api('/api/health'), api('/api/todos')]);
  return { status: health.status, total: todos.total };
});

// 3) lazy: true — ไม่ block การ render หน้า (แสดง loading ก่อน)
const { data: c, status } = useLazyFetch('/api/todos', { baseURL: config.public.apiBase, server: false });

// 4) $fetch — เรียกตรง ๆ ใช้ใน event handler (กดปุ่ม/submit)
// 5) native fetch / axios ก็ใช้ได้ แต่จะไม่ได้ SSR dedupe/hydration ของ Nuxt
</script>

<template>
  <section>
    <div class="card">
      <h3>1) useFetch</h3>
      <pre>{{ a }}</pre>
      <h3>2) useAsyncData (รวมหลาย API)</h3>
      <pre>{{ b }}</pre>
      <h3>3) useLazyFetch + server:false (ยิงจาก browser เท่านั้น) — status: {{ status }}</h3>
      <pre>{{ c?.total }} todos</pre>
    </div>
    <div class="card">
      <h3>สรุป 🎯</h3>
      <table cellpadding="6">
        <tbody>
          <tr><th>ตัวไหน</th><th>ใช้เมื่อ</th></tr>
          <tr><td><code>useFetch</code></td><td>โหลดข้อมูลตอนเปิดหน้า (SSR + hydrate, ไม่ยิงซ้ำ)</td></tr>
          <tr><td><code>useAsyncData</code></td><td>โหลดข้อมูลแบบมี logic / หลาย source / ใช้ SDK อื่น</td></tr>
          <tr><td><code>useLazyFetch</code></td><td>ไม่อยากให้หน้ารอข้อมูล</td></tr>
          <tr><td><code>$fetch</code></td><td>action จากผู้ใช้ (POST/PATCH/DELETE), ใน server route</td></tr>
        </tbody>
      </table>
      <p class="muted">⚠️ อย่าใช้ $fetch ตรง ๆ ใน setup เพื่อโหลดข้อมูล — จะยิง 2 ครั้ง (server + browser)</p>
    </div>
  </section>
</template>
