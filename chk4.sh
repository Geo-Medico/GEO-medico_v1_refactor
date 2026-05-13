#!/bin/bash
CONT=e7916c1ad2bc
sudo docker exec -i $CONT bash -c 'echo "POSTGRES_USER=$POSTGRES_USER"; echo "POSTGRES_DB=$POSTGRES_DB"'
sudo docker inspect $CONT | grep -i POSTGRES
