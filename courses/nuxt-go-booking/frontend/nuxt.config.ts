// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: "2026-12-01",
  devtools: { enabled: false },
  css: ["~/assets/main.css"],
  app: {
    head: {
      htmlAttrs: { lang: "th" },
      titleTemplate: "%s · BookRoom",
      meta: [{ name: "viewport", content: "width=device-width, initial-scale=1" }],
    },
  },
  runtimeConfig: {
    // อยู่นอก public = ใช้ได้เฉพาะฝั่ง server ของ Nuxt, browser ไม่เห็นที่อยู่ของ Go API
    // ตั้งตอนรันด้วย NUXT_API_BASE=http://127.0.0.1:8088
    apiBase: "http://127.0.0.1:8088",
    public: { appName: "BookRoom" },
  },
  routeRules: {
    "/**": {
      headers: {
        "x-content-type-options": "nosniff",
        "x-frame-options": "DENY",
        "referrer-policy": "strict-origin-when-cross-origin",
      },
    },
  },
});
