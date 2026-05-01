#!/bin/bash
# Test chatbot endpoint
PAYLOAD='{"messages":[{"role":"system","content":"You are Abhi, the GeoMedico assistant."},{"role":"user","content":"How many hospitals are registered on GeoMedico?"}]}'
echo "$PAYLOAD" | curl -s -X POST http://localhost:8080/api/llm/chat \
  -H "Content-Type: application/json" \
  -d @- 2>&1
