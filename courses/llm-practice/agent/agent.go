// Package agent runs the tool-use loop that turns an LLM into an "agent":
//
//	ask model -> model asks for a tool -> your code runs it -> send result back -> repeat
//
// The model never executes anything. It only writes a request ("tool_use");
// this package decides whether to run it, with what limits, and what to send back.
package agent

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"time"

	"example.com/llm-practice/llm"
)

// Model is the part of llm.Client the loop needs. Tests pass a scripted fake.
type Model interface {
	Complete(ctx context.Context, req llm.Request) (*llm.Response, error)
}

type Tool struct {
	Spec llm.Tool
	Run  func(ctx context.Context, input json.RawMessage) (string, error)
	// NeedsApproval marks tools with side effects (refunds, sending messages,
	// writing data). They run only if Approve says yes.
	NeedsApproval bool
}

type Agent struct {
	Model     Model
	ModelName string
	System    string
	MaxTokens int
	Tools     map[string]Tool
	// MaxSteps bounds model calls per question. Without it a confused model
	// can loop on tools forever and spend money doing it.
	MaxSteps    int
	ToolTimeout time.Duration
	// Approve is asked before a NeedsApproval tool runs. nil means "deny".
	Approve func(ctx context.Context, tool string, input json.RawMessage) bool
}

type Result struct {
	Text      string
	Steps     int
	ToolCalls []string
	Usage     llm.Usage
	// Transcript is the short-term memory: every message of this run.
	Transcript []llm.Message
}

var ErrTooManySteps = errors.New("agent stopped: step limit reached")

func (a *Agent) Run(ctx context.Context, question string) (*Result, error) {
	res := &Result{Transcript: []llm.Message{llm.UserText(question)}}
	specs := make([]llm.Tool, 0, len(a.Tools))
	for _, t := range a.Tools {
		specs = append(specs, t.Spec)
	}

	for res.Steps < a.MaxSteps {
		res.Steps++
		resp, err := a.Model.Complete(ctx, llm.Request{
			Model: a.ModelName, MaxTokens: a.MaxTokens, System: a.System,
			Messages: res.Transcript, Tools: specs,
		})
		if err != nil {
			return res, fmt.Errorf("step %d: %w", res.Steps, err)
		}
		res.Usage.InputTokens += resp.Usage.InputTokens
		res.Usage.OutputTokens += resp.Usage.OutputTokens
		// The assistant turn must go back exactly as received, tool_use blocks included.
		res.Transcript = append(res.Transcript, llm.Message{Role: "assistant", Content: resp.Content})

		if resp.StopReason != "tool_use" {
			res.Text = resp.Text()
			return res, nil
		}

		var results []llm.Block
		for _, block := range resp.Content {
			if block.Type != "tool_use" {
				continue
			}
			res.ToolCalls = append(res.ToolCalls, block.Name)
			out, err := a.runTool(ctx, block)
			result := llm.Block{Type: "tool_result", ToolUseID: block.ID, Content: out}
			if err != nil {
				// Tell the model what went wrong so it can recover or explain,
				// instead of failing the whole request.
				result.Content, result.IsError = err.Error(), true
			}
			results = append(results, result)
		}
		res.Transcript = append(res.Transcript, llm.Message{Role: "user", Content: results})
	}
	return res, ErrTooManySteps
}

func (a *Agent) runTool(ctx context.Context, call llm.Block) (string, error) {
	tool, ok := a.Tools[call.Name]
	if !ok {
		return "", fmt.Errorf("unknown tool %q", call.Name)
	}
	if tool.NeedsApproval && (a.Approve == nil || !a.Approve(ctx, call.Name, call.Input)) {
		return "", fmt.Errorf("tool %q was not approved; tell the user a staff member must do this", call.Name)
	}
	if a.ToolTimeout > 0 {
		var cancel context.CancelFunc
		ctx, cancel = context.WithTimeout(ctx, a.ToolTimeout)
		defer cancel()
	}
	return tool.Run(ctx, call.Input)
}
