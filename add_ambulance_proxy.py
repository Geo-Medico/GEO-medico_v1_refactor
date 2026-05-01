#!/usr/bin/env python3
"""Patch api-gateway index.js to add ambulance proxy routes."""

FILE = '/opt/healthcare/api-gateway/src/index.js'
with open(FILE, 'r') as f:
    content = f.read()

# 1. Add ambulance service URL to services object
old_services = "  analytics: process.env.ANALYTICS_SERVICE_URL || 'http://localhost:3007',\n  peerjs:    process.env.PEERJS_SERVER_URL     || 'http://peerjs-server:9000',"
new_services = old_services + "\n  ambulance: process.env.AMBULANCE_SERVICE_URL || 'http://localhost:4000',"
if old_services in content:
    content = content.replace(old_services, new_services, 1)
    print('OK: added ambulance service URL')
else:
    print('MISS: services object')

# 2. Insert ambulance proxy before Swagger UI registration
old_swagger = "// Swagger UI Γö must be registered before the 404 handler\napp.use('/api/docs',"
old_swagger2 = "// Swagger UI"
ambulance_proxy = """// Ambulance service proxy (public read endpoints + authenticated write endpoints)
app.use(
  '/api/ambulance',
  createProxyMiddleware({
    target: services.ambulance,
    changeOrigin: true,
    pathRewrite: { '^/api/ambulance': '/api/v1' },
    ...proxyOptions,
  })
);

"""

if old_swagger in content:
    content = content.replace(old_swagger, ambulance_proxy + old_swagger, 1)
    print('OK: inserted ambulance proxy')
elif old_swagger2 in content:
    idx = content.find(old_swagger2)
    content = content[:idx] + ambulance_proxy + content[idx:]
    print('OK: inserted ambulance proxy (fallback)')
else:
    print('MISS: swagger marker')

with open(FILE, 'w') as f:
    f.write(content)
print('Done.')
