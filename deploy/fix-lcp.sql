ALTER TABLE lab_combo_packages ADD COLUMN IF NOT EXISTS lab_provider_id INTEGER REFERENCES providers(id);
ALTER TABLE lab_combo_packages ADD COLUMN IF NOT EXISTS price NUMERIC(10,2);
ALTER TABLE lab_combo_packages ADD COLUMN IF NOT EXISTS badge_text VARCHAR(100);
ALTER TABLE lab_combo_packages ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE lab_combo_packages ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();
CREATE INDEX IF NOT EXISTS idx_lcp_lab ON lab_combo_packages(lab_provider_id);
SELECT column_name FROM information_schema.columns WHERE table_name='lab_combo_packages' ORDER BY ordinal_position;
