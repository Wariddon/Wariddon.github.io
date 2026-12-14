-- outbox: เหตุการณ์ที่รอส่งเข้า Kafka เขียนใน transaction เดียวกับการจอง/ยกเลิก
-- การจองสำเร็จ = มีแถวใน outbox แน่นอน, การจองล้ม = ไม่มีทั้งคู่ (ไม่มีทาง "จองแล้วแต่ไม่มี event")
CREATE TABLE outbox (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_id     uuid   NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  topic        text   NOT NULL,
  key          text   NOT NULL,             -- key ของ Kafka: event ที่ key เดียวกันอยู่ partition เดียวกัน เรียงลำดับเสมอ
  type         text   NOT NULL,             -- booking.created, booking.cancelled
  payload      jsonb  NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz                  -- NULL = ยังไม่ได้ส่ง
);
-- relay หาแถวที่ยังไม่ส่งบ่อยมาก: partial index เล็กและเร็ว ไม่โตตามประวัติทั้งหมด
CREATE INDEX outbox_unpublished ON outbox (id) WHERE published_at IS NULL;

-- consumer จำ event ที่ทำไปแล้ว: Kafka ส่งซ้ำได้ (at-least-once) ต้องกันทำซ้ำเอง
CREATE TABLE processed_events (
  consumer     text NOT NULL,
  event_id     uuid NOT NULL,
  processed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (consumer, event_id)
);

CREATE TABLE notifications (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_id   uuid   NOT NULL,
  message    text   NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user ON notifications (user_id, created_at DESC);
