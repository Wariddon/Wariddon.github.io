// CORS helper — frontend (Nuxt :3000) กับ backend (Next :3001) คนละ origin
// browser จะยอมให้อ่าน response ก็ต่อเมื่อ server ตอบ header เหล่านี้กลับไป
const allowed = (process.env.CORS_ORIGIN ?? 'http://localhost:3000')
  .split(',')
  .map((s) => s.trim());

export function corsHeaders(request) {
  const origin = request.headers.get('origin');
  const headers = {
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '600', // cache ผล preflight 10 นาที
    Vary: 'Origin',
  };
  if (origin && allowed.includes(origin)) headers['Access-Control-Allow-Origin'] = origin;
  return headers;
}

// ตอบ JSON พร้อม CORS header
export function json(request, body, status = 200) {
  return Response.json(body, { status, headers: corsHeaders(request) });
}

// ตอบ preflight (OPTIONS)
export function preflight(request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}
