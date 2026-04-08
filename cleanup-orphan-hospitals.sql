-- Remove hospital user accounts that no longer have a matching provider record
-- (i.e. the provider was deleted but the user account was left behind)
DELETE FROM users
WHERE role = 'hospital'
  AND email NOT IN (
    SELECT email FROM providers WHERE type = 'hospital' AND email IS NOT NULL
  );

-- Remove hospital provider records whose linked user account no longer exists
-- (i.e. the user was deleted but the provider record was left behind)
DELETE FROM providers
WHERE type = 'hospital'
  AND email NOT IN (
    SELECT email FROM users WHERE role = 'hospital' AND email IS NOT NULL
  );
