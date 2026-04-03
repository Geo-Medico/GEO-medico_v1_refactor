ALTER TABLE users ADD COLUMN IF NOT EXISTS subscription_tier VARCHAR(20) DEFAULT 'silver';
UPDATE users SET subscription_tier = 'silver' WHERE subscription_tier IS NULL;
