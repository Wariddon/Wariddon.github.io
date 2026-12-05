// "Database" แบบ in-memory (เก็บใน globalThis ให้รอด hot-reload ตอน dev)
// โปรเจคจริงเปลี่ยนเป็น PostgreSQL + Prisma/Drizzle, MongoDB, หรือ Redis ได้โดยไม่ต้องแก้ route
import { randomUUID } from 'node:crypto';

const store = (globalThis.__todoStore ??= new Map([
  ['1', { id: '1', title: 'อ่าน 01-basics ให้จบ', done: true, createdAt: new Date(0).toISOString() }],
  ['2', { id: '2', title: 'เขียน Linked List เองจาก 0', done: false, createdAt: new Date(1).toISOString() }],
  ['3', { id: '3', title: 'ต่อ Nuxt กับ Next ให้ได้', done: false, createdAt: new Date(2).toISOString() }],
]));

export const todoRepo = {
  list({ q, done } = {}) {
    let items = [...store.values()];
    if (q) items = items.filter((t) => t.title.toLowerCase().includes(q.toLowerCase()));
    if (done === 'true' || done === 'false') items = items.filter((t) => String(t.done) === done);
    return items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  },
  get: (id) => store.get(id) ?? null,
  create(title) {
    const todo = { id: randomUUID(), title, done: false, createdAt: new Date().toISOString() };
    store.set(todo.id, todo);
    return todo;
  },
  update(id, patch) {
    const todo = store.get(id);
    if (!todo) return null;
    if (typeof patch.title === 'string') todo.title = patch.title.trim();
    if (typeof patch.done === 'boolean') todo.done = patch.done;
    return todo;
  },
  remove: (id) => store.delete(id),
};
