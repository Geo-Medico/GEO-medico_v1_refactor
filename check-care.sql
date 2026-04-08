SELECT id, name, type, email FROM providers WHERE name ILIKE '%care%' OR name ILIKE '%hospital%';
SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name ILIKE '%hospital%';
SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name ILIKE '%dept%';
SELECT id, name FROM departments LIMIT 20;
