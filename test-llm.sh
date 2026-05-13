#!/bin/bash
curl -s --max-time 30 -X POST http://127.0.0.1:8080/api/llm/clinical \
  -H 'Content-Type: application/json' \
  --data-raw '{"symptoms":"headache and fever"}' | head -c 300
echo ""
echo "EXIT: $?"
