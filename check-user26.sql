SELECT id, email, first_name, last_name, role FROM users WHERE id = 26;
SELECT COUNT(*) AS total_orders, lab_provider_id FROM lab_orders GROUP BY lab_provider_id ORDER BY lab_provider_id;
