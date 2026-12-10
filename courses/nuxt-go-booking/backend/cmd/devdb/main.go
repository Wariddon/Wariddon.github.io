// devdb เปิด PostgreSQL ตัวจริงบนเครื่องโดยไม่ต้องมี Docker (สำหรับพัฒนาเท่านั้น)
// ครั้งแรกจะดาวน์โหลด binary ของ PostgreSQL มาเก็บไว้ใน cache แล้วใช้ซ้ำ
//
//	go run ./cmd/devdb          # กด Ctrl+C เพื่อปิด
//
// ใน production ใช้ PostgreSQL จริง (managed service หรือเครื่องของตัวเอง) แทน
package main

import (
	"fmt"
	"log"
	"os"
	"os/signal"
	"path/filepath"
	"strconv"

	embeddedpostgres "github.com/fergusstrange/embedded-postgres"
)

func main() {
	port := uint32(55433)
	if p, err := strconv.Atoi(os.Getenv("DEVDB_PORT")); err == nil {
		port = uint32(p)
	}
	dataDir, _ := filepath.Abs(envOr("DEVDB_DIR", ".devdb"))
	if err := os.MkdirAll(dataDir, 0o755); err != nil {
		log.Fatal(err)
	}

	db := embeddedpostgres.NewDatabase(embeddedpostgres.DefaultConfig().
		Version(embeddedpostgres.V16).
		Port(port).
		Database("bookroom").
		Username("bookroom").
		Password("bookroom-dev").
		DataPath(filepath.Join(dataDir, "data")).
		RuntimePath(filepath.Join(dataDir, "runtime")).
		Logger(nil))
	if err := db.Start(); err != nil {
		log.Fatalf("start postgres: %v", err)
	}
	fmt.Printf("PostgreSQL 16 พร้อมใช้\nDATABASE_URL=postgres://bookroom:bookroom-dev@127.0.0.1:%d/bookroom?sslmode=disable\n", port)

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, os.Interrupt)
	<-stop
	if err := db.Stop(); err != nil {
		log.Fatalf("stop postgres: %v", err)
	}
	fmt.Println("ปิด PostgreSQL แล้ว")
}

func envOr(key, def string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return def
}
