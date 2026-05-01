cd /opt/healthcare && docker compose build --no-cache frontend 2>&1 | grep -A3 "vite v5\|error during\|SyntaxError\|Unexpected token\|i18n\|plugin" | tail -30
