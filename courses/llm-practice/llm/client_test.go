package llm

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
	"time"
)

// testClient returns a client pointed at srv whose retries do not really sleep,
// and records every wait it asked for.
func testClient(srv *httptest.Server, waits *[]time.Duration) *Client {
	c := New("test-key")
	c.BaseURL = srv.URL
	c.Sleep = func(ctx context.Context, d time.Duration) error {
		*waits = append(*waits, d)
		return ctx.Err()
	}
	return c
}

const okBody = `{"id":"msg_1","content":[{"type":"text","text":"สวัสดีครับ"}],"stop_reason":"end_turn","usage":{"input_tokens":12,"output_tokens":5}}`

func TestCompleteSendsHeadersAndParsesUsage(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/v1/messages" || r.Header.Get("x-api-key") != "test-key" ||
			r.Header.Get("anthropic-version") != apiVersion {
			t.Errorf("unexpected request %s %v", r.URL.Path, r.Header)
		}
		var req Request
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.MaxTokens != 100 {
			t.Errorf("bad body: %v %+v", err, req)
		}
		fmt.Fprint(w, okBody)
	}))
	defer srv.Close()

	var waits []time.Duration
	resp, err := testClient(srv, &waits).Complete(context.Background(), Request{
		Model: "test-model", MaxTokens: 100, Messages: []Message{UserText("ทักทาย")},
	})
	if err != nil {
		t.Fatal(err)
	}
	if resp.Text() != "สวัสดีครับ" || resp.Usage.InputTokens != 12 || resp.Usage.OutputTokens != 5 {
		t.Fatalf("got %+v", resp)
	}
	if got := resp.Usage.Cost(3, 15); got < 0.000110999 || got > 0.000111001 { // 12×3/1M + 5×15/1M
		t.Fatalf("cost %v", got)
	}
}

func TestRetriesOverloadedThenSucceeds(t *testing.T) {
	var calls atomic.Int32
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch calls.Add(1) {
		case 1:
			w.WriteHeader(529)
			fmt.Fprint(w, `{"type":"error","error":{"type":"overloaded_error","message":"busy"}}`)
		case 2:
			w.Header().Set("retry-after", "3")
			w.WriteHeader(http.StatusTooManyRequests)
			fmt.Fprint(w, `{"type":"error","error":{"type":"rate_limit_error","message":"slow down"}}`)
		default:
			fmt.Fprint(w, okBody)
		}
	}))
	defer srv.Close()

	var waits []time.Duration
	resp, err := testClient(srv, &waits).Complete(context.Background(), Request{MaxTokens: 10})
	if err != nil {
		t.Fatal(err)
	}
	if calls.Load() != 3 || resp.Text() != "สวัสดีครับ" {
		t.Fatalf("calls=%d", calls.Load())
	}
	if len(waits) != 2 || waits[1] < 3*time.Second {
		t.Fatalf("second wait must honour Retry-After: %v", waits)
	}
}

func TestDoesNotRetryBadRequest(t *testing.T) {
	var calls atomic.Int32
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		calls.Add(1)
		w.WriteHeader(http.StatusBadRequest)
		fmt.Fprint(w, `{"type":"error","error":{"type":"invalid_request_error","message":"max_tokens: required"}}`)
	}))
	defer srv.Close()

	var waits []time.Duration
	_, err := testClient(srv, &waits).Complete(context.Background(), Request{})
	var apiErr *APIError
	if !errors.As(err, &apiErr) || apiErr.Kind != "invalid_request_error" || calls.Load() != 1 {
		t.Fatalf("err=%v calls=%d", err, calls.Load())
	}
}

func TestGivesUpAfterMaxAttempts(t *testing.T) {
	var calls atomic.Int32
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		calls.Add(1)
		w.WriteHeader(http.StatusServiceUnavailable)
	}))
	defer srv.Close()

	var waits []time.Duration
	_, err := testClient(srv, &waits).Complete(context.Background(), Request{})
	if err == nil || calls.Load() != 4 || len(waits) != 3 {
		t.Fatalf("err=%v calls=%d waits=%v", err, calls.Load(), waits)
	}
}

func TestBackoffStaysUnderCeiling(t *testing.T) {
	c := New("k")
	c.defaults()
	for attempt := 1; attempt <= 10; attempt++ {
		for range 100 {
			if d := c.backoff(attempt, nil); d < 0 || d > c.MaxBackoff {
				t.Fatalf("attempt %d wait %v", attempt, d)
			}
		}
	}
}

func TestDeadlineStopsTheCall(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		select {
		case <-r.Context().Done():
		case <-time.After(500 * time.Millisecond):
		}
	}))
	defer srv.Close()

	ctx, cancel := context.WithTimeout(context.Background(), 50*time.Millisecond)
	defer cancel()
	var waits []time.Duration
	started := time.Now()
	_, err := testClient(srv, &waits).Complete(ctx, Request{})
	if !errors.Is(err, context.DeadlineExceeded) || time.Since(started) > time.Second || len(waits) != 0 {
		t.Fatalf("err=%v waited=%v retries=%v", err, time.Since(started), waits)
	}
}

func TestStreamCollectsTextAndUsage(t *testing.T) {
	events := []string{
		`event: message_start`, `data: {"type":"message_start","message":{"usage":{"input_tokens":20,"output_tokens":1}}}`, ``,
		`event: content_block_start`, `data: {"type":"content_block_start","index":0,"content_block":{"type":"text","text":""}}`, ``,
		`event: ping`, `data: {"type":"ping"}`, ``,
		`event: content_block_delta`, `data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"สวัส"}}`, ``,
		`event: content_block_delta`, `data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"ดีครับ"}}`, ``,
		`event: content_block_stop`, `data: {"type":"content_block_stop","index":0}`, ``,
		`event: message_delta`, `data: {"type":"message_delta","delta":{"stop_reason":"end_turn"},"usage":{"output_tokens":6}}`, ``,
		`event: message_stop`, `data: {"type":"message_stop"}`, ``,
	}
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var req Request
		_ = json.NewDecoder(r.Body).Decode(&req)
		if !req.Stream {
			t.Error("stream flag not sent")
		}
		w.Header().Set("content-type", "text/event-stream")
		fmt.Fprint(w, strings.Join(events, "\n")+"\n")
	}))
	defer srv.Close()

	var pieces []string
	var waits []time.Duration
	res, err := testClient(srv, &waits).Stream(context.Background(), Request{MaxTokens: 50},
		func(s string) { pieces = append(pieces, s) })
	if err != nil {
		t.Fatal(err)
	}
	if res.Text != "สวัสดีครับ" || len(pieces) != 2 || res.StopReason != "end_turn" ||
		res.Usage != (Usage{InputTokens: 20, OutputTokens: 6}) {
		t.Fatalf("got %+v pieces=%v", res, pieces)
	}
}

func TestStreamCutOffKeepsPartialText(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		fmt.Fprint(w, "data: {\"type\":\"content_block_delta\",\"delta\":{\"type\":\"text_delta\",\"text\":\"ครึ่ง\"}}\n\n")
	}))
	defer srv.Close()

	var waits []time.Duration
	res, err := testClient(srv, &waits).Stream(context.Background(), Request{}, func(string) {})
	if err == nil || res == nil || res.Text != "ครึ่ง" {
		t.Fatalf("err=%v res=%+v", err, res)
	}
}
