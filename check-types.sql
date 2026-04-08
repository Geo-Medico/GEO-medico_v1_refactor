-- Check all distinct types in providers table
SELECT DISTINCT type, COUNT(*) FROM providers GROUP BY type ORDER BY type;
-- Check for any providers with names or emails related to Care Hospital
SELECT id, name, type, email, is_active FROM providers WHERE email ILIKE '%care%' OR name ILIKE '%care%';
-- Show ALL providers (uncapped)
SELECT id, name, type, email, is_active, user_id FROM providers ORDER BY id;
