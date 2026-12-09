// GET /api/agents — รายชื่อเจ้าหน้าที่ให้เลือกมอบหมายงาน (agent เท่านั้น)
export default defineEventHandler((event) => {
  requireUser(event, "agent");
  return useDb().prepare("SELECT id, name FROM users WHERE role = 'agent' ORDER BY name").all() as { id: number; name: string }[];
});
