-- Classroom website schema for self-hosted PostgreSQL on cluster-one.
-- Compatible with the original announcements, assignments, and resource_cards tables.
-- Apply with: psql "$DATABASE_URL" -f sql/schema.sql
-- Do not use Cloudflare D1.

CREATE TABLE IF NOT EXISTS announcements (
  id SERIAL PRIMARY KEY,
  text TEXT NOT NULL,
  "order" INTEGER
);

CREATE TABLE IF NOT EXISTS assignments (
  id SERIAL PRIMARY KEY,
  text TEXT NOT NULL,
  "order" INTEGER
);

CREATE TABLE IF NOT EXISTS resource_cards (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  "internalLink" TEXT,
  "externalLink" TEXT,
  "externalLinkTitle" TEXT,
  photo TEXT,
  iframe TEXT,
  type TEXT NOT NULL
);

-- Optional key/value settings. Used for the editable Google Calendar embed URL.
CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT INTO site_settings (key, value)
VALUES (
  'calendar_embed_url',
  'https://calendar.google.com/calendar/embed?src=c_8ce54241721f6b2336d336ec874c61f6ffe3c9c57f87c71c48fc94a4dbcb1f73%40group.calendar.google.com&ctz=America%2FDenver'
)
ON CONFLICT (key) DO NOTHING;

CREATE INDEX IF NOT EXISTS announcements_order_idx ON announcements ("order");
CREATE INDEX IF NOT EXISTS assignments_order_idx ON assignments ("order");
CREATE INDEX IF NOT EXISTS resource_cards_type_idx ON resource_cards (type);
