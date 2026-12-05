// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  // ค่า config ที่อ่านได้ทั้ง server และ browser (public)
  // override ด้วย env: NUXT_PUBLIC_API_BASE=http://api.example.com
  runtimeConfig: {
    public: {
      apiBase: 'http://localhost:3001',
    },
  },

  // วิธีที่ 2: proxy — browser เรียก /backend/** (origin เดียวกับ Nuxt) แล้ว Nuxt server ส่งต่อไป Next
  // → ไม่ติด CORS เลย และซ่อน URL จริงของ backend
  routeRules: {
    '/backend/**': { proxy: 'http://localhost:3001/**' },
  },

  app: {
    head: {
      title: 'Nuxt ⇄ Next Todo',
      htmlAttrs: { lang: 'th' },
    },
  },
});
