// Composable = ฟังก์ชัน reuse logic ใน Vue/Nuxt (เหมือน custom hook ใน React)
// Nuxt auto-import ไฟล์ใน composables/ ให้ ไม่ต้อง import เอง

// สร้าง $fetch instance ที่ตั้ง baseURL ชี้ไป backend Next.js
// $fetch = ofetch: แปลง JSON ให้อัตโนมัติ, throw เมื่อ status 4xx/5xx (คล้าย axios)
export function useApi() {
  const config = useRuntimeConfig();
  return $fetch.create({
    baseURL: config.public.apiBase, // http://localhost:3001
    retry: 1,
    timeout: 5000,
    onRequest({ options }) {
      // แนบ token ทุก request ได้ที่นี่ (เหมือน axios interceptor)
      // options.headers.set('Authorization', `Bearer ${token}`);
    },
    onResponseError({ response }) {
      console.warn('[api error]', response.status, response._data);
    },
  });
}

// รวม API ของ todo ไว้ที่เดียว (pattern: API layer / service layer)
export function useTodoApi() {
  const api = useApi();
  return {
    list: (params) => api('/api/todos', { params }),
    create: (title) => api('/api/todos', { method: 'POST', body: { title } }),
    update: (id, patch) => api(`/api/todos/${id}`, { method: 'PATCH', body: patch }),
    remove: (id) => api(`/api/todos/${id}`, { method: 'DELETE' }),
  };
}
