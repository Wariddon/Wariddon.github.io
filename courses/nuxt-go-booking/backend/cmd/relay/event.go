package main

import (
	"encoding/json"

	"example.com/bookroom/internal/events"
	"example.com/bookroom/internal/store"
)

func jsonEvent(e store.OutboxEvent) ([]byte, error) {
	return json.Marshal(events.Event{ID: e.EventID, Type: e.Type, Version: 1, OccurredAt: e.CreatedAt, Data: e.Payload})
}
