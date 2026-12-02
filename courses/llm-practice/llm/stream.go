package llm

import (
	"bufio"
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"
)

// StreamResult is what is known once the stream ends.
type StreamResult struct {
	Text       string
	StopReason string
	Usage      Usage
	// TimeToFirstToken is how long the user stared at an empty screen.
	TimeToFirstToken time.Duration
}

// Stream sends the request with "stream": true and calls onText for every
// piece of text as it arrives (Server-Sent Events).
//
// Retries only happen before the first byte of the answer. Once text has been
// shown to the user, retrying would repeat it, so a mid-stream failure is
// returned as an error with the partial text.
func (c *Client) Stream(ctx context.Context, req Request, onText func(string)) (*StreamResult, error) {
	started := time.Now()
	req.Stream = true
	resp, err := c.send(ctx, req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	result := &StreamResult{}
	var text strings.Builder
	scanner := bufio.NewScanner(resp.Body)
	scanner.Buffer(make([]byte, 64<<10), 1<<20)

	// SSE: lines "event: <name>" and "data: <json>", events end with a blank line.
	// The JSON already carries "type", so the data lines are enough.
	for scanner.Scan() {
		line := scanner.Text()
		data, ok := strings.CutPrefix(line, "data: ")
		if !ok {
			continue
		}
		var ev struct {
			Type  string `json:"type"`
			Delta struct {
				Type       string `json:"type"`
				Text       string `json:"text"`
				StopReason string `json:"stop_reason"`
			} `json:"delta"`
			Message struct {
				Usage Usage `json:"usage"`
			} `json:"message"`
			Usage *Usage `json:"usage"`
			Error struct {
				Type    string `json:"type"`
				Message string `json:"message"`
			} `json:"error"`
		}
		if err := json.Unmarshal([]byte(data), &ev); err != nil {
			return nil, fmt.Errorf("bad stream event %q: %w", data, err)
		}

		switch ev.Type {
		case "message_start":
			result.Usage.InputTokens = ev.Message.Usage.InputTokens
		case "content_block_delta":
			if ev.Delta.Type == "text_delta" && ev.Delta.Text != "" {
				if text.Len() == 0 {
					result.TimeToFirstToken = time.Since(started)
				}
				text.WriteString(ev.Delta.Text)
				onText(ev.Delta.Text)
			}
		case "message_delta":
			result.StopReason = ev.Delta.StopReason
			if ev.Usage != nil {
				result.Usage.OutputTokens = ev.Usage.OutputTokens
			}
		case "message_stop":
			result.Text = text.String()
			return result, nil
		case "error":
			result.Text = text.String()
			return result, fmt.Errorf("stream error %s: %s", ev.Error.Type, ev.Error.Message)
		}
		// ping, content_block_start, content_block_stop: nothing to do
	}
	result.Text = text.String()
	if err := scanner.Err(); err != nil {
		return result, fmt.Errorf("stream cut off: %w", err)
	}
	return result, fmt.Errorf("stream ended without message_stop")
}
