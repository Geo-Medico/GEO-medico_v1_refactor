UPDATE providers SET specialization = 'Nephrology' WHERE name ILIKE '%reddylab%' OR name ILIKE '%reddy lab%';
UPDATE providers SET specialization = 'Cardiology' WHERE name ILIKE '%jaganatha%';
SELECT id, name, specialization FROM providers WHERE type = 'lab';
