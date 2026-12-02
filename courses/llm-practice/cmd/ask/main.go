// Ask a real model one question and stream the answer.
//
//	export ANTHROPIC_API_KEY=...        # never commit this
//	export LLM_MODEL=claude-sonnet-5-5  # any model id your account can use
//	go run ./cmd/ask "อธิบาย KV cache สั้น ๆ"
//
// Prints the answer as it streams, then time to first token, total time,
// token usage and an estimated cost when prices are set in env:
//
//	export PRICE_IN_PER_MTOK=3 PRICE_OUT_PER_MTOK=15
package main

import (
	"context"
	"fmt"
	"os"
	"os/signal"
	"strconv"
	"strings"
	"time"

	"example.com/llm-practice/guard"
	"example.com/llm-practice/llm"
)

func main() {
	key := os.Getenv("ANTHROPIC_API_KEY")
	model := os.Getenv("LLM_MODEL")
	if key == "" || model == "" || len(os.Args) < 2 {
		fmt.Fprintln(os.Stderr, "set ANTHROPIC_API_KEY and LLM_MODEL, then: go run ./cmd/ask \"question\"")
		os.Exit(2)
	}
	question, found := guard.MaskPII(strings.Join(os.Args[1:], " "))
	if len(found) > 0 {
		fmt.Fprintf(os.Stderr, "masked before sending: %v\n", found)
	}

	// Ctrl+C cancels the request; 60s is the hard deadline for the whole call.
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt)
	defer stop()
	ctx, cancel := context.WithTimeout(ctx, 60*time.Second)
	defer cancel()

	client := llm.New(key)
	started := time.Now()
	res, err := client.Stream(ctx, llm.Request{
		Model:     model,
		MaxTokens: 1024,
		System:    "Answer in Thai, concisely, for a backend developer.",
		Messages:  []llm.Message{llm.UserText(question)},
	}, func(piece string) { fmt.Print(piece) })
	fmt.Println()
	if err != nil {
		fmt.Fprintln(os.Stderr, "error:", err)
		os.Exit(1)
	}

	fmt.Fprintf(os.Stderr, "\nstop=%s ttft=%v total=%v in=%d out=%d",
		res.StopReason, res.TimeToFirstToken.Round(time.Millisecond), time.Since(started).Round(time.Millisecond),
		res.Usage.InputTokens, res.Usage.OutputTokens)
	in, errIn := strconv.ParseFloat(os.Getenv("PRICE_IN_PER_MTOK"), 64)
	out, errOut := strconv.ParseFloat(os.Getenv("PRICE_OUT_PER_MTOK"), 64)
	if errIn == nil && errOut == nil {
		fmt.Fprintf(os.Stderr, " cost≈$%.5f", res.Usage.Cost(in, out))
	}
	fmt.Fprintln(os.Stderr)
}
