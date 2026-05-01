cd /opt/healthcare && docker compose build --no-cache frontend 2>&1 | grep -A5 "ParseError\|SyntaxError\|Unexpected\|position\|line [0-9]" | head -40
