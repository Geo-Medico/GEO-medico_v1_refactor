-- Patch: align lab_order_audit and lab_orders columns with route code
ALTER TABLE lab_order_audit ADD COLUMN IF NOT EXISTS lab_id         INTEGER;
ALTER TABLE lab_order_audit ADD COLUMN IF NOT EXISTS actor_user_id  INTEGER;
ALTER TABLE lab_order_audit ADD COLUMN IF NOT EXISTS created_at     TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE lab_orders      ADD COLUMN IF NOT EXISTS doctor_id      INTEGER REFERENCES providers(id) ON DELETE SET NULL;
