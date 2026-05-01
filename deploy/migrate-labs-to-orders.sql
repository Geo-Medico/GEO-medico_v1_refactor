-- Migrate existing labs rows into lab_orders, grouped by appointment_id + patient_id
-- Each unique (appointment_id, patient_id) becomes one lab_order row

DO $$
DECLARE
  rec     RECORD;
  new_id  INTEGER;
  ocode   TEXT;
  ostatus TEXT;
BEGIN
  FOR rec IN
    SELECT
      l.appointment_id,
      l.patient_id,
      MIN(l.doctor_id)                  AS doctor_id,
      MIN(l.assigned_lab_provider_id)   AS lab_provider_id,
      -- derive order status from individual test statuses
      CASE
        WHEN bool_and(l.status = 'completed')   THEN 'completed'
        WHEN bool_and(l.status = 'cancelled')   THEN 'cancelled'
        WHEN bool_or(l.status  = 'completed')   THEN 'review'
        ELSE 'new'
      END AS order_status,
      MIN(l.priority)                   AS priority,
      MIN(l.created_at)                 AS created_at
    FROM labs l
    WHERE l.lab_order_id IS NULL
    GROUP BY l.appointment_id, l.patient_id
  LOOP
    ocode := 'ORD-' || to_char(rec.created_at, 'YYMMDD') || '-' || rec.patient_id ||
             COALESCE('-' || rec.appointment_id::TEXT, '');

    -- ensure unique order_code
    IF EXISTS (SELECT 1 FROM lab_orders WHERE order_code = ocode) THEN
      ocode := ocode || '-' || floor(random()*9000+1000)::TEXT;
    END IF;

    INSERT INTO lab_orders
      (order_code, appointment_id, patient_id, doctor_id, lab_provider_id, status, priority, created_at, updated_at)
    VALUES
      (ocode, rec.appointment_id, rec.patient_id, rec.doctor_id,
       rec.lab_provider_id, rec.order_status, COALESCE(rec.priority,'normal'),
       rec.created_at, NOW())
    RETURNING id INTO new_id;

    -- link the labs rows back to the new order
    UPDATE labs
    SET lab_order_id = new_id
    WHERE appointment_id = rec.appointment_id
      AND patient_id     = rec.patient_id
      AND lab_order_id IS NULL;

  END LOOP;

  RAISE NOTICE 'Migration complete. lab_orders now has % rows.', (SELECT COUNT(*) FROM lab_orders);
END $$;
