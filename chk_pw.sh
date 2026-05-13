#!/bin/bash
sudo docker exec e7916c1ad2bc psql -U healthcare -d healthcaredb -c "SELECT id, email, password_hash FROM users WHERE email='2025bidip@gmail.com';"
