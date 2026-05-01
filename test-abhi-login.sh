#!/bin/bash
curl -s -X POST https://geomedico.com/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"2025bidip@gmail.com","password":"Abhi&2014"}' \
  -w "\nHTTP_STATUS: %{http_code}\n"
