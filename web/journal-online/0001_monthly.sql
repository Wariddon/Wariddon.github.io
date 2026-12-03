CREATE TABLE monthly_series (
  entry_id TEXT PRIMARY KEY REFERENCES entries(id) ON DELETE CASCADE,
  start_month TEXT NOT NULL,
  end_month TEXT
);
--> statement-breakpoint
CREATE TABLE monthly_states (
  entry_id TEXT NOT NULL REFERENCES monthly_series(entry_id) ON DELETE CASCADE,
  month TEXT NOT NULL,
  done INTEGER NOT NULL DEFAULT 0,
  skipped INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (entry_id, month)
);
