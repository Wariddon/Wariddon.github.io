// relay อ่าน event จากตาราง outbox แล้วส่งเข้า Kafka (transactional outbox pattern)
//
//	DATABASE_URL=... KAFKA_BROKERS=localhost:9092 go run ./cmd/relay
package main

import (
	"context"
	"log/slog"
	"os"
	"os/signal"
	"syscall"
	"time"

	"example.com/bookroom/internal/events"
	"example.com/bookroom/internal/store"
	"github.com/twmb/franz-go/pkg/kgo"
)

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

	opts, err := events.KafkaOptions("bookroom-relay")
	if err != nil {
		return err
	}
	// ค่าเริ่มต้นของ franz-go: idempotent producer + acks=all
	// broker จำเลขลำดับของ producer ได้ ส่งซ้ำเพราะ retry ก็ไม่เกิดข้อความซ้ำใน partition
	opts = append(opts, kgo.ProduceRequestTimeout(10*time.Second), kgo.RecordDeliveryTimeout(30*time.Second))
	cl, err := kgo.NewClient(opts...)
	if err != nil {
		return err
	}
	defer cl.Close()
	log.Info("relay started")

	publish := func(ctx context.Context, evs []store.OutboxEvent) error {
		recs := make([]*kgo.Record, len(evs))
		for i, e := range evs {
			value, err := jsonEvent(e)
			if err != nil {
				return err
			}
			recs[i] = &kgo.Record{
				Topic: e.Topic,
				Key:   []byte(e.Key),
				Value: value,
				Headers: []kgo.RecordHeader{
					{Key: "event-type", Value: []byte(e.Type)},
					{Key: "event-id", Value: []byte(e.EventID)},
				},
			}
		}
		// ProduceSync รอจน broker ยืนยันทุก record (acks=all) หรือคืน error ตัวแรก
		return cl.ProduceSync(ctx, recs...).FirstErr()
	}

	idle := time.NewTicker(500 * time.Millisecond)
	defer idle.Stop()
	for {
		n, err := st.PublishOutbox(ctx, 100, publish)
		switch {
		case ctx.Err() != nil:
			log.Info("relay stopped")
			return nil
		case err != nil:
			log.Warn("publish failed, will retry", "err", err)
		case n > 0:
			log.Info("published", "count", n)
			continue // อาจยังมีค้างอีก: วนต่อทันที
		}
		select {
		case <-ctx.Done():
		case <-idle.C:
		}
	}
}
