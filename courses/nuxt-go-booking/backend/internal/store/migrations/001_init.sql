-- btree_gist ทำให้ใช้ "=" กับคอลัมน์ธรรมดา (room_id) ใน EXCLUDE แบบ gist ได้
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE users (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email         text NOT NULL,
  name          text NOT NULL,
  password_hash text NOT NULL,
  role          text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at    timestamptz NOT NULL DEFAULT now()
);
-- อีเมลไม่สนตัวพิมพ์เล็กใหญ่: A@x.com กับ a@x.com คือคนเดียวกัน
CREATE UNIQUE INDEX users_email_key ON users (lower(email));

CREATE TABLE sessions (
  id         bytea PRIMARY KEY,  -- sha256 ของ token ไม่เก็บ token จริง
  user_id    bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sessions_user ON sessions (user_id);

CREATE TABLE rooms (
  id       int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name     text NOT NULL UNIQUE,
  floor    text NOT NULL,
  capacity int  NOT NULL CHECK (capacity > 0)
);

CREATE TABLE bookings (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  room_id      int    NOT NULL REFERENCES rooms(id),
  user_id      bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title        text   NOT NULL,
  during       tstzrange NOT NULL CHECK (lower(during) < upper(during)),  -- ช่วงเวลา [เริ่ม, จบ)
  created_at   timestamptz NOT NULL DEFAULT now(),
  cancelled_at timestamptz,
  -- หัวใจของระบบ: ห้องเดียวกัน (=) ช่วงเวลาซ้อนกัน (&&) มีได้แถวเดียว นับเฉพาะที่ยังไม่ยกเลิก
  -- ฐานข้อมูลเป็นคนตัดสิน จึงไม่มีทางจองซ้อนได้แม้ request มาพร้อมกันเป็นร้อย
  CONSTRAINT bookings_no_overlap EXCLUDE USING gist (room_id WITH =, during WITH &&)
    WHERE (cancelled_at IS NULL)
);
CREATE INDEX bookings_user_start ON bookings (user_id, lower(during));
