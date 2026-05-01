SELECT lcr.id, lcr.appointment_id, lcr.patient_id, lcr.doctor_id,
       lcr.selected_lab_provider_id, lcr.lab_ids
FROM lab_consent_requests lcr
LEFT JOIN lab_orders lo ON lo.consent_request_id = lcr.id
WHERE lcr.status IN ('consented','report_uploaded') AND lo.id IS NULL;
