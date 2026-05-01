#!/bin/bash
curl -s http://localhost:11434/api/pull -d '{"name":"llava:7b"}' | tail -3
