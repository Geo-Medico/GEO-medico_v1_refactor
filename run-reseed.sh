#!/bin/sh
export DB_HOST=postgres
export DB_NAME=healthcaredb
export DB_USER=healthcare
export DB_PASSWORD=healthcare123
export EXCEL_PATH=/tmp/doctor_hospital_bbsr_cuttack_latest.xlsx
node /tmp/reseed-hospitals-full.js
