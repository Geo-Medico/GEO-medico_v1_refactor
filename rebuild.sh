#!/bin/bash
cd /opt/healthcare
docker compose build user-service frontend
docker compose up -d user-service frontend
