#!/bin/bash
CONT=$(sudo docker ps --filter name=postgres -q | head -1)
echo Container: $CONT
sudo docker exec -i $CONT bash -c 'cat /etc/postgresql*/*/pg_hba.conf 2>/dev/null | head -5; psql -U postgres -l 2>&1 || psql -U admin -l 2>&1 || psql -U app -l 2>&1'
