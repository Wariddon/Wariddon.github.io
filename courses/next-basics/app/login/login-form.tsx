"use client";

import { useActionState } from "react";
import { login } from "./actions";

export default function LoginForm({ next }: { next: string }) {
  const [error, action, pending] = useActionState(login, "");
  return (
    <form action={action} className="row">
      <input type="hidden" name="next" value={next} />
      <input type="password" name="password" placeholder="รหัสผ่าน" aria-label="รหัสผ่าน" required />
      <button disabled={pending}>{pending ? "กำลังตรวจ…" : "เข้าสู่ระบบ"}</button>
      {error && <p role="alert" className="error">{error}</p>}
    </form>
  );
}
