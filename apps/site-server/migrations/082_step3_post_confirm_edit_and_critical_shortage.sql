-- Step 3: Per-basket preservation, post-confirm edit tracking, observed pre-sort/wash weights, and non-blocking critical weight shortage alerts

ALTER TABLE deliveries
  ADD COLUMN IF NOT EXISTS root_batch_id uuid,
  ADD COLUMN IF NOT EXISTS root_batch_code text;

ALTER TABLE batches
  ADD COLUMN IF NOT EXISTS post_confirm_edit_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS post_confirm_edited_at timestamptz,
  ADD COLUMN IF NOT EXISTS last_edit_reason text,
  ADD COLUMN IF NOT EXISTS last_observed_weight_kg numeric(12,3);

ALTER TABLE operational_exceptions
  ADD COLUMN IF NOT EXISTS non_blocking boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS shortage_details jsonb;
