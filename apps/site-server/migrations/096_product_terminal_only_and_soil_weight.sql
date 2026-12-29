ALTER TABLE products ADD COLUMN IF NOT EXISTS terminal_only boolean NOT NULL DEFAULT false;
UPDATE products SET terminal_only = true WHERE btrim(name) = 'خاک';
ALTER TABLE batches ADD COLUMN IF NOT EXISTS is_terminal_only boolean NOT NULL DEFAULT false;
ALTER TABLE deliveries ADD COLUMN IF NOT EXISTS soil_total_kg numeric(14,3);
