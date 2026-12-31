ALTER TABLE deliveries ADD COLUMN IF NOT EXISTS reopened_from_completed_at timestamptz;
ALTER TABLE deliveries ADD COLUMN IF NOT EXISTS reopen_basket_snapshot jsonb;
