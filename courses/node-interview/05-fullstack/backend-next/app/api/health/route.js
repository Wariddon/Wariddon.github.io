import { json, preflight } from '@/lib/cors';

// GET /api/health
export function GET(request) {
  return json(request, { status: 'ok', service: 'backend-next', time: new Date().toISOString() });
}

export function OPTIONS(request) {
  return preflight(request);
}
