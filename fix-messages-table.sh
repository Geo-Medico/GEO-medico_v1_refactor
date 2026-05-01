#!/bin/bash
echo "=== Check if appointment_messages table exists ==="
sudo docker exec -i healthcare-postgres-1 psql -U healthcare -d healthcaredb -c "\dt appointment_messages"

echo ""
echo "=== Create it manually ==="
sudo docker exec -i healthcare-postgres-1 psql -U healthcare -d healthcaredb << 'EOSQL'
CREATE TABLE IF NOT EXISTS appointment_messages (
  id SERIAL PRIMARY KEY,
  appointment_id INTEGER NOT NULL,
  sender_id INTEGER NOT NULL,
  sender_role VARCHAR(20) NOT NULL DEFAULT 'patient',
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_appt_messages_appt ON appointment_messages(appointment_id);

CREATE TABLE IF NOT EXISTS appointment_message_reads (
  appointment_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  last_read_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (appointment_id, user_id)
);
EOSQL

echo ""
echo "=== Verify ==="
sudo docker exec -i healthcare-postgres-1 psql -U healthcare -d healthcaredb -c "\dt appointment_message*"
