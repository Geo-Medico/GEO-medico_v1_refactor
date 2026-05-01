#!/bin/bash
sudo docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -c "SELECT column_name FROM information_schema.columns WHERE table_name='providers' ORDER BY ordinal_position"
