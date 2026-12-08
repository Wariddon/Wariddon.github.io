"use client"; // มี state + onClick → ต้องเป็น Client Component

import { useState } from "react";

// props ที่ส่งจาก Server Component ต้อง serialize ได้ (string, number, object ธรรมดา) — ส่งฟังก์ชันไม่ได้
export default function AddToCart({ name, price }: { name: string; price: number }) {
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(0);

  return (
    <div className="row">
      <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="ลดจำนวน">−</button>
      <output aria-live="polite">{qty}</output>
      <button type="button" onClick={() => setQty((q) => q + 1)} aria-label="เพิ่มจำนวน">+</button>
      <button type="button" onClick={() => setAdded((n) => n + qty)}>
        ใส่ตะกร้า ({qty * price} บาท)
      </button>
      {added > 0 && <span className="ok">เพิ่ม {name} แล้ว {added} แก้ว</span>}
    </div>
  );
}
