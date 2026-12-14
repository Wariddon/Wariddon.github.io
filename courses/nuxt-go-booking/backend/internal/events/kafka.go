package events

import (
	"crypto/tls"
	"errors"
	"fmt"
	"os"
	"strconv"
	"strings"

	"github.com/twmb/franz-go/pkg/kgo"
	"github.com/twmb/franz-go/pkg/sasl/plain"
	"github.com/twmb/franz-go/pkg/sasl/scram"
)

// KafkaOptions อ่านการต่อ Kafka จาก env ให้โค้ดชุดเดียวใช้ได้ทั้งบนเครื่อง, Strimzi, MSK และ Event Hubs
//
//	KAFKA_BROKERS        host:port คั่นด้วยจุลภาค (จำเป็น)
//	KAFKA_TLS            true เมื่อ broker บังคับ TLS (MSK, Event Hubs)
//	KAFKA_SASL_MECHANISM ว่าง | PLAIN | SCRAM-SHA-512
//	KAFKA_USERNAME / KAFKA_PASSWORD
func KafkaOptions(clientID string) ([]kgo.Opt, error) {
	brokers := strings.Split(os.Getenv("KAFKA_BROKERS"), ",")
	if brokers[0] == "" {
		return nil, errors.New("KAFKA_BROKERS is required")
	}
	opts := []kgo.Opt{kgo.SeedBrokers(brokers...), kgo.ClientID(clientID)}

	// KAFKA_LOG_LEVEL=info|debug แสดง log ภายในของ franz-go (join group, rebalance, commit) ไว้ไล่ปัญหา
	switch os.Getenv("KAFKA_LOG_LEVEL") {
	case "info":
		opts = append(opts, kgo.WithLogger(kgo.BasicLogger(os.Stderr, kgo.LogLevelInfo, nil)))
	case "debug":
		opts = append(opts, kgo.WithLogger(kgo.BasicLogger(os.Stderr, kgo.LogLevelDebug, nil)))
	}

	if v := os.Getenv("KAFKA_TLS"); v != "" {
		on, err := strconv.ParseBool(v)
		if err != nil {
			return nil, errors.New("KAFKA_TLS must be true or false")
		}
		if on {
			opts = append(opts, kgo.DialTLSConfig(&tls.Config{MinVersion: tls.VersionTLS12}))
		}
	}
	user, pass := os.Getenv("KAFKA_USERNAME"), os.Getenv("KAFKA_PASSWORD")
	switch m := os.Getenv("KAFKA_SASL_MECHANISM"); m {
	case "":
	case "PLAIN":
		opts = append(opts, kgo.SASL(plain.Auth{User: user, Pass: pass}.AsMechanism()))
	case "SCRAM-SHA-512":
		opts = append(opts, kgo.SASL(scram.Auth{User: user, Pass: pass}.AsSha512Mechanism()))
	default:
		return nil, fmt.Errorf("KAFKA_SASL_MECHANISM %q not supported", m)
	}
	return opts, nil
}
