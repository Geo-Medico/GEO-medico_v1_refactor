SELECT id, name, type, email, is_active FROM providers WHERE type = 'doctor' ORDER BY id;
SELECT id, email, first_name, last_name, role, approval_status FROM users WHERE first_name ILIKE '%alexa%' OR email ILIKE '%alexa%';
SELECT id, name, type, email, is_active FROM providers WHERE name ILIKE '%alexa%';
