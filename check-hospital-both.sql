SELECT 'USER' AS src, id::text, email, role AS extra FROM users WHERE role = 'hospital'
UNION ALL
SELECT 'PROVIDER' AS src, id::text, email, name AS extra FROM providers WHERE type = 'hospital'
ORDER BY email, src;
