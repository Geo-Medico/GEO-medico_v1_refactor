INSERT INTO lab_orders (order_code, appointment_id, patient_id, doctor_id, lab_provider_id, consent_request_id, status, notes)
SELECT 'ORD-' || (EXTRACT(EPOCH FROM NOW())::BIGINT % 10000000) || lcr.id,
       lcr.appointment_id, lcr.patient_id, lcr.doctor_id,
       lcr.selected_lab_provider_id, lcr.id, 'new',
       'Backfilled from consent request ' || lcr.id
FROM lab_consent_requests lcr
WHERE lcr.status IN ('consented','report_uploaded')
  AND lcr.selected_lab_provider_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM lab_orders lo2
    WHERE lo2.consent_request_id = lcr.id
  );

UPDATE labs l
SET lab_order_id = lo.id
FROM lab_orders lo
WHERE lo.consent_request_id IS NOT NULL
  AND l.appointment_id = lo.appointment_id
  AND l.assigned_lab_provider_id = lo.lab_provider_id
  AND l.lab_order_id IS NULL;

SELECT lo.id, lo.order_code, lo.appointment_id, lo.patient_id, lo.lab_provider_id, lo.status
FROM lab_orders lo
ORDER BY lo.id DESC LIMIT 5;
