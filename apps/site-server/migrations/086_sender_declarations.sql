CREATE TABLE IF NOT EXISTS sender_declarations (
  id uuid PRIMARY KEY,
  site_id uuid NOT NULL REFERENCES sites(id),
  code text NOT NULL,
  supplier_code text NOT NULL,
  supplier_name text NOT NULL,
  product_code text NOT NULL,
  product_name text NOT NULL,
  sender_name text NOT NULL,
  phone text,
  container_count integer,
  note text,
  expected_grade_weights jsonb NOT NULL DEFAULT '[]'::jsonb,
  expected_total_kg numeric,
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','USED')),
  delivery_id uuid REFERENCES deliveries(id),
  created_at timestamptz NOT NULL,
  used_at timestamptz,
  UNIQUE(site_id, code)
);
CREATE INDEX IF NOT EXISTS sender_declarations_site_status_idx ON sender_declarations(site_id, status, created_at DESC);
