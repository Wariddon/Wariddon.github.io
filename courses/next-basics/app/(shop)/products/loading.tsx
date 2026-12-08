// Next ห่อ page.tsx ด้วย <Suspense fallback={<Loading />}> ให้อัตโนมัติ
// ระหว่างรอข้อมูล ผู้ใช้เห็นโครงหน้านี้ทันที (layout + header ไม่หาย)
export default function Loading() {
  return (
    <>
      <h1>สินค้าทั้งหมด</h1>
      <p className="muted" role="status">กำลังโหลดเมนู…</p>
      <ul className="grid">
        {Array.from({ length: 6 }, (_, i) => <li key={i} className="skeleton" />)}
      </ul>
    </>
  );
}
