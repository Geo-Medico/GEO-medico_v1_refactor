#!/bin/bash
curl -s -X POST http://localhost:3001/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"labadmintest99@gmail.com","password":"Abhi2014x","firstName":"labadmin","lastName":"labadmin","name":"","role":"lab_admin","subscriptionTier":"silver","dateOfBirth":"","gender":"","bloodGroup":"","abhaNumber":""}' \
  | python3 -m json.tool
