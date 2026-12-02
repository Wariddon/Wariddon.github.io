package agent

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"testing"

	"example.com/llm-practice/llm"
)

// scripted plays back fixed responses and records what it was sent.
type scripted struct {
	replies []*llm.Response
	seen    []llm.Request
}

func (s *scripted) Complete(_ context.Context, req llm.Request) (*llm.Response, error) {
	s.seen = append(s.seen, req)
	if len(s.seen) > len(s.replies) {
		return nil, errors.New("script ran out")
	}
	return s.replies[len(s.seen)-1], nil
}

func toolUse(id, name, input string) *llm.Response {
	return &llm.Response{
		StopReason: "tool_use",
		Content: []llm.Block{
			{Type: "text", Text: "ขอตรวจสอบก่อนนะครับ"},
			{Type: "tool_use", ID: id, Name: name, Input: json.RawMessage(input)},
		},
		Usage: llm.Usage{InputTokens: 100, OutputTokens: 20},
	}
}

func final(text string) *llm.Response {
	return &llm.Response{StopReason: "end_turn", Content: []llm.Block{{Type: "text", Text: text}},
		Usage: llm.Usage{InputTokens: 150, OutputTokens: 30}}
}

func orderTools() map[string]Tool {
	return map[string]Tool{
		"get_order_status": {
			Spec: llm.Tool{Name: "get_order_status", Description: "Look up an order by id",
				InputSchema: json.RawMessage(`{"type":"object","properties":{"order_id":{"type":"string"}},"required":["order_id"]}`)},
			Run: func(_ context.Context, input json.RawMessage) (string, error) {
				var in struct {
					OrderID string `json:"order_id"`
				}
				if err := json.Unmarshal(input, &in); err != nil || in.OrderID == "" {
					return "", fmt.Errorf("order_id is required")
				}
				if in.OrderID == "42" {
					return `{"status":"SHIPPED","tracking":"TH123"}`, nil
				}
				return "", fmt.Errorf("order %s not found", in.OrderID)
			},
		},
		"refund_order": {
			Spec:          llm.Tool{Name: "refund_order", Description: "Refund an order", InputSchema: json.RawMessage(`{"type":"object"}`)},
			NeedsApproval: true,
			Run: func(context.Context, json.RawMessage) (string, error) {
				return "refunded", nil
			},
		},
	}
}

func TestToolResultGoesBackToTheModel(t *testing.T) {
	model := &scripted{replies: []*llm.Response{
		toolUse("tu_1", "get_order_status", `{"order_id":"42"}`),
		final("ออเดอร์ 42 จัดส่งแล้ว เลขพัสดุ TH123"),
	}}
	a := &Agent{Model: model, MaxSteps: 5, MaxTokens: 500, Tools: orderTools()}

	res, err := a.Run(context.Background(), "ออเดอร์ 42 ถึงไหนแล้ว")
	if err != nil {
		t.Fatal(err)
	}
	if res.Steps != 2 || !strings.Contains(res.Text, "TH123") {
		t.Fatalf("got %+v", res)
	}
	if res.Usage != (llm.Usage{InputTokens: 250, OutputTokens: 50}) {
		t.Fatalf("usage must add up across steps: %+v", res.Usage)
	}
	// Second call: user, assistant(tool_use), user(tool_result)
	second := model.seen[1].Messages
	if len(second) != 3 {
		t.Fatalf("transcript %d messages", len(second))
	}
	got := second[2].Content[0]
	if got.Type != "tool_result" || got.ToolUseID != "tu_1" || !strings.Contains(got.Content, "SHIPPED") {
		t.Fatalf("tool_result %+v", got)
	}
}

func TestToolErrorIsReportedNotFatal(t *testing.T) {
	model := &scripted{replies: []*llm.Response{
		toolUse("tu_1", "get_order_status", `{"order_id":"999"}`),
		final("ไม่พบออเดอร์ 999 ครับ"),
	}}
	a := &Agent{Model: model, MaxSteps: 5, Tools: orderTools()}
	if _, err := a.Run(context.Background(), "ออเดอร์ 999"); err != nil {
		t.Fatal(err)
	}
	r := model.seen[1].Messages[2].Content[0]
	if !r.IsError || !strings.Contains(r.Content, "not found") {
		t.Fatalf("%+v", r)
	}
}

func TestRiskyToolNeedsApproval(t *testing.T) {
	model := &scripted{replies: []*llm.Response{
		toolUse("tu_1", "refund_order", `{"order_id":"42"}`),
		final("ต้องให้เจ้าหน้าที่ดำเนินการคืนเงินครับ"),
	}}
	a := &Agent{Model: model, MaxSteps: 5, Tools: orderTools()} // Approve is nil -> deny
	if _, err := a.Run(context.Background(), "คืนเงินออเดอร์ 42"); err != nil {
		t.Fatal(err)
	}
	r := model.seen[1].Messages[2].Content[0]
	if !r.IsError || !strings.Contains(r.Content, "not approved") {
		t.Fatalf("refund ran without approval: %+v", r)
	}
}

func TestStepLimitStopsALoopingModel(t *testing.T) {
	var replies []*llm.Response
	for i := range 10 {
		replies = append(replies, toolUse(fmt.Sprint("tu_", i), "get_order_status", `{"order_id":"42"}`))
	}
	a := &Agent{Model: &scripted{replies: replies}, MaxSteps: 3, Tools: orderTools()}
	res, err := a.Run(context.Background(), "วนไปเรื่อย ๆ")
	if !errors.Is(err, ErrTooManySteps) || res.Steps != 3 {
		t.Fatalf("err=%v steps=%d", err, res.Steps)
	}
}
