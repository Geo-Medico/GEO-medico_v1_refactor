#!/bin/bash
cd /opt/healthcare
docker compose build --no-cache frontend > /tmp/build_out.txt 2>&1
EXIT=$?
echo "Exit code: $EXIT"
# Show the vite error lines
grep -E "Dashboard|error|Error|line [0-9]|ERROR" /tmp/build_out.txt | head -20
