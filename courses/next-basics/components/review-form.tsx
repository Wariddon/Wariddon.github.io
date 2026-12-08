"use client";

import { useActionState } from "react";
import { submitReview, type ReviewState } from "@/app/(shop)/products/[slug]/actions";

const initial: ReviewState = { ok: false, message: "" };

export default function ReviewForm({ slug }: { slug: string }) {
  // หลัง submit React 19 รีเซ็ตฟอร์มกลับเป็น defaultValue — จึงใส่ค่าที่ส่งกลับมาจาก state ไว้ ไม่ให้ผู้ใช้ต้องพิมพ์ใหม่
  // bind ส่ง slug ไปเป็นอาร์กิวเมนต์แรกของ action โดยไม่ต้องซ่อนใน input
  const [state, formAction, pending] = useActionState(submitReview.bind(null, slug), initial);

  return (
    <form action={formAction} className="card" noValidate>
      <h3>เขียนรีวิว</h3>
      <p>
        <label>ชื่อ <input name="name" required minLength={2} defaultValue={state.values?.name} /></label>
        {state.errors?.name && <span className="error"> {state.errors.name}</span>}
      </p>
      <p>
        <label>คะแนน{" "}
          <select name="rating" defaultValue={state.values?.rating ?? "5"}>
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        {state.errors?.rating && <span className="error"> {state.errors.rating}</span>}
      </p>
      <p>
        <label>รีวิว <textarea name="comment" rows={2} maxLength={300} defaultValue={state.values?.comment} /></label>
        {state.errors?.comment && <span className="error"> {state.errors.comment}</span>}
      </p>
      <button disabled={pending}>{pending ? "กำลังส่ง…" : "ส่งรีวิว"}</button>
      {state.message && <p role="status" className={state.ok ? "ok" : "error"}>{state.message}</p>}
    </form>
  );
}
