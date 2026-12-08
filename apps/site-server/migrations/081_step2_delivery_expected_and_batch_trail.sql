ALTER TABLE deliveries ADD COLUMN IF NOT EXISTS expected_grade_weights jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE deliveries ADD COLUMN IF NOT EXISTS expected_total_kg numeric(14,3);

ALTER TABLE batches ADD COLUMN IF NOT EXISTS root_batch_id uuid;
ALTER TABLE batches ADD COLUMN IF NOT EXISTS root_batch_code text;
ALTER TABLE batches ADD COLUMN IF NOT EXISTS origin_container_code text;
ALTER TABLE batches ADD COLUMN IF NOT EXISTS stage_code text;
ALTER TABLE batches ADD COLUMN IF NOT EXISTS sorted_weight_kg numeric(14,3);
ALTER TABLE batches ADD COLUMN IF NOT EXISTS container_trail jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE measurements ADD COLUMN IF NOT EXISTS container_id uuid REFERENCES containers(id) ON DELETE SET NULL;
ALTER TABLE measurements ADD COLUMN IF NOT EXISTS container_code text;
