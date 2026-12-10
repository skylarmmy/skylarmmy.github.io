CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL CHECK (length(name) <= 60),
  body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 1000),
  submitted_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  approved_at TEXT
);

CREATE INDEX IF NOT EXISTS messages_approved ON messages (approved_at DESC, id DESC)
  WHERE approved_at IS NOT NULL;
