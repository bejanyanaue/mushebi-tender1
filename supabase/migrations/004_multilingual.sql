-- Multilingual fields for tender_orders
ALTER TABLE tender_orders
  ADD COLUMN IF NOT EXISTS localized_description JSONB,
  ADD COLUMN IF NOT EXISTS dynamic_faq           JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS ai_processing_done    BOOLEAN DEFAULT FALSE;

-- Language preference for drivers
ALTER TABLE tender_drivers
  ADD COLUMN IF NOT EXISTS driver_language TEXT NOT NULL DEFAULT 'ru';

-- Index for fast JSONB access
CREATE INDEX IF NOT EXISTS idx_tender_orders_localized
  ON tender_orders USING gin (localized_description);
