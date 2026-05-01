SELECT id, name, email, type, specialization, is_active FROM providers WHERE id = 26;
SELECT COUNT(*) AS order_count, lab_provider_id FROM lab_orders WHERE lab_provider_id = 26 GROUP BY lab_provider_id;
SELECT id, order_code, status, patient_id, lab_provider_id, created_at FROM lab_orders WHERE lab_provider_id = 26 ORDER BY created_at DESC LIMIT 10;
