CREATE TABLE entries (id TEXT PRIMARY KEY, work_date TEXT NOT NULL, done INTEGER NOT NULL, body TEXT NOT NULL, created INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX entries_by_date ON entries(work_date,created);
--> statement-breakpoint
CREATE TABLE sessions (digest TEXT PRIMARY KEY, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE attempts (bucket TEXT PRIMARY KEY, count INTEGER NOT NULL, until_time INTEGER NOT NULL);
