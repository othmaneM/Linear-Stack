CREATE TABLE IF NOT EXISTS subs (
  id TEXT PRIMARY KEY,          -- sha256 of the endpoint
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  times TEXT NOT NULL,          -- JSON array of epoch ms, ascending
  next INTEGER,                 -- first of times, or NULL
  updated INTEGER NOT NULL,
  fails INTEGER NOT NULL DEFAULT 0 -- consecutive rejections from the push service
);
CREATE INDEX IF NOT EXISTS subs_next ON subs(next);
