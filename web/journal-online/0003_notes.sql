CREATE TABLE notes (
  id TEXT PRIMARY KEY,
  body TEXT NOT NULL,
  preview TEXT NOT NULL,
  updated INTEGER NOT NULL,
  version INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX notes_by_update ON notes(updated DESC,id);
