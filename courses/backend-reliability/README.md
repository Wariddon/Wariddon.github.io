# Backend Reliability Patterns

[อ่านทั้ง 7 บทใน Workspace](https://wariddon.github.io/workspace.html#read-36)

ลองทำให้คำยืนยันรับข้อความ (ACK) หายหลังจาก broker รับข้อความแล้ว สังเกตว่าออเดอร์หนึ่งรายการทำให้เกิดข้อความสามสำเนาได้อย่างไร และเหตุใดผู้รับจึงเพิ่มรายการแจ้งเตือนเพียงแถวเดียว

## วิธีรัน

ในโฟลเดอร์ `courses/backend-reliability` ใช้ Python 3.10 ขึ้นไปและ standard library

```sh
python -B lab.py
python -B -m unittest -v
```

โปรแกรมสร้างไฟล์ SQLite ชั่วคราวแล้วลบเมื่อจบ ใช้รายการในหน่วยความจำแทน broker และกำหนดเวลาจำลองเป็นวินาที ไม่มีการเรียกเครือข่ายหรือส่งอีเมล

```text
0 TimeoutError copies 1 pending 1
1 TimeoutError copies 2 pending 1
5 CircuitOpen copies 2 pending 1
11 sent copies 3 pending 0
orders, pending, notices = (1, 0, 1)
```

| บท | ลองดูใน lab.py | ทดสอบใน test_lab.py |
| --- | --- | --- |
| [1. Connection Pool](https://wariddon.github.io/workspace.html#connection-pool) | Pool.borrow | test_wait |
| [2. Pool sizing](https://wariddon.github.io/workspace.html#connection-pool-sizing) | per_pool | test_capacity |
| [3. Transactional Outbox](https://wariddon.github.io/workspace.html#transactional-outbox) | create_order | test_rollback |
| [4. Redelivery](https://wariddon.github.io/workspace.html#outbox-redelivery) | consume | test_duplicate, test_consumer_rollback |
| [5. Circuit Breaker](https://wariddon.github.io/workspace.html#circuit-breaker) | Breaker.call | test_probe |
| [6. Retry budget](https://wariddon.github.io/workspace.html#circuit-breaker-retry) | retry_delay | test_retry |
| [7. Recovery](https://wariddon.github.io/workspace.html#reliability-order-lab) | relay_once, demo | test_recovery |

## ลองเปลี่ยนเงื่อนไข

ในสำเนาของ `lab.py` ลองเปลี่ยนเวลาจาก 11 เป็น 10 แล้วรันใหม่ วงจรยังเปิดอยู่จึงเหลือหนึ่งงานค้าง แม้ผู้รับจะบันทึกการแจ้งเตือนจากสำเนาที่ส่งถึงแล้วก็ตาม ลองเพิ่ม 11 กลับเข้าไปเป็นเวลาถัดไปแล้วเทียบผล

แล็บทำงานทีละคำขอและใช้ relay ตัวเดียว จึงไม่ได้จำลองการแย่งงานระหว่าง worker หรือการกู้ข้อมูลหลัง broker ล่ม ฟังก์ชัน retry_delay ใช้ฝึกคำนวณเวลาพักแยกจาก demo ที่กำหนดเวลาแน่นอน
