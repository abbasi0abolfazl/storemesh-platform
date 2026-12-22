ALTER TABLE manager_overrides DROP CONSTRAINT IF EXISTS manager_overrides_status_check;
ALTER TABLE manager_overrides ADD CONSTRAINT manager_overrides_status_check
  CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'APPLIED'));
