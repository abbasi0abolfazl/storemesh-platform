ALTER TABLE container_types DROP CONSTRAINT IF EXISTS container_types_code_check;

ALTER TABLE containers ADD COLUMN IF NOT EXISTS model_code text;
UPDATE containers SET model_code = type WHERE model_code IS NULL;
