-- Step 4: Exceptional batch origin/route/destination overrides and configurable approval/alert flags

ALTER TABLE batches
  ADD COLUMN IF NOT EXISTS exceptional_overrides jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS origin_override jsonb;

ALTER TABLE manager_overrides
  ADD COLUMN IF NOT EXISTS payload jsonb,
  ADD COLUMN IF NOT EXISTS requested_roles jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS include_in_alert_report boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS raise_exception_alert boolean NOT NULL DEFAULT false;
