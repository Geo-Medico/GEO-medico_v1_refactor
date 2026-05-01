cd /opt/healthcare && docker compose build --no-cache frontend 2>&1 | grep -i "error\|parse\|unexpected\|SyntaxError" | head -30
