-- btree_gist: ให้ใช้ room_id WITH = ในดัชนีแบบ gist ร่วมกับช่วงเวลาได้
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE IF NOT EXISTS rooms (
  id       bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name     text NOT NULL UNIQUE,
  capacity int  NOT NULL CHECK (capacity > 0)
);

CREATE TABLE IF NOT EXISTS bookings (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  room_id      bigint NOT NULL REFERENCES rooms(id),
  owner        text   NOT NULL,
  title        text   NOT NULL,
  start_at     timestamptz NOT NULL,
  end_at       timestamptz NOT NULL CHECK (end_at > start_at),
  cancelled_at timestamptz,
  -- ห้องเดียวกัน ช่วงเวลาทับกัน มีได้แถวเดียว (นับเฉพาะที่ยังไม่ยกเลิก): ฐานข้อมูลตัดสิน ไม่มี race condition
  CONSTRAINT bookings_no_overlap EXCLUDE USING gist
    (room_id WITH =, tstzrange(start_at, end_at, '[)') WITH &&) WHERE (cancelled_at IS NULL)
);

INSERT INTO rooms (name, capacity) VALUES ('ห้องเล็ก A', 4), ('ห้องกลาง B', 8), ('ห้องใหญ่ Hall', 30)
ON CONFLICT (name) DO NOTHING;
