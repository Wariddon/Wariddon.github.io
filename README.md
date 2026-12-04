# Wariddon Rattanamalee · Git Resume

[Portfolio](https://wariddon.github.io/) · [English resume](https://wariddon.github.io/resume.html) · [เรซูเม่ภาษาไทย](https://wariddon.github.io/resume-th.html) · [Workspace](https://wariddon.github.io/workspace.html)

## ติดตั้งบนหน้าจอหลัก

เปิด [วิธีติดตั้ง](https://wariddon.github.io/index.html#install) ใน Chrome บน Android หรือ Safari บน iPhone แล้วเลือกติดตั้งผ่านเมนูของเบราว์เซอร์ แอปเปิดที่หน้า Portfolio และใช้ไอคอน WR ทุกหน้าอ้างถึง `assets/pwa/app.webmanifest` เดียวกัน เว็บใช้การเชื่อมต่ออินเทอร์เน็ตเมื่อเปิดหน้าและซิงก์รายการ To-do

## เว็บนี้ใช้ Rust อย่างไร

โค้ดแอปเขียนด้วย Rust ส่วนที่เบราว์เซอร์ได้รับคือ HTML, CSS, ภาพ, PDF, วิดีโอ และซับ WebVTT ทุกหน้ากำหนด `script-src 'none'` ไม่มี JavaScript, hydration หรือ Wasm ฝั่งผู้เข้าชม

- **Leptos** สร้าง HTML จาก component `Header` และฟอร์มค้นหา ผ่าน `view!` และ `.to_html()` ส่วนเนื้อหาอื่นใช้เทมเพลต HTML กับฟังก์ชัน Rust
- **Axum** รับ HTTP request บนเครื่อง เช่น `GET /workspace.html?q=WebFlux` แล้วส่ง HTML ที่กรองแล้วกลับไป
- **GitHub Pages** เสิร์ฟไฟล์ที่คำสั่ง `export` สร้างล่วงหน้า Rust สร้างดัชนีชื่อบทสองภาษาและคำสำคัญให้เบราว์เซอร์แนะนำผ่าน HTML `datalist` โดยเก็บคำค้นไว้ในเครื่อง

## เริ่มบน Windows

ติดตั้ง [Rust ผ่าน rustup](https://rustup.rs/) พร้อม C++ Build Tools ตามที่ตัวติดตั้งแนะนำ เปิด PowerShell ในโฟลเดอร์ repository แล้วรัน

```powershell
rustc --version
cd web
cargo run --locked -- serve
```

เปิด [เว็บในเครื่อง](http://127.0.0.1:3000/) แล้วลอง [ค้น WebFlux](http://127.0.0.1:3000/workspace.html?q=WebFlux) กด Ctrl+C เพื่อหยุดเซิร์ฟเวอร์ การ build ครั้งแรกจะดาวน์โหลด dependencies ด้วย Cargo

## ลองแก้ด้วยตัวเอง

1. เปิด `web/content/index.body` แล้วแก้ประโยคใน `<p class="intro">` รีเฟรชหน้าแรกบน Axum เพื่อดูผล
2. เปิด `web/src/nav.rs` ลองเปลี่ยนป้าย `"Video"` เป็น `"Career film"` เก็บค่า `"video"` ตัวแรกไว้เพราะเป็นชื่อไฟล์
3. หยุดแล้วรัน `cargo run --locked -- serve` อีกครั้ง ดูเมนูทุกหน้า ทั้งธีมสว่างและมืด
4. เมื่อได้ข้อความที่ต้องการแล้ว ส่งออกและตรวจก่อนขึ้น Git

```powershell
# รันใน web/
cargo fmt --check
cargo run --locked -- export
cargo run --locked -- check
cd ..
git diff --stat
git status --short
```

`export` เขียน HTML ที่ราก repository และไฟล์ซับใน `assets/video/` ส่วน `check` เปรียบเทียบกับผลที่ Rust สร้างใหม่ แก้ที่ต้นทางเสมอ เพราะการ export จะเขียนทับ HTML ปลายทาง ต้อง commit ทั้งต้นทางกับไฟล์ผลลัพธ์ที่เปลี่ยน แล้ว push ไปยังสาขาที่ GitHub Pages ใช้

## อ่านโค้ดตามลำดับ

| ไฟล์ | หน้าที่ |
|---|---|
| `web/src/main.rs` | `main` เลือก serve/export/check, `route` รับ URL, `render` ประกอบหน้า, `outputs` สร้างไฟล์ |
| `web/src/nav.rs` | ชื่อหน้า ป้ายเมนู และรูปทรงไอคอน |
| `web/content/*.head`, `*.body` | metadata, เนื้อหา Portfolio, เรซูเม่สองภาษา และตัวอย่างงาน |
| `web/src/library.rs`, `web/content/library.json` | หมวด บทเรียน ค้นหาฝั่ง Axum และลิงก์ดาวน์โหลดโค้ด |
| `web/src/media.rs`, `web/src/data.rs` | สไลด์ วิดีโอ ช่วงเวลา บทถอดเสียง และหน้า Interview |
| `static.css`, `site-shell.css` | ธีม เมนู เลย์เอาต์ และสถานะที่เลือกด้วย CSS |
| `assets/`, `courses/` | PDF ภาพ วิดีโอ ซับ และตัวอย่างโปรแกรมที่แยกจากโค้ดเว็บ |

ตัวอย่างจากแนวคิดของ `filename` ใน Rust

```rust
fn filename(slug: &str, light: bool) -> String {
    let suffix = if light { "-light" } else { "" };
    format!("{slug}{suffix}.html")
}
```

`&str` คือข้อความที่ยืมมาอ่าน ส่วน `String` คือข้อความใหม่ที่ฟังก์ชันสร้างและส่งกลับ เช่น `filename("resume", true)` ได้ `resume-light.html` เมนูแต่ละหน้าจึงเลือกปลายทางที่ใช้ธีมเดียวกันได้

## วิธีใช้บน GitHub Pages

- เมนูเปิดเอกสารในแท็บเดิม หน้าเริ่มต้นเป็น Dark mode ส่วน Light mode ใช้ URL ที่ลงท้ายด้วย `-light.html` และตามไปกับลิงก์ในเว็บ บันทึก URL นี้ไว้เพื่อเปิดธีมสว่างครั้งต่อไป การสลับธีมเปิดหน้าใหม่และอาจรีเซ็ตตำแหน่ง
- Workspace ใช้ [หมวด Go](https://wariddon.github.io/workspace.html#shelf-14) หรือเปิด [บท Rust](https://wariddon.github.io/workspace.html#rust-start) โดยตรง พิมพ์ชื่อหรือคำสำคัญ เช่น `แพตช์` หรือ `flatMap` แล้วดูรหัสในรายการแนะนำ ตัวอย่างบท Kotlin WebFlux แสดง `Q08` ให้เลือกหมวดที่มีตัวอักษร `Q` ใน Topics แล้วเลือกบท `Q08` เพื่อเปิดบท กด Clear เพื่อเริ่มใหม่
- [ชุด 7 สไลด์](https://wariddon.github.io/presentation-short.html) และ [ชุด 26 สไลด์](https://wariddon.github.io/presentation.html#slide=7) ใช้ลูกศรบนหน้าเว็บ, All slides, Zoom และ Present กด F11 บนเดสก์ท็อปเพื่อเต็มจอ
- [คลิป 45 วินาที](https://wariddon.github.io/video-short.html) และ [คลิปเต็ม](https://wariddon.github.io/video.html) ใช้ตัวเล่นกับเมนูซับของเบราว์เซอร์ เลือกช่วงแล้วแชร์ URL เช่น [SCB](https://wariddon.github.io/video-short-scb.html) การเลือกบทเปิดหน้าใหม่ที่เวลาเริ่มของบท
- ใช้เส้นทางด้านบนแทนพารามิเตอร์เดิม เช่น `?cut=short`, `?deck=short`, `?shelf=14`, `?q=` และ `?t=` บนเว็บสาธารณะ

## ดัชนีค้นหาบน GitHub Pages

`static_search` ใน `web/src/library.rs` อ่านชื่อไทยและอังกฤษจาก summary และคำสำคัญจาก `data-terms` ของแต่ละบทใน `web/content/library.json` ตอน export แล้วสร้างรายการแนะนำกับลิงก์รหัสบทใน HTML ทั้งสองธีม รหัสมาจากลำดับหมวดและลำดับบท ใช้ลิงก์ในบทเมื่อแชร์ เพราะรหัสอาจเปลี่ยนถ้าจัดลำดับใหม่

เบราว์เซอร์เป็นผู้กรองรายการแนะนำ วิธีจับคำและจำนวนรายการที่แสดงอาจต่างกัน ถ้ารายการไม่ขึ้น ให้เลือก Categories ด้านล่าง ส่วนการค้นในเนื้อหาทั้งบททำได้บน Axum

## ตรวจหลังแก้

ปิด JavaScript ในเบราว์เซอร์แล้วรีโหลด ตรวจเมนู ลิงก์ PDF ทั้งสองภาษา สไลด์ Zoom, ซับ และลิงก์บทเรียน ทดสอบฉบับ static ด้วย HTTP server ที่ราก repository เช่น `python -m http.server 8000 --bind 127.0.0.1` ถ้ามี Python ติดตั้งไว้

[Leptos](https://docs.rs/leptos/) · [Axum](https://docs.rs/axum/) · [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) · [เครดิตเสียงและภาพ](assets/video/VOICE-CREDITS.md)

© 2026 Wariddon Rattanamalee. All rights reserved.


### To-do List

เปิด [สมุดบันทึกงาน](https://wariddon.github.io/todo.html) แล้วใส่ PIN เพื่อดูหรือเพิ่มงานจากมือถือและคอม รายการอยู่ในฐานข้อมูลออนไลน์ชุดเดียวกัน เลือก **Done** สำหรับงานที่เสร็จแล้ว หรือ **To do** สำหรับงานที่วางแผนไว้ เมื่อเว้นวันที่ว่าง ระบบใช้วันที่ขณะบันทึกตาม UTC+7 เลือกเดือนย้อนหลังได้จาก **Monthly log** และกด **Lock journal** เมื่อใช้งานเสร็จ

หน้า GitHub Pages ฝังฟอร์ม HTML จากบริการออนไลน์ ตัวบริการตรวจ PIN ฝั่งเซิร์ฟเวอร์และเข้ารหัสข้อความงานก่อนเก็บใน D1
เลือก **Type** ตอนเพิ่มรายการ หรือกด **••• → Entry type → Save type** เพื่อจัดหมวดรายการเดิม ประเภทของงานรายเดือนใช้ร่วมกันทุกเดือน เลือก **All types** หรือชื่อหมวดแล้วกด **View month** เพื่อกรองตาราง

สำหรับงานที่เลือก **Repeat monthly** ให้กด **••• → Calendar reminder** เลือกเวลาไทยแล้วดาวน์โหลดไฟล์ .ics จากนั้นนำเข้าในปฏิทินที่ใช้บนมือถือและเปิดการแจ้งเตือน หากใช้ Google Calendar ให้นำเข้าผ่านหน้าเว็บบนคอมแล้วเลือกปฏิทินที่ซิงก์กับมือถือ ตรวจเวลาแจ้งเตือนในแอปหลังนำเข้า งานวันที่ 29–31 จะเลื่อนมาวันสุดท้ายในเดือนที่สั้นกว่า หากเปลี่ยนหรือยกเลิกงานหลังนำเข้า ให้แก้รายการในปฏิทินด้วย

ซอร์สของบริการที่เผยแพร่อยู่ใน `web/journal-online/` ส่วนค่า `JOURNAL_KEY` และ `JOURNAL_VERIFIER` เก็บใน runtime secrets ของบริการ

ในตารางรายเดือน ติ๊กคอลัมน์ **Done** แล้วกด **Save changes** เพื่อบันทึกเฉพาะช่องที่เปลี่ยนในเดือนนั้น เลือก **Repeat monthly** ตอนเพิ่มงาน หรือเปิดเมนู **•••** ของงานเดิมแล้วเลือก **Repeat monthly** เพื่อให้รายการขึ้นทุกเดือน เริ่มตั้งแต่เดือนของงาน หากกำหนดวันที่ 31 เดือนที่สั้นกว่าจะใช้วันสุดท้ายของเดือน
