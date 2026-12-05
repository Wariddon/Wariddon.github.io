// Next.js App Router — "Route Handler"
// ไฟล์ app/api/todos/route.js  →  URL /api/todos
// export ฟังก์ชันชื่อตาม HTTP method: GET, POST, PUT, PATCH, DELETE, OPTIONS
import { json, preflight } from '@/lib/cors';
import { todoRepo } from '@/lib/db';

export const dynamic = 'force-dynamic'; // ไม่ cache response (ข้อมูลเปลี่ยนตลอด)

// GET /api/todos?q=node&done=false
export function GET(request) {
  const { searchParams } = new URL(request.url);
  const items = todoRepo.list({ q: searchParams.get('q'), done: searchParams.get('done') });
  return json(request, { data: items, total: items.length });
}

// POST /api/todos   body: { "title": "..." }
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json(request, { error: 'Invalid JSON body' }, 400);
  }
  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  if (title.length < 1 || title.length > 200) {
    return json(request, { error: 'title ต้องมี 1-200 ตัวอักษร' }, 400);
  }
  return json(request, todoRepo.create(title), 201);
}

export function OPTIONS(request) {
  return preflight(request);
}
