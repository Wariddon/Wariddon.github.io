// Package llm is a small, dependency-free client for the Anthropic Messages API,
// written to show what a production backend must handle around an LLM call:
// deadlines, retries with backoff, Retry-After, streaming, token usage and tool use.
//
// Point BaseURL at an httptest server in tests; nothing here needs a real key.
package llm

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math/rand/v2"
	"net/http"
	"strconv"
	"time"
)

const apiVersion = "2023-06-01"

// ---- Request and response shapes -------------------------------------------

type Request struct {
	Model       string    `json:"model"`
	MaxTokens   int       `json:"max_tokens"`
	System      string    `json:"system,omitempty"`
	Messages    []Message `json:"messages"`
	Temperature *float64  `json:"temperature,omitempty"`
	Tools       []Tool    `json:"tools,omitempty"`
	Stream      bool      `json:"stream,omitempty"`
}

type Message struct {
	Role    string  `json:"role"` // "user" or "assistant"
	Content []Block `json:"content"`
}

// Block is one piece of message content. Which fields are set depends on Type:
//
//	text        Text
//	tool_use    ID, Name, Input       (from the model: "please call this tool")
//	tool_result ToolUseID, Content    (from you: "here is what the tool returned")
type Block struct {
	Type      string          `json:"type"`
	Text      string          `json:"text,omitempty"`
	ID        string          `json:"id,omitempty"`
	Name      string          `json:"name,omitempty"`
	Input     json.RawMessage `json:"input,omitempty"`
	ToolUseID string          `json:"tool_use_id,omitempty"`
	Content   string          `json:"content,omitempty"`
	IsError   bool            `json:"is_error,omitempty"`
}

type Tool struct {
	Name        string          `json:"name"`
	Description string          `json:"description"`
	InputSchema json.RawMessage `json:"input_schema"`
}

type Usage struct {
	InputTokens  int `json:"input_tokens"`
	OutputTokens int `json:"output_tokens"`
}

// Cost returns the price of this call given prices per million tokens.
// Prices change; keep them in config, not in code.
func (u Usage) Cost(inputPerMTok, outputPerMTok float64) float64 {
	return float64(u.InputTokens)/1e6*inputPerMTok + float64(u.OutputTokens)/1e6*outputPerMTok
}

type Response struct {
	ID         string  `json:"id"`
	Content    []Block `json:"content"`
	StopReason string  `json:"stop_reason"` // end_turn, max_tokens, tool_use, ...
	Usage      Usage   `json:"usage"`
}

// Text joins every text block.
func (r *Response) Text() string {
	var b bytes.Buffer
	for _, c := range r.Content {
		if c.Type == "text" {
			b.WriteString(c.Text)
		}
	}
	return b.String()
}

func UserText(text string) Message {
	return Message{Role: "user", Content: []Block{{Type: "text", Text: text}}}
}

// ---- Errors ----------------------------------------------------------------

// APIError is a non-2xx answer from the API.
type APIError struct {
	Status     int
	Kind       string // e.g. rate_limit_error, overloaded_error, invalid_request_error
	Message    string
	RetryAfter time.Duration
}

func (e *APIError) Error() string {
	return fmt.Sprintf("llm api %d %s: %s", e.Status, e.Kind, e.Message)
}

// Retryable reports whether sending the same request again may succeed.
// 400/401/403/404 will fail the same way every time: fix the request instead.
func (e *APIError) Retryable() bool {
	switch e.Status {
	case http.StatusTooManyRequests, http.StatusInternalServerError,
		http.StatusBadGateway, http.StatusServiceUnavailable, 529:
		return true
	}
	return false
}

// ---- Client ----------------------------------------------------------------

type Client struct {
	BaseURL     string // https://api.anthropic.com
	APIKey      string
	HTTP        *http.Client
	MaxAttempts int           // total tries including the first, default 4
	BaseBackoff time.Duration // default 500ms, doubles each retry
	MaxBackoff  time.Duration // default 8s

	// Sleep waits between retries. Tests replace it to run instantly.
	Sleep func(ctx context.Context, d time.Duration) error
}

func New(apiKey string) *Client {
	return &Client{BaseURL: "https://api.anthropic.com", APIKey: apiKey}
}

func (c *Client) defaults() {
	if c.HTTP == nil {
		// No Timeout here on purpose: deadlines come from ctx, so a streaming
		// answer is not cut off at an arbitrary fixed time.
		c.HTTP = &http.Client{}
	}
	if c.MaxAttempts == 0 {
		c.MaxAttempts = 4
	}
	if c.BaseBackoff == 0 {
		c.BaseBackoff = 500 * time.Millisecond
	}
	if c.MaxBackoff == 0 {
		c.MaxBackoff = 8 * time.Second
	}
	if c.Sleep == nil {
		c.Sleep = sleepCtx
	}
}

// Complete sends one non-streaming request, retrying transient failures.
func (c *Client) Complete(ctx context.Context, req Request) (*Response, error) {
	req.Stream = false
	resp, err := c.send(ctx, req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	var out Response
	if err := json.NewDecoder(resp.Body).Decode(&out); err != nil {
		return nil, fmt.Errorf("decode response: %w", err)
	}
	return &out, nil
}

// send performs the HTTP call with retries and returns a 2xx response.
func (c *Client) send(ctx context.Context, req Request) (*http.Response, error) {
	c.defaults()
	body, err := json.Marshal(req)
	if err != nil {
		return nil, err
	}

	var lastErr error
	for attempt := 0; attempt < c.MaxAttempts; attempt++ {
		if attempt > 0 {
			wait := c.backoff(attempt, lastErr)
			if err := c.Sleep(ctx, wait); err != nil {
				return nil, fmt.Errorf("gave up waiting to retry: %w (last error: %v)", err, lastErr)
			}
		}

		httpReq, err := http.NewRequestWithContext(ctx, http.MethodPost, c.BaseURL+"/v1/messages", bytes.NewReader(body))
		if err != nil {
			return nil, err
		}
		httpReq.Header.Set("content-type", "application/json")
		httpReq.Header.Set("x-api-key", c.APIKey)
		httpReq.Header.Set("anthropic-version", apiVersion)

		resp, err := c.HTTP.Do(httpReq)
		if err != nil {
			if ctx.Err() != nil {
				return nil, ctx.Err() // our own deadline: do not retry
			}
			lastErr = err // network error: retry
			continue
		}
		if resp.StatusCode/100 == 2 {
			return resp, nil
		}

		apiErr := readAPIError(resp)
		if !apiErr.Retryable() {
			return nil, apiErr
		}
		lastErr = apiErr
	}
	return nil, fmt.Errorf("after %d attempts: %w", c.MaxAttempts, lastErr)
}

// backoff: exponential with full jitter, but never shorter than Retry-After.
func (c *Client) backoff(attempt int, lastErr error) time.Duration {
	ceiling := c.BaseBackoff << (attempt - 1)
	if ceiling > c.MaxBackoff || ceiling <= 0 {
		ceiling = c.MaxBackoff
	}
	wait := time.Duration(rand.Int64N(int64(ceiling) + 1))
	var apiErr *APIError
	if errors.As(lastErr, &apiErr) && apiErr.RetryAfter > wait {
		wait = apiErr.RetryAfter
	}
	return wait
}

func readAPIError(resp *http.Response) *APIError {
	defer resp.Body.Close()
	e := &APIError{Status: resp.StatusCode}
	if s := resp.Header.Get("retry-after"); s != "" {
		if secs, err := strconv.Atoi(s); err == nil {
			e.RetryAfter = time.Duration(secs) * time.Second
		}
	}
	var payload struct {
		Error struct {
			Type    string `json:"type"`
			Message string `json:"message"`
		} `json:"error"`
	}
	raw, _ := io.ReadAll(io.LimitReader(resp.Body, 64<<10))
	if json.Unmarshal(raw, &payload) == nil {
		e.Kind, e.Message = payload.Error.Type, payload.Error.Message
	} else {
		e.Message = string(raw)
	}
	return e
}

func sleepCtx(ctx context.Context, d time.Duration) error {
	t := time.NewTimer(d)
	defer t.Stop()
	select {
	case <-ctx.Done():
		return ctx.Err()
	case <-t.C:
		return nil
	}
}
