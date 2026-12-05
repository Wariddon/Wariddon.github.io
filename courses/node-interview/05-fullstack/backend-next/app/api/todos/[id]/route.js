// Dynamic route: app/api/todos/[id]/route.js  →  /api/todos/:id
import { corsHeaders, json, preflight } from '@/lib/cors';
import { todoRepo } from '@/lib/db';

export const dynamic = 'force-dynamic';

// 🎯 Next.js 15+: params เป็น Promise ต้อง await
export async function GET(request, { params }) {
  const { id } = await params;
  const todo = todoRepo.get(id);
  return todo ? json(request, todo) : json(request, { error: 'Todo not found' }, 404);
}

// PATCH /api/todos/:id   body: { "title"?: string, "done"?: boolean }
export async function PATCH(request, { params }) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return json(request, { error: 'Invalid JSON body' }, 400);
  const todo = todoRepo.update(id, body);
  return todo ? json(request, todo) : json(request, { error: 'Todo not found' }, 404);
}

export async function DELETE(request, { params }) {
  const { id } = await params;
  return todoRepo.remove(id)
    ? new Response(null, { status: 204, headers: corsHeaders(request) })
    : json(request, { error: 'Todo not found' }, 404);
}

export function OPTIONS(request) {
  return preflight(request);
}
