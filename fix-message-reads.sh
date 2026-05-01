#!/bin/bash
sudo docker exec -i healthcare-postgres-1 psql -U healthcare -d healthcaredb << 'EOSQL'
CREATE TABLE IF NOT EXISTS message_reads (
  appointment_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  last_read_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (appointment_id, user_id)
);

SELECT 'appointment_messages: ' || count(*)::text FROM information_schema.tables WHERE table_name = 'appointment_messages';
SELECT 'message_reads: ' || count(*)::text FROM information_schema.tables WHERE table_name = 'message_reads';
EOSQL
