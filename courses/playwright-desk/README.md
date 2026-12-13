# Desk Lab · Playwright Test

ฝึกทดสอบหน้ารับแจ้งซ่อมด้วย TypeScript และ Node.js ใช้ข้อมูลสมมติทั้งหมด
อ่าน [บทเรียนภาษาไทย](https://wariddon.github.io/workspace.html#read-33) หรือเริ่มจากไฟล์ใน tests ตามลำดับเลข

## เตรียมเครื่อง

ใช้ Node.js 24, npm และ Google Chrome เปิด Terminal ที่มี package.json แล้วรันทีละบรรทัด

    npm ci
    npx playwright install ffmpeg
    npm test

จะได้ 12 เคสที่ไม่ต้องมีภาพอ้างอิง Playwright เปิดและปิดเว็บที่ http://127.0.0.1:4179 ให้เอง
ถ้ามีโปรแกรมใช้พอร์ตนี้อยู่ ให้ปิดเฉพาะเซิร์ฟเวอร์ตัวอย่างที่คุณเปิดไว้ก่อนรัน
ลองทีละบทด้วย npx playwright test tests/01-start.spec.ts --headed
ใช้ npm run report เพื่อเปิดรายงานล่าสุด กด Ctrl+C เมื่ออ่านเสร็จ

## เพิ่มเคสที่ 13

    npm run visual -- --update-snapshots=missing

เปิดภาพ repair ใน tests/08-visual.spec.ts-snapshots ตรวจว่าปุ่มและช่องกรอกแสดงครบก่อนยอมรับเป็นภาพอ้างอิง
ใช้ระบบปฏิบัติการ ฟอนต์ และรุ่นเบราว์เซอร์เดียวกันสำหรับการเทียบครั้งต่อไป

    npm run visual
    npm run all

## ทำให้เทสต์ล้มเพื่อฝึกอ่าน trace

ที่ tests/07-trace.spec.ts เปลี่ยนเฉพาะค่าคาดหวังจาก toBe(503) เป็น toBe(200) แล้วรัน

    npx playwright test tests/07-trace.spec.ts
    npm run report

ดู Network และ Assertions ใน Trace แล้วคืนค่าเป็น 503 ก่อนรันใหม่
ภาพและวิดีโอของเคสที่ล้มอยู่ใน test-results อย่าอัปโหลดข้อมูลจริง

## ขอบเขต

server.cjs จำลองการตอบกลับฟอร์ม ไม่มีฐานข้อมูล ไม่มีการสร้างงานจริง
บัญชีช่างเป็นเพียงคุกกี้สมมติที่ตั้งได้ในแล็บ ห้ามนำกลไกนี้ไปใช้เป็นระบบยืนยันตัวตน
กรณี 503 จำลองหน้าแจ้งข้อผิดพลาดผ่าน route.fulfill จึงไม่ได้ทดสอบระบบกู้คืนจริง
สำหรับ Codegen เปิด npm start แล้วใช้ Terminal อีกหน้าต่างรัน

    npx playwright codegen --channel=chrome http://127.0.0.1:4179

ปิด Codegen แล้วกด Ctrl+C ที่ Terminal ของ npm start ก่อนกลับมารันเทสต์
