// หน้าแรกของ backend — แค่บอกว่ามี endpoint อะไรบ้าง (เป็น React Server Component)
const endpoints = [
  ['GET', '/api/health', 'health check'],
  ['GET', '/api/todos?q=&done=', 'list todos'],
  ['POST', '/api/todos', 'create { title }'],
  ['GET', '/api/todos/:id', 'get one'],
  ['PATCH', '/api/todos/:id', 'update { title?, done? }'],
  ['DELETE', '/api/todos/:id', 'delete'],
];

export default function Home() {
  return (
    <main>
      <h1>Backend — Next.js Route Handlers</h1>
      <p>Frontend (Nuxt) อยู่ที่ <a href="http://localhost:3000">http://localhost:3000</a></p>
      <table cellPadding={6} style={{ borderCollapse: 'collapse' }}>
        <tbody>
          {endpoints.map(([m, path, desc]) => (
            <tr key={m + path} style={{ borderBottom: '1px solid #ddd' }}>
              <td><code>{m}</code></td>
              <td><code>{path}</code></td>
              <td>{desc}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
