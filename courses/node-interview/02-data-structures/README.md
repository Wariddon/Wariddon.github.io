# 02 — Data Structures

| # | โครงสร้าง | ใช้เมื่อ | Access | Search | Insert | Delete |
|---|---|---|---|---|---|---|
| 01 | Array | เข้าถึงด้วย index เร็ว | O(1) | O(n) | O(n) / ท้าย O(1) | O(n) / ท้าย O(1) |
| 02 | Stack (LIFO) | undo, call stack, วงเล็บ, DFS | O(n) | O(n) | push O(1) | pop O(1) |
| 03 | Queue (FIFO) | งานรอคิว, BFS, message queue | O(n) | O(n) | enqueue O(1) | dequeue O(1) |
| 04 | Singly Linked List | insert/delete หัวบ่อย ๆ | O(n) | O(n) | หัว O(1) | หัว O(1) |
| 05 | Doubly Linked List | LRU cache, browser history | O(n) | O(n) | O(1)* | O(1)* |
| 06 | Hash Map | ค้นหาด้วย key | – | O(1) avg | O(1) avg | O(1) avg |
| 07 | Set | เช็คซ้ำ / membership | – | O(1) avg | O(1) | O(1) |
| 08 | Binary Search Tree | ข้อมูลเรียงลำดับ + ค้นเร็ว | O(log n)† | O(log n)† | O(log n)† | O(log n)† |
| 09 | Heap / Priority Queue | ดึง min/max เร็ว, top-K, scheduler | min O(1) | O(n) | O(log n) | O(log n) |
| 10 | Graph | network, เส้นทาง, dependency | – | BFS/DFS O(V+E) | – | – |
| 11 | Trie | autocomplete, prefix search | – | O(L) | O(L) | O(L) |
| 12 | LRU Cache | cache ที่ไล่ตัวเก่าออก (Map + DLL) | – | O(1) | O(1) | O(1) |

\* เมื่อมี reference ไปที่ node อยู่แล้ว  † กรณี balanced; ถ้าเบี้ยวสุด ๆ = O(n)

รันทั้งหมด: `npm run ds` หรือทีละไฟล์ `node 02-data-structures/02-stack.js`

**วิธีฝึก:** อ่านไฟล์ 1 รอบ → ปิดไฟล์ → เขียน class เองจาก 0 ในไฟล์ใหม่ → รันเทียบผล
