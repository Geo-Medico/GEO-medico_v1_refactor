#!/bin/bash
cd /opt/healthcare
docker compose build --no-cache frontend 2>&1 | grep -iE "error|failed|UploadDoc|cannot find" | head -30
