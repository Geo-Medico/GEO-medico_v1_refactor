SELECT p.name, p.email,
  (u.avatar IS NOT NULL) AS has_avatar,
  LEFT(COALESCE(u.avatar,''), 50) AS avatar_snippet
FROM providers p
LEFT JOIN users u ON u.email = p.email
WHERE p.type = 'doctor'
ORDER BY p.name
LIMIT 10;
