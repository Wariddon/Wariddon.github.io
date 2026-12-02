package structured

import (
	"context"
	"strings"
	"testing"

	"example.com/llm-practice/llm"
)

func TestParseIntent(t *testing.T) {
	cases := []struct {
		name, in, wantErr string
	}{
		{"valid", `{"intent":"order_status","order_id":"42","confidence":0.93}`, ""},
		{"fenced", "```json\n{\"intent\":\"other\",\"order_id\":null,\"confidence\":0.6}\n```", ""},
		{"bad enum", `{"intent":"cancel","order_id":"42","confidence":0.9}`, "not one of"},
		{"unknown field", `{"intent":"other","order_id":null,"confidence":0.5,"reason":"x"}`, "unknown field"},
		{"missing order", `{"intent":"refund","order_id":null,"confidence":0.8}`, "needs order_id"},
		{"confidence range", `{"intent":"other","order_id":null,"confidence":7}`, "between 0 and 1"},
		{"prose", `Sure! The intent is refund.`, "not valid JSON"},
		{"two objects", `{"intent":"other","order_id":null,"confidence":0.5} {}`, "extra content"},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			_, err := ParseIntent(c.in)
			if c.wantErr == "" && err != nil {
				t.Fatalf("unexpected error %v", err)
			}
			if c.wantErr != "" && (err == nil || !strings.Contains(err.Error(), c.wantErr)) {
				t.Fatalf("want error containing %q, got %v", c.wantErr, err)
			}
		})
	}
}

type replay struct {
	outputs []string
	seen    []llm.Request
}

func (r *replay) Complete(_ context.Context, req llm.Request) (*llm.Response, error) {
	r.seen = append(r.seen, req)
	text := r.outputs[len(r.seen)-1]
	return &llm.Response{StopReason: "end_turn", Content: []llm.Block{{Type: "text", Text: text}}}, nil
}

func TestClassifyRepairsWithTheValidationError(t *testing.T) {
	m := &replay{outputs: []string{
		`{"intent":"cancel_order","order_id":"42","confidence":0.9}`,
		`{"intent":"refund","order_id":"42","confidence":0.9}`,
	}}
	got, err := Classify(context.Background(), m, "test-model", "ขอคืนเงินออเดอร์ 42", 3)
	if err != nil {
		t.Fatal(err)
	}
	if got.Intent != "refund" || *got.OrderID != "42" || len(m.seen) != 2 {
		t.Fatalf("got %+v after %d calls", got, len(m.seen))
	}
	feedback := m.seen[1].Messages[2].Content[0].Text
	if !strings.Contains(feedback, `"cancel_order" is not one of`) {
		t.Fatalf("model must see the exact problem, got %q", feedback)
	}
	if *m.seen[0].Temperature != 0 {
		t.Fatal("classification should use temperature 0")
	}
}

func TestClassifyGivesUp(t *testing.T) {
	m := &replay{outputs: []string{"nope", "still nope"}}
	if _, err := Classify(context.Background(), m, "m", "hi", 2); err == nil {
		t.Fatal("expected error")
	}
}
