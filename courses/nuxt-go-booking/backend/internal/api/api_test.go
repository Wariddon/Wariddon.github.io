package api_test

// integration test: ยิง HTTP จริงเข้า handler ที่ต่อ PostgreSQL จริง
// ต้องมีฐานข้อมูล:  $env:TEST_DATABASE_URL = "postgres://bookroom:bookroom-dev@127.0.0.1:55433/bookroom?sslmode=disable"
// test สร้างฐานข้อมูลใหม่ชื่อสุ่มของตัวเอง แล้วลบทิ้งตอนจบ ข้อมูลเดิมไม่ถูกแตะ

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/http/cookiejar"
	"net/http/httptest"
	"net/url"
	"os"
	"sync"
	"testing"
	"time"

	"github.com/jackc/pgx/v5"

	"example.com/bookroom/internal/api"
	"example.com/bookroom/internal/auth"
	"example.com/bookroom/internal/booking"
	"example.com/bookroom/internal/config"
	"example.com/bookroom/internal/store"
)

// นาฬิกาของ test: จันทร์ 1 มี.ค. 2027 07:00 เวลาไทย ทุกครั้งที่รันได้ผลเหมือนเดิม
var testNow = time.Date(2027, 3, 1, 7, 0, 0, 0, booking.Bangkok)

// bcrypt cost ต่ำสุดใน test เท่านั้น ไม่อย่างนั้นสมัคร 21 คนใช้เวลาเป็นนาที
func init() { auth.Cost = 4 }

type testEnv struct {
	ts    *httptest.Server
	dbURL string
}

func newTestServer(t *testing.T) testEnv {
	t.Helper()
	base := os.Getenv("TEST_DATABASE_URL")
	if base == "" {
		t.Skip("TEST_DATABASE_URL not set")
	}
	ctx := context.Background()
	admin, err := pgx.Connect(ctx, base)
	if err != nil {
		t.Fatal(err)
	}
	name := fmt.Sprintf("bookroom_test_%d", time.Now().UnixNano())
	if _, err := admin.Exec(ctx, "CREATE DATABASE "+name); err != nil {
		t.Fatal(err)
	}
	u, _ := url.Parse(base)
	u.Path = "/" + name

	st, err := store.Open(ctx, u.String())
	if err != nil {
		t.Fatal(err)
	}
	log := slog.New(slog.NewTextHandler(io.Discard, nil))
	if err := st.Migrate(ctx, log); err != nil {
		t.Fatal(err)
	}
	srv := api.New(st, config.Config{SessionTTL: time.Hour}, log)
	srv.SetClock(func() time.Time { return testNow })
	ts := httptest.NewServer(srv.Routes())

	t.Cleanup(func() {
		ts.Close()
		st.Close()
		admin.Exec(ctx, "DROP DATABASE "+name+" WITH (FORCE)")
		admin.Close(ctx)
	})
	return testEnv{ts: ts, dbURL: u.String()}
}

type client struct {
	t    *testing.T
	base string
	http *http.Client
}

func newClient(t *testing.T, env testEnv) *client {
	jar, _ := cookiejar.New(nil)
	return &client{t: t, base: env.ts.URL, http: &http.Client{Jar: jar}}
}

func (c *client) do(method, path string, body any) (int, map[string]any) {
	c.t.Helper()
	var r io.Reader
	if body != nil {
		b, _ := json.Marshal(body)
		r = bytes.NewReader(b)
	}
	req, _ := http.NewRequest(method, c.base+path, r)
	req.Header.Set("Content-Type", "application/json")
	res, err := c.http.Do(req)
	if err != nil {
		c.t.Fatal(err)
	}
	defer res.Body.Close()
	var out map[string]any
	json.NewDecoder(res.Body).Decode(&out)
	return res.StatusCode, out
}

func (c *client) signup(email string) {
	c.t.Helper()
	if s, out := c.do("POST", "/api/auth/register", map[string]string{"email": email, "name": "ผู้ทดสอบ", "password": "password-123"}); s != 201 {
		c.t.Fatalf("register %s: %d %v", email, s, out)
	}
	if s, _ := c.do("POST", "/api/auth/login", map[string]string{"email": email, "password": "password-123"}); s != 200 {
		c.t.Fatalf("login %s: %d", email, s)
	}
}

func slot(hour, minute, mins int) map[string]any {
	start := time.Date(2027, 3, 1, hour, minute, 0, 0, booking.Bangkok)
	return map[string]any{"roomId": 1, "title": "ประชุมทดสอบ", "start": start, "end": start.Add(time.Duration(mins) * time.Minute)}
}

func TestBookingFlow(t *testing.T) {
	env := newTestServer(t)
	alice := newClient(t, env)

	if s, _ := alice.do("GET", "/api/rooms", nil); s != 401 {
		t.Fatalf("rooms without login = %d, want 401", s)
	}
	alice.signup("alice@test.local")
	createRoom(t, env, alice)

	if s, out := alice.do("POST", "/api/bookings", slot(9, 0, 60)); s != 201 {
		t.Fatalf("book = %d %v", s, out)
	}
	if s, out := alice.do("POST", "/api/bookings", slot(9, 30, 60)); s != 409 || out["error"].(map[string]any)["code"] != "slot_taken" {
		t.Fatalf("overlap = %d %v, want 409 slot_taken", s, out)
	}
	if s, _ := alice.do("POST", "/api/bookings", slot(10, 0, 30)); s != 201 {
		t.Fatalf("adjacent slot (10:00 right after 09:00-10:00) = %d, want 201", s)
	}
	if s, out := alice.do("POST", "/api/bookings", slot(21, 0, 30)); s != 422 {
		t.Fatalf("after hours = %d %v, want 422", s, out)
	}
}

// หัวใจของ test ชุดนี้: 20 คนกดจองช่องเดียวกันพร้อมกัน ต้องสำเร็จแค่คนเดียว
func TestConcurrentBookingsOnlyOneWins(t *testing.T) {
	env := newTestServer(t)
	owner := newClient(t, env)
	owner.signup("owner@test.local")
	createRoom(t, env, owner)

	const n = 20
	clients := make([]*client, n)
	for i := range clients {
		clients[i] = newClient(t, env)
		clients[i].signup(fmt.Sprintf("user%d@test.local", i))
	}

	var wg sync.WaitGroup
	results := make(chan int, n)
	start := make(chan struct{})
	for _, c := range clients {
		wg.Add(1)
		go func(c *client) {
			defer wg.Done()
			<-start // รอสัญญาณ ให้ทุก goroutine ยิงพร้อมกันที่สุด
			s, _ := c.do("POST", "/api/bookings", slot(14, 0, 60))
			results <- s
		}(c)
	}
	close(start)
	wg.Wait()
	close(results)

	count := map[int]int{}
	for s := range results {
		count[s]++
	}
	if count[201] != 1 || count[409] != n-1 {
		t.Fatalf("want 1×201 and %d×409, got %v", n-1, count)
	}
	t.Logf("20 concurrent requests → %v", count)
}

// createRoom: ผู้ใช้ทั่วไปสร้างห้องต้องได้ 403 จากนั้นตั้งให้เป็น admin ผ่าน SQL แล้วสร้างห้อง id=1
func createRoom(t *testing.T, env testEnv, c *client) {
	t.Helper()
	if s, _ := c.do("POST", "/api/rooms", map[string]any{"name": "ห้องทดสอบ", "floor": "1", "capacity": 4}); s != 403 {
		t.Fatalf("normal user create room = %d, want 403", s)
	}
	conn, err := pgx.Connect(context.Background(), env.dbURL)
	if err != nil {
		t.Fatal(err)
	}
	defer conn.Close(context.Background())
	if _, err := conn.Exec(context.Background(), "UPDATE users SET role = 'admin'"); err != nil {
		t.Fatal(err)
	}
	if s, out := c.do("POST", "/api/rooms", map[string]any{"name": "ห้องทดสอบ", "floor": "1", "capacity": 4}); s != 201 {
		t.Fatalf("admin create room = %d %v", s, out)
	}
}
