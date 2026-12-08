# 00 — ติดตั้งและรัน Python

## ติดตั้ง

- Windows: ติดตั้งจาก python.org (ติ๊ก *Add python.exe to PATH*) หรือ `winget install Python.Python.3.13`
- ใช้ `py` (Python launcher) เลือกเวอร์ชันได้: `py -3.13 --version`, `py --list`

## สร้างโปรเจกต์แบบมาตรฐาน

```powershell
mkdir hello-api; cd hello-api
py -m venv .venv                     # สภาพแวดล้อมแยกของโปรเจกต์นี้
.\.venv\Scripts\Activate.ps1         # macOS/Linux: source .venv/bin/activate
python -m pip install fastapi uvicorn
python -m pip freeze > requirements.txt
```

ทางลัดที่เร็วกว่า: [uv](https://docs.astral.sh/uv/)

```powershell
uv init hello-api; cd hello-api
uv add fastapi uvicorn               # สร้าง .venv + เขียน pyproject.toml + uv.lock ให้
uv run main.py
```

## รันโค้ด

```powershell
python main.py                       # รันไฟล์
python -m http.server 8000           # รันโมดูลเป็นโปรแกรม (-m)
python                               # REPL ลองคำสั่งทีละบรรทัด, ออกด้วย exit()
python -X dev main.py                # โหมดพัฒนา: เตือนเรื่องที่มักพลาด เช่นลืมปิดไฟล์
```

## สิ่งที่ห้าม commit

`.venv/`, `__pycache__/`, `.env` (ค่าลับ) — ใส่ใน `.gitignore`
