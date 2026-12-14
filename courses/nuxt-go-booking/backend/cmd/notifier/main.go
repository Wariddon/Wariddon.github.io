// notifier เป็น consumer ใน consumer group "bookroom-notifier":
// อ่าน event การจอง แล้วสร้างการแจ้งเตือนให้เจ้าของการจอง
//
//	DATABASE_URL=... KAFKA_BROKERS=localhost:9092 go run ./cmd/notifier
package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"os"
	"os/signal"
	"syscall"
	"time"

	"example.com/bookroom/internal/booking"
	"example.com/bookroom/internal/events"
	"example.com/bookroom/internal/store"
	"github.com/twmb/franz-go/pkg/kgo"
)

const group = "bookroom-notifier"

// errPoison = ข้อความที่ทำซ้ำกี่รอบก็ไม่สำเร็จ (JSON เสีย, ข้อมูลไม่ครบ): ส่งไป DLQ แล้วไปต่อ
var errPoison = errors.New("poison message")

func main() {
	log := slog.New(slog.NewTextHandler(os.Stdout, nil))
	if err := run(log); err != nil {
		log.Error("fatal", "err", err)
		os.Exit(1)
	}
}

func run(log *slog.Logger) error {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	st, err := store.Open(ctx, os.Getenv("DATABASE_URL"))
	if err != nil {
		return err
	}
	defer st.Close()

	opts, err := events.KafkaOptions(group)
	if err != nil {
		return err
	}
	opts = append(opts,
		kgo.ConsumerGroup(group),
		kgo.ConsumeTopics(store.BookingsTopic),
		// group ใหม่ที่ยังไม่มี offset: เริ่มอ่านจากข้อความแรกที่ยังเก็บอยู่
		kgo.ConsumeResetOffset(kgo.NewOffset().AtStart()),
		// commit เองหลังบันทึกลงฐานข้อมูลแล้วเท่านั้น (at-least-once)
		kgo.DisableAutoCommit(),
		// ไม่ให้ rebalance แทรกระหว่างประมวลผลชุดที่ poll มา: กัน partition ถูกย้ายไปก่อน commit
		kgo.BlockRebalanceOnPoll(),
		kgo.OnPartitionsAssigned(func(_ context.Context, _ *kgo.Client, m map[string][]int32) {
			log.Info("partitions assigned", "partitions", m[store.BookingsTopic])
		}),
		kgo.OnPartitionsRevoked(func(_ context.Context, _ *kgo.Client, m map[string][]int32) {
			log.Info("partitions revoked", "partitions", m[store.BookingsTopic])
		}),
	)
	cl, err := kgo.NewClient(opts...)
	if err != nil {
		return err
	}
	defer cl.Close() // ออกจาก group ทันที: partition ถูกแบ่งให้ตัวอื่นโดยไม่ต้องรอ timeout
	log.Info("notifier started", "group", group)

	for {
		fetches := cl.PollFetches(ctx)
		if ctx.Err() != nil || fetches.IsClientClosed() {
			// ต้องปลดล็อก rebalance ก่อน Close: Close ต้องคืน partition (revoke) แล้วออกจาก group
			// ถ้าลืม Close จะค้างจนโดน SIGKILL และ group ต้องรอ session timeout (45 วินาที) กว่าจะแบ่งงานใหม่
			cl.AllowRebalance()
			log.Info("notifier stopped")
			return nil
		}
		fetches.EachError(func(t string, p int32, err error) {
			log.Warn("fetch error", "topic", t, "partition", p, "err", err)
		})

		var done []*kgo.Record
		fetches.EachRecord(func(r *kgo.Record) {
			if ctx.Err() != nil {
				return
			}
			handleWithRetry(ctx, log, st, cl, r)
			if ctx.Err() == nil {
				done = append(done, r)
			}
		})
		if len(done) > 0 {
			// commit offset ถัดจาก record สุดท้ายของแต่ละ partition: รอบหน้าเริ่มอ่านต่อจากนี้
			if err := cl.CommitRecords(context.Background(), done...); err != nil {
				log.Warn("commit failed (records will be redelivered)", "err", err)
			}
		}
		cl.AllowRebalance()
	}
}

// handleWithRetry ลองใหม่เมื่อเป็นปัญหาชั่วคราว (ฐานข้อมูลล่ม) แบบรอนานขึ้นเรื่อย ๆ
// ไม่ข้ามไปข้อความถัดไป: ถ้าข้าม ข้อความนี้จะหายเพราะ offset ถัดไปถูก commit
func handleWithRetry(ctx context.Context, log *slog.Logger, st *store.Store, cl *kgo.Client, r *kgo.Record) {
	wait := 500 * time.Millisecond
	for {
		err := handle(ctx, log, st, r)
		if err == nil {
			return
		}
		if errors.Is(err, errPoison) {
			sendToDLQ(ctx, log, cl, r, err)
			return
		}
		log.Warn("handle failed, retrying", "partition", r.Partition, "offset", r.Offset, "err", err, "wait", wait)
		select {
		case <-ctx.Done():
			return
		case <-time.After(wait):
		}
		wait = min(wait*2, 30*time.Second)
	}
}

func handle(ctx context.Context, log *slog.Logger, st *store.Store, r *kgo.Record) error {
	var ev events.Event
	if err := json.Unmarshal(r.Value, &ev); err != nil || ev.ID == "" {
		return fmt.Errorf("%w: bad envelope: %v", errPoison, err)
	}
	if ev.Version != 1 || (ev.Type != events.BookingCreated && ev.Type != events.BookingCancelled) {
		// event ที่ consumer นี้ไม่รู้จัก: ข้ามอย่างตั้งใจ (producer อาจเพิ่ม type ใหม่ก่อน consumer อัปเดต)
		log.Info("skip unknown event", "type", ev.Type, "version", ev.Version)
		return nil
	}
	var b events.Booking
	if err := json.Unmarshal(ev.Data, &b); err != nil || b.UserID == 0 {
		return fmt.Errorf("%w: bad booking data: %v", errPoison, err)
	}

	when := b.Start.In(booking.Bangkok).Format("2 Jan 15:04") + "–" + b.End.In(booking.Bangkok).Format("15:04")
	msg := fmt.Sprintf("จองห้อง %s %s แล้ว: %s", b.RoomName, when, b.Title)
	if ev.Type == events.BookingCancelled {
		msg = fmt.Sprintf("ยกเลิกการจองห้อง %s %s แล้ว: %s", b.RoomName, when, b.Title)
	}
	dup, err := st.RecordNotification(ctx, group, ev.ID, b.UserID, msg)
	if err != nil {
		return err
	}
	log.Info("notified", "type", ev.Type, "event", ev.ID[:8], "partition", r.Partition, "offset", r.Offset, "duplicate", dup)
	return nil
}

// sendToDLQ ส่งข้อความที่เสียไป topic .dlq พร้อมเหตุผล ให้คนมาตรวจทีหลัง โดยไม่ขวาง partition
func sendToDLQ(ctx context.Context, log *slog.Logger, cl *kgo.Client, r *kgo.Record, cause error) {
	dlq := &kgo.Record{
		Topic: r.Topic + ".dlq",
		Key:   r.Key,
		Value: r.Value,
		Headers: append(r.Headers,
			kgo.RecordHeader{Key: "dlq-error", Value: []byte(cause.Error())},
			kgo.RecordHeader{Key: "dlq-source", Value: []byte(fmt.Sprintf("%s/%d/%d", r.Topic, r.Partition, r.Offset))},
		),
	}
	for ctx.Err() == nil {
		if err := cl.ProduceSync(ctx, dlq).FirstErr(); err != nil {
			log.Warn("dlq produce failed, retrying", "err", err)
			time.Sleep(time.Second)
			continue
		}
		log.Warn("sent to dlq", "partition", r.Partition, "offset", r.Offset, "err", cause)
		return
	}
}
