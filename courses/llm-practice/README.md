# LLM ในงาน backend จริง · Go

[อ่านบทเรียนภาษาไทยใน Workspace](https://wariddon.github.io/workspace.html?shelf=19#llm-generation)

โค้ดประกอบบทที่ 10–15 ของหมวด AI Models & LLMs ใช้ Go standard library อย่างเดียว ทุก test รันได้โดยไม่ต้องมี API key เพราะใช้ `httptest` และ model ปลอมที่เล่นคำตอบตามสคริปต์

```bash
cd courses/llm-practice
go test ./...
```

| แพ็กเกจ | เนื้อหา | บท |
|---|---|---|
| `sampling` | softmax, temperature, top-p, การสุ่ม token | 10 |
| `llm` | เรียก Messages API, retry + backoff + Retry-After, deadline, streaming SSE, usage และค่าใช้จ่าย | 11 |
| `structured` | บังคับผลเป็น JSON ตาม schema, validate, ส่ง error กลับให้ model แก้ | 12 |
| `agent` | tool-use loop, จำกัดจำนวน step, tool ที่ต้องอนุมัติ, ส่ง error ของ tool กลับไป | 13 |
| `guard` | ปิดข้อมูลส่วนบุคคล, ครอบเนื้อหาที่ไม่น่าเชื่อถือ, least privilege | 14 |
| `cmd/ask` | ลองกับ API จริงแบบ streaming พร้อมวัด TTFT และ token | 11, 15 |

## ลองกับ API จริง

```bash
export ANTHROPIC_API_KEY=...          # อย่า commit
export LLM_MODEL=claude-sonnet-5-5    # model id ที่บัญชีใช้ได้
go run ./cmd/ask "อธิบาย KV cache สั้น ๆ"
```
