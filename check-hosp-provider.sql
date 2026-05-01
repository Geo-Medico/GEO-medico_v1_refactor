SELECT id, name, email, type, is_active FROM providers WHERE email='carehospital175@gmail.com' OR (type='hospital' AND id IN (SELECT id FROM providers WHERE email ILIKE '%carehospital175%'));
