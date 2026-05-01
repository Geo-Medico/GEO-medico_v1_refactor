-- Full column audit of both tables + what would need to move
SELECT column_name, data_type, is_nullable
FROM information_schema.columns WHERE table_name='providers' ORDER BY ordinal_position;

SELECT column_name, data_type, is_nullable
FROM information_schema.columns WHERE table_name='doctors' ORDER BY ordinal_position;

-- How many providers are doctors vs other types?
SELECT type, COUNT(*) FROM providers GROUP BY type ORDER BY type;

-- Doctors that already exist in providers (by id)
SELECT d.id, d.name AS doctors_name, p.name AS providers_name, p.type
FROM doctors d JOIN providers p ON p.id = d.id;

-- What columns exist in providers but NOT in doctors?
SELECT column_name FROM information_schema.columns WHERE table_name='providers'
EXCEPT
SELECT column_name FROM information_schema.columns WHERE table_name='doctors'
ORDER BY column_name;

-- What columns exist in doctors but NOT in providers?
SELECT column_name FROM information_schema.columns WHERE table_name='doctors'
EXCEPT
SELECT column_name FROM information_schema.columns WHERE table_name='providers'
ORDER BY column_name;
