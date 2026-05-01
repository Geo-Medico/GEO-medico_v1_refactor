SELECT id, name, email, type FROM providers WHERE type='lab' AND (email IS NULL OR email='') ORDER BY id;
