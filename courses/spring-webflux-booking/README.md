# bookroom-reactive

ระบบจองห้องประชุม (BookRoom) แบบ reactive สำหรับคอร์ส **Spring WebFlux & Reactor** ใน Workspace

- Spring Boot 4.2 · Spring WebFlux (Netty) · Reactor
- Spring Data R2DBC + PostgreSQL 16 (EXCLUDE constraint กันการจองซ้อน)
- WebClient (timeout + retry + fallback), Server-Sent Events, ProblemDetail
- เทสต์: StepVerifier, virtual time, BlockHound, WebTestClient

## รัน

```powershell
docker run -d --name wf-pg -e POSTGRES_DB=bookroom -e POSTGRES_USER=bookroom `
  -e POSTGRES_PASSWORD=bookroom-dev -p 127.0.0.1:55433:5432 postgres:16-alpine

./mvnw test
./mvnw -DskipTests package
java -jar target/bookroom-reactive-0.0.1-SNAPSHOT.jar
```

ต้องใช้ JDK 17 ขึ้นไป dependency ทั้งหมดมาจาก Maven Central ถ้า `~/.m2/settings.xml` ของเครื่องชี้ไป mirror ขององค์กร
ให้ส่ง settings แยกด้วย `./mvnw -s <ไฟล์ settings ที่ไม่มี mirror>`

## Endpoint

| Method | Path | หมายเหตุ |
|---|---|---|
| GET | `/api/rooms` | รายชื่อห้อง |
| GET | `/api/bookings?date=2027-01-05` | การจองของวันนั้น (เวลาไทย) |
| POST | `/api/bookings` | 201, ชน = 409 problem+json |
| DELETE | `/api/bookings/{id}` | 204, ไม่มี = 404 |
| GET | `/api/bookings/stream` | SSE: created / cancelled |
| GET | `/api/rooms/{id}/availability?date=` | ช่องว่างรายชั่วโมง + วันหยุด (WebClient) |
| GET | `/stub/holidays/{date}` | บริการวันหยุดจำลอง (`--stub.delay=1s`, `--stub.fail=true`) |
| GET | `/demo/wait/{blocking,elastic,delay}` | สาธิตผลของการ block event loop |

ยิงโหลด: `node scripts/load.mjs 1000 http://localhost:8080/stub/holidays/2027-01-01`
