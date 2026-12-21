ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS product_codes jsonb NOT NULL DEFAULT '[]'::jsonb;
