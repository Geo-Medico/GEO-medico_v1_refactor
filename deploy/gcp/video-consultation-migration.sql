-- =============================================================================
-- Video Consultation Feature — Database Migration
-- Run ONCE on the production database.
-- All statements are idempotent (IF NOT EXISTS / IF EXISTS).
-- =============================================================================

-- 1. Doctor online presence columns on providers
ALTER TABLE providers
  ADD COLUMN IF NOT EXISTS online_status  BOOLEAN   DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS last_seen_at   TIMESTAMP;

CREATE INDEX IF NOT EXISTS idx_providers_online ON providers(online_status)
  WHERE online_status = TRUE;

-- 2. Video sessions table (one row per video appointment)
CREATE TABLE IF NOT EXISTS video_sessions (
    id               SERIAL        PRIMARY KEY,
    appointment_id   INTEGER       NOT NULL UNIQUE REFERENCES appointments(id) ON DELETE CASCADE,
    room_id          UUID          NOT NULL UNIQUE DEFAULT gen_random_uuid(),
    status           VARCHAR(20)   NOT NULL DEFAULT 'waiting',
    -- waiting | active | ended
    patient_joined   BOOLEAN       NOT NULL DEFAULT FALSE,
    doctor_joined    BOOLEAN       NOT NULL DEFAULT FALSE,
    started_at       TIMESTAMP,
    ended_at         TIMESTAMP,
    duration_mins    INTEGER,
    created_at       TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_video_sessions_appointment ON video_sessions(appointment_id);
CREATE INDEX IF NOT EXISTS idx_video_sessions_room        ON video_sessions(room_id);
CREATE INDEX IF NOT EXISTS idx_video_sessions_status      ON video_sessions(status);

CREATE TRIGGER update_video_sessions_updated_at
    BEFORE UPDATE ON video_sessions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Done
DO $$ BEGIN
  RAISE NOTICE 'Video consultation migration applied successfully.';
  RAISE NOTICE '  providers: online_status, last_seen_at columns added.';
  RAISE NOTICE '  video_sessions: table created.';
END $$;
