# 00 — ติดตั้ง / สร้างโปรเจค / รันโปรเจค

## 1. Node.js คืออะไร 🎯
- **Runtime** สำหรับรัน JavaScript นอก browser สร้างบน **V8 engine** (ตัวเดียวกับ Chrome)
- ใช้ **libuv** จัดการ I/O แบบ non-blocking + **event loop** → เธรดหลักเธรดเดียว (single-threaded) แต่รองรับ request พร้อมกันได้เยอะ
- เหมาะกับงาน I/O หนัก (API, real-time, proxy) ไม่เหมาะกับงาน CPU หนัก (ต้องใช้ `worker_threads`)

## 2. ติดตั้ง (Windows + nvm-windows)
```powershell
nvm install 22
nvm use 22
node -v     # v22.x
npm -v      # 10.x
```

เครื่องมือที่มากับ Node:
| คำสั่ง | ใช้ทำอะไร |
|---|---|
| `node` | รันไฟล์ JS |
| `npm` | ติดตั้ง package / รัน script |
| `npx` | รัน package โดยไม่ต้องติดตั้งถาวร (เช่น `npx create-next-app`) |

## 3. สร้างโปรเจค Node ใหม่ตั้งแต่ศูนย์
```powershell
mkdir C:\Nodejs\my-first-app
cd C:\Nodejs\my-first-app
npm init -y                 # สร้าง package.json
```
สร้างไฟล์ `index.js`:
```js
console.log('Hello Node', process.version);
```
รัน:
```powershell
node index.js
node --watch index.js       # รันใหม่อัตโนมัติเมื่อแก้ไฟล์ (แทน nodemon ได้ตั้งแต่ Node 18+)
```

## 4. package.json — ส่วนที่ต้องรู้ 🎯
```json
{
  "name": "my-first-app",
  "version": "1.0.0",
  "type": "module",               // "module" = ใช้ import/export, "commonjs" (default) = require
  "main": "index.js",
  "scripts": {                    // npm run <ชื่อ>
    "start": "node index.js",
    "dev": "node --watch index.js"
  },
  "dependencies": {},             // ใช้ตอน production
  "devDependencies": {}           // ใช้ตอน dev เท่านั้น (test, lint, build tool)
}
```

## 5. npm คำสั่งที่ใช้บ่อย
```powershell
npm install axios               # เพิ่ม dependency (ย่อ npm i axios)
npm install -D nodemon          # เพิ่ม devDependency
npm install                     # ติดตั้งทุกตัวตาม package.json
npm ci                          # ติดตั้งตาม package-lock.json เป๊ะ ๆ (ใช้ใน CI/CD)
npm uninstall axios
npm run dev                     # รัน script ชื่อ dev
npm start / npm test            # 2 ตัวนี้ไม่ต้องใส่ run
npm outdated                    # ดู package ที่มีเวอร์ชันใหม่
npm audit                       # เช็คช่องโหว่
```

### Semantic Versioning 🎯
`"axios": "^1.13.0"` → MAJOR.MINOR.PATCH
- `^1.13.0` = รับ 1.x.x ที่ >= 1.13.0 (ไม่ข้าม major)
- `~1.13.0` = รับ 1.13.x เท่านั้น
- `1.13.0` = ล็อคเป๊ะ

### package-lock.json คืออะไร 🎯
ล็อคเวอร์ชันจริงของทุก package (รวม dependency ซ้อน) ให้ทุกเครื่อง/CI ได้ของเหมือนกัน → **ต้อง commit เข้า git**, ส่วน `node_modules` **ห้าม commit** (ใส่ `.gitignore`)

## 6. สร้างโปรเจค Next / Nuxt ด้วย CLI ทางการ
```powershell
# Next.js
npx create-next-app@latest my-next --js --app --no-tailwind --eslint --src-dir=false --import-alias "@/*"
cd my-next && npm run dev           # http://localhost:3000

# Nuxt
npm create nuxt@latest my-nuxt
cd my-nuxt && npm run dev           # http://localhost:3000
```
(ในคอร์สนี้เตรียมไว้ให้แล้วใน `05-fullstack/` แบบเขียนมือ เพื่อให้เห็นทุกไฟล์ว่ามีอะไรบ้าง)

## 7. Debug
- `console.log`, `console.table(arr)`, `console.time('x')/console.timeEnd('x')`
- `node --inspect-brk file.js` แล้วเปิด `chrome://inspect`
- VS Code: กด F5 → เลือก Node.js
