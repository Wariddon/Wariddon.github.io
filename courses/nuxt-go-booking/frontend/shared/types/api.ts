// รูปร่างของ JSON ที่ Go API ส่งมา (ต้องตรงกับ struct + json tag ฝั่ง Go)
// Go กับ TypeScript แชร์ type กันโดยตรงไม่ได้ ไฟล์นี้คือ "สัญญา" ที่ต้องแก้คู่กันเมื่อ API เปลี่ยน

export interface User {
  id: number;
  email: string;
  name: string;
  role: "user" | "admin";
}

export interface Room {
  id: number;
  name: string;
  floor: string;
  capacity: number;
}

export interface Booking {
  id: number;
  roomId: number;
  roomName: string;
  userId: number;
  ownerName: string;
  title: string;
  start: string; // RFC 3339 เช่น "2026-12-12T03:00:00Z" (time.Time ของ Go)
  end: string;
  mine?: boolean;
}

export interface RoomSchedule extends Room {
  bookings: Booking[];
}

export interface Schedule {
  date: string;
  rooms: RoomSchedule[];
}

// error ทุกตัวจาก Go: { "error": { "code", "message", "fields"? } }
export interface ApiErrorBody {
  error: { code: string; message: string; fields?: Record<string, string> };
}
