SELECT id, hospital_provider_id, department_id, created_at FROM hospital_departments LIMIT 20;
SELECT id, name, type, email, approval_status FROM providers WHERE type IN ('hospital','lab') LIMIT 20;
SELECT id, email, role, approval_status FROM users WHERE role IN ('hospital','lab') LIMIT 20;
