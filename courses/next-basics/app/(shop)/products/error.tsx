"use client"; // error boundary ต้องเป็น Client Component เพราะต้องรับคลิก "ลองใหม่"

import { useRouter } from "next/navigation";
import { startTransition, useEffect } from "react";

export default function ProductsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();

  useEffect(() => {
    console.error(error); // ส่งเข้าระบบ log/monitoring จริงตรงนี้
  }, [error]);

  // reset() อย่างเดียวแค่ render ฝั่ง client ใหม่ ถ้าต้นเหตุอยู่ที่ข้อมูลจาก server ต้อง refresh ด้วย
  const retry = () =>
    startTransition(() => {
      router.refresh();
      reset();
    });

  // production ไม่ส่งข้อความ error จริงจาก server มาที่ browser (กันข้อมูลภายในรั่ว) มีแค่ digest ไว้ค้นใน log
  return (
    <div role="alert">
      <h1>โหลดเมนูไม่สำเร็จ</h1>
      <p className="error">ขออภัย ระบบขัดข้องชั่วคราว {error.digest && <small>(รหัส {error.digest})</small>}</p>
      <button onClick={retry}>ลองใหม่</button>
    </div>
  );
}
