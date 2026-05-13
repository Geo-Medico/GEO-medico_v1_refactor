#!/bin/bash
sudo docker exec e7916c1ad2bc psql -U healthcare -d healthcaredb -c "UPDATE users SET password_hash='$2b$10$1bVZ9MWVwygihYVQh9dwzONSY1au3D9RT7zWWm1SbnkQl7dKzuZTm' WHERE email='2025bidip@gmail.com' RETURNING id, email, role;"
