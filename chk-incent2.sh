#!/bin/bash
PG=$(sudo docker ps --format '{{.Names}}' | grep postgres | head -1)
echo "=== public.users columns ==="
sudo docker exec "$PG" psql -U postgres -d healthcaredb -c "SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_schema='public' AND table_name='users' ORDER BY ordinal_position;"
echo "=== Sample patient user row ==="
sudo docker exec "$PG" psql -U postgres -d healthcaredb -c "SELECT id, email, role, first_name, last_name, phone_number, is_active, approval_status, created_at FROM public.users WHERE role='patient' LIMIT 3;"
echo "=== public.patients user_id link ==="
sudo docker exec "$PG" psql -U postgres -d healthcaredb -c "SELECT patient_id, user_id, first_name, is_walkin FROM public.patients WHERE is_walkin=true LIMIT 5;"
