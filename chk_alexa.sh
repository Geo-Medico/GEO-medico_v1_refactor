-- Backfill total_beds from bio field where bio matches "Beds: NNN"
UPDATE providers
SET total_beds = CAST(
  regexp_replace(bio, '.*Beds:\s*(\d+).*', '\1', 'i')
  AS INTEGER
)
WHERE type = 'hospital'
  AND bio ~ 'Beds:\s*\d+'
  AND total_beds = 0;

SELECT SUM(total_beds) as total_beds, COUNT(*) FILTER (WHERE total_beds > 0) as hospitals_with_beds
FROM providers WHERE type = 'hospital' AND is_active = true;
