SELECT id, name, specialization, is_active FROM providers WHERE type = 'lab';
UPDATE providers SET is_active = true WHERE type = 'lab' AND (is_active IS NULL OR is_active = false);
SELECT id, name, specialization, is_active FROM providers WHERE type = 'lab';
