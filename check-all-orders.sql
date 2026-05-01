SELECT lo.id, lo.order_code, lo.status, lo.lab_provider_id, p.name AS lab_name, lo.created_at
FROM lab_orders lo
LEFT JOIN providers p ON p.id = lo.lab_provider_id
ORDER BY lo.created_at DESC
LIMIT 15;

SELECT id, name, email, type, specialization, is_active FROM providers WHERE type = 'lab' ORDER BY id;
