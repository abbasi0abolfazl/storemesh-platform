CREATE TABLE IF NOT EXISTS container_types (
  id uuid PRIMARY KEY,
  site_id uuid NOT NULL REFERENCES sites(id),
  code text NOT NULL CHECK (code IN ('BASKET', 'CRATE', 'TRAY', 'SINGLE_USE')),
  name text NOT NULL,
  status text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')),
  deleted boolean NOT NULL DEFAULT false,
  UNIQUE(site_id, code)
);

INSERT INTO container_types (id, site_id, code, name)
SELECT md5(s.id::text || ':CONTAINER_TYPE:' || v.code)::uuid, s.id, v.code, v.name
FROM sites s
CROSS JOIN (VALUES
  ('BASKET', 'سبد'),
  ('CRATE', 'جعبه'),
  ('TRAY', 'سینی'),
  ('SINGLE_USE', 'یک‌بارمصرف')
) AS v(code, name)
ON CONFLICT (site_id, code) DO NOTHING;
