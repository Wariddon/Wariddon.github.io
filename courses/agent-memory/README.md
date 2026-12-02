# Agent memory · Rust + Tokio + ScyllaDB

[อ่านบทเรียนภาษาไทยใน Workspace](https://wariddon.github.io/workspace.html?shelf=20#agent-start)

Agent หลายตัวรันเป็น Tokio task แต่ละตัววน loop ตัดสินใจเลือกช่องทางแจ้งเตือน (sms / email / push) แล้วเรียนรู้จากผลลัพธ์ผ่านหน่วยความจำกลางชุดเดียว ซึ่งเป็นได้ทั้ง in-memory และ ScyllaDB

```
agent 1..N  ──load counters──▶  MemoryStore  ◀──record (+1)──  agent 1..N
                                 ├─ InMemoryStore   (default)
                                 └─ ScyllaStore     (--features scylla)
```

## รันแบบไม่ต้องมีฐานข้อมูล

```bash
cd courses/agent-memory
cargo test
cargo run -- 64 200            # 64 agents, 200 decisions each, epsilon-greedy
cargo run -- 64 200 ucb        # UCB1
cargo run --example bandit     # agent เดียว เทียบ policy และ regret
cargo run --example blocking   # ผลของการ block ใน Tokio task
```

## รันกับ ScyllaDB

```bash
docker compose up -d
docker compose exec scylla nodetool status     # รอจนขึ้น UN
cargo run --release --features scylla -- 64 200
docker compose exec scylla cqlsh -e "SELECT * FROM agent_memory.arm_stats;"
```

ใช้ `SCYLLA_URI` ถ้า node ไม่ได้อยู่ที่ `127.0.0.1:9042`

## ไฟล์

| ไฟล์ | เนื้อหา | บทเรียน |
|---|---|---|
| `src/bandit.rs` | ArmStats, epsilon-greedy, UCB1 | บทที่ 2 |
| `src/agent.rs` | decision loop, JoinSet, Semaphore, timeout | บทที่ 3–4 |
| `src/metrics.rs` | p50 / p99 / max | บทที่ 4, 9 |
| `src/store.rs` | trait `MemoryStore` และ in-memory store | บทที่ 1, 6 |
| `src/scylla_store.rs` | prepared statement, consistency, idempotency, counters | บทที่ 7–8 |
| `schema.cql` | Design A / B / C ให้เทียบ | บทที่ 6–7 |
| `examples/blocking.rs` | block กับ `spawn_blocking` | บทที่ 3 |
