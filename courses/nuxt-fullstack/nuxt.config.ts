// https://nuxt.com/docs/api/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: "2026-12-01",
  devtools: { enabled: false },
  css: ["~/assets/main.css"],
  app: {
    head: {
      htmlAttrs: { lang: "th" },
      titleTemplate: "%s · FixIt",
      meta: [{ name: "description", content: "ระบบแจ้งซ่อมตัวอย่าง Nuxt full stack" }],
    },
  },
  // ค่าที่อ่านจาก env ได้ตอนรัน: NUXT_DB_PATH, NUXT_SEED_PASSWORD, NUXT_SESSION_DAYS
  // อยู่นอก public จึงไม่ถูกส่งไป browser
  runtimeConfig: {
    dbPath: "./data/fixit.db",
    seedPassword: "",
    sessionDays: 7,
    public: { appName: "FixIt" },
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
