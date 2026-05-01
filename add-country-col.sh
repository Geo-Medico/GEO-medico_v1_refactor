#!/bin/bash
sudo docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -c "ALTER TABLE providers ADD COLUMN IF NOT EXISTS country VARCHAR(100);"
echo "COUNTRY_COL_DONE"
