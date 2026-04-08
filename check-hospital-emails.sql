SELECT u.id, u.email AS user_email, p.id AS provider_id, p.email AS provider_email, p.name
FROM users u
LEFT JOIN providers p ON lower(p.email) = lower(u.email)
WHERE u.role = 'hospital'
ORDER BY u.id;
