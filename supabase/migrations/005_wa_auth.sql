-- WhatsApp auth sessions (replaces Redis from olo project)
CREATE TABLE IF NOT EXISTS wa_sessions (
  id           TEXT PRIMARY KEY,          -- session_id (random, generated on frontend)
  phone        TEXT,                      -- wa number after confirmation e.g. 995599123456
  wa_name      TEXT,                      -- pushname from WhatsApp
  user_type    TEXT,                      -- 'client' | 'worker'
  lang         TEXT NOT NULL DEFAULT 'ru',
  linked_at    TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- TTL cleanup: sessions older than 24h and not linked
CREATE INDEX IF NOT EXISTS idx_wa_sessions_created ON wa_sessions (created_at);
CREATE INDEX IF NOT EXISTS idx_wa_sessions_phone   ON wa_sessions (phone);

-- Users table: one record per phone number, merges client + worker identity
CREATE TABLE IF NOT EXISTS users (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone        TEXT UNIQUE NOT NULL,
  wa_name      TEXT,
  lang         TEXT NOT NULL DEFAULT 'ru',
  user_type    TEXT NOT NULL DEFAULT 'client',  -- 'client' | 'worker' | 'both'
  -- Worker profile fields (filled during onboarding)
  specialization TEXT,
  vehicle_info   TEXT,
  -- Analytics
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_users_phone ON users (phone);
