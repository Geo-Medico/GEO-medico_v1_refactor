-- Backfill total_beds from bio field where bio contains "Beds: NNN"
-- Run once to populate total_beds for hospitals that stored beds in their bio text
UPDATE providers
SET total_beds = CAST(
  regexp_replace(bio, '.*Beds:\s*(\d+).*', '\1', 'i')
  AS INTEGER
)
WHERE type = 'hospital'
  AND bio ~ 'Beds:\s*\d+'
  AND total_beds = 0;
