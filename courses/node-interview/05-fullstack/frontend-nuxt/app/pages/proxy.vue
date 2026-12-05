<script setup>
// วิธีที่ 2: เรียกผ่าน proxy ของ Nuxt (ตั้งใน nuxt.config.ts → routeRules '/backend/**')
// browser → http://localhost:3000/backend/api/todos (origin เดียวกัน ไม่ติด CORS)
//        → Nuxt server ส่งต่อไป http://localhost:3001/api/todos
const { data: health } = await useFetch('/backend/api/health');
const { data: todos, error } = await useFetch('/backend/api/todos', { query: { done: 'false' } });

// เรียกฝั่ง browser ล้วน ๆ (ไม่ SSR) เพื่อดูใน DevTools > Network
const clientResult = ref(null);
async function callFromBrowser() {
  clientResult.value = await $fetch('/backend/api/todos');
}
</script>

<template>
  <section>
    <div class="card">
      <h3>Proxy: /backend/** → Next :3001</h3>
      <p class="muted">เปิด DevTools → Network แล้วกดปุ่ม จะเห็น request ไปที่ <code>localhost:3000/backend/...</code> ไม่ใช่ :3001</p>
      <p>health: <code>{{ health?.status ?? '-' }}</code> ({{ health?.service }})</p>
      <p v-if="error" class="error">{{ error.message }}</p>
      <p>งานที่ยังไม่เสร็จ (SSR):</p>
      <ul>
        <li v-for="t in todos?.data ?? []" :key="t.id">{{ t.title }}</li>
      </ul>
      <button class="primary" @click="callFromBrowser">เรียกจาก browser</button>
      <pre v-if="clientResult">{{ clientResult }}</pre>
    </div>

    <div class="card">
      <h3>เทียบ 2 วิธี 🎯</h3>
      <table cellpadding="6">
        <tbody>
          <tr><th></th><th>เรียกตรง + CORS</th><th>Proxy ผ่าน Nuxt</th></tr>
          <tr><td>browser เห็น URL backend</td><td>เห็น</td><td>ไม่เห็น</td></tr>
          <tr><td>ต้องตั้ง CORS</td><td>ต้อง</td><td>ไม่ต้อง</td></tr>
          <tr><td>cookie / auth</td><td>ยุ่งกว่า (credentials)</td><td>ง่าย (same-origin)</td></tr>
          <tr><td>latency</td><td>ตรง</td><td>+1 hop</td></tr>
        </tbody>
      </table>
      <p class="muted">Pattern นี้เรียกว่า BFF (Backend For Frontend)</p>
    </div>
  </section>
</template>
