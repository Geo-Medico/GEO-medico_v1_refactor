#!/bin/bash
sudo docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -c "SELECT id, patient_id, doctor_id, appointment_date, status FROM appointments WHERE doctor_id=12 LIMIT 10;"
