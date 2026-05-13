with open('/opt/healthcare/docker-compose.yml', 'r') as f:
    content = f.read()

marker = '      - GOOGLE_CLIENT_ID=${GOOGLE_CLIENT_ID:-}'
abdm_lines = '\n'.join([
    marker,
    '      # -- ABDM / NHA credentials --',
    '      - ABDM_CLIENT_ID=${ABDM_CLIENT_ID:-}',
    '      - ABDM_CLIENT_SECRET=${ABDM_CLIENT_SECRET:-}',
    '      - ABDM_BASE_URL=${ABDM_BASE_URL:-https://healthidsbx.abdm.gov.in}',
    '      - ABDM_V3_BASE_URL=${ABDM_V3_BASE_URL:-https://abhasbx.abdm.gov.in}',
    '      - ABDM_GATEWAY_URL=${ABDM_GATEWAY_URL:-https://dev.abdm.gov.in/api/hiecm/gateway/v3/sessions}',
])

# Only patch first occurrence (user-service section)
content = content.replace(marker, abdm_lines, 1)

with open('/opt/healthcare/docker-compose.yml', 'w') as f:
    f.write(content)

print('Patched successfully')
