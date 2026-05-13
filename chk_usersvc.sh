#!/bin/bash
grep -A15 'user-service:' /opt/healthcare/docker-compose.prod.yml | head -20
