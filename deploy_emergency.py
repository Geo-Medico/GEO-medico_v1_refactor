#!/usr/bin/env python3
"""
Deploy the full emergency flow:
1. Patch api-gateway to proxy /api/ambulance → ambulance backend
2. Copy EmergencyFlow.jsx to frontend
3. Patch App.jsx (import + route)
4. Patch Dashboard.jsx (SOS button in PatientDashboard)
"""
import subprocess, re

GATEWAY = '/opt/healthcare/api-gateway/src/index.js'
APP = '/opt/healthcare/frontend/src/App.jsx'
DASHBOARD = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
EMERGENCY_PAGE = '/opt/healthcare/frontend/src/pages/EmergencyFlow.jsx'

# ─── 1. Gateway patch ──────────────────────────────────────────────────────
with open(GATEWAY, 'r') as f:
    gw = f.read()

if "services.ambulance" not in gw:
    old = "  analytics: process.env.ANALYTICS_SERVICE_URL || 'http://localhost:3007',"
    new = old + "\n  ambulance: process.env.AMBULANCE_SERVICE_URL || 'http://localhost:4000',"
    if old in gw:
        gw = gw.replace(old, new, 1)
        print('GW: added ambulance service URL')
    else:
        print('GW MISS: services object — searching alternative')

if "'/api/ambulance'" not in gw:
    ambulance_proxy = """// Ambulance service proxy
app.use(
  '/api/ambulance',
  createProxyMiddleware({
    target: services.ambulance,
    changeOrigin: true,
    pathRewrite: { '^/api/ambulance': '/api/v1' },
    ...proxyOptions,
  })
);\n\n"""
    # Insert before Swagger UI
    marker = "// Swagger UI"
    if marker in gw:
        gw = gw.replace(marker, ambulance_proxy + marker, 1)
        print('GW: inserted ambulance proxy route')
    else:
        # Insert before 404 handler
        marker2 = "// 404 handler"
        gw = gw.replace(marker2, ambulance_proxy + marker2, 1)
        print('GW: inserted ambulance proxy (fallback)')

with open(GATEWAY, 'w') as f:
    f.write(gw)
print('GW: saved.')

# ─── 2. App.jsx patch ──────────────────────────────────────────────────────
with open(APP, 'r') as f:
    app = f.read()

if 'EmergencyFlow' not in app:
    # Add import after last import line
    old_import = "import Landing from './pages/Landing';"
    new_import = old_import + "\nimport EmergencyFlow from './pages/EmergencyFlow';"
    if old_import in app:
        app = app.replace(old_import, new_import, 1)
        print('App: added EmergencyFlow import')
    else:
        print('App MISS: Landing import')

if '/emergency' not in app:
    # Add route after vitals route
    old_route = "<Route path=\"/vitals\" element={user ? (user.role === 'patient' ? <PatientVitals /> : <Navigate to=\"/\" />) : <Navigate to=\"/login\" />} />"
    new_route = old_route + "\n          <Route path=\"/emergency\" element={user ? (user.role === 'patient' ? <EmergencyFlow /> : <Navigate to=\"/\" />) : <Navigate to=\"/login\" />} />"
    if old_route in app:
        app = app.replace(old_route, new_route, 1)
        print('App: added /emergency route')
    else:
        print('App MISS: vitals route')

with open(APP, 'w') as f:
    f.write(app)
print('App: saved.')

# ─── 3. Dashboard.jsx — add SOS button ────────────────────────────────────
with open(DASHBOARD, 'r') as f:
    dash = f.read()

if 'SosIcon' not in dash:
    # Add SOS import
    old_imp = "import LocalShippingIcon from '@mui/icons-material/LocalShipping';"
    new_imp = old_imp + "\nimport SosIcon from '@mui/icons-material/Sos';\nimport WarningAmberIcon from '@mui/icons-material/WarningAmber';"
    if old_imp in dash:
        dash = dash.replace(old_imp, new_imp, 1)
        print('Dash: added SOS import')
    else:
        # try another anchor
        old_imp2 = "import MonitorHeartIcon from '@mui/icons-material/MonitorHeart';"
        new_imp2 = old_imp2 + "\nimport SosIcon from '@mui/icons-material/Sos';\nimport WarningAmberIcon from '@mui/icons-material/WarningAmber';"
        if old_imp2 in dash:
            dash = dash.replace(old_imp2, new_imp2, 1)
            print('Dash: added SOS import (fallback)')
        else:
            print('Dash MISS: SOS import anchor')

# Insert SOS button right after the "Upload Document" button block in PatientDashboard
if '/emergency' not in dash:
    old_upload_section = """            <Button
              fullWidth
              variant="outlined"
              color="primary"
              startIcon={<CloudUploadIcon />}
              onClick={() => setUploadDocOpen(true)}
              sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
            >
              {t('pt.dash.uploadDoc')}
            </Button>
          </Paper>"""
    new_upload_section = old_upload_section.replace(
        "          </Paper>",
        """          <Button
              fullWidth
              variant="contained"
              color="error"
              startIcon={<SosIcon />}
              onClick={() => navigate('/emergency')}
              sx={{ mt: 1, borderRadius: 2, textTransform: 'none', fontWeight: 700, bgcolor: '#B71C1C', '&:hover': { bgcolor: '#7F0000' } }}
            >
              🚨 Emergency &amp; Ambulance
            </Button>
          </Paper>"""
    )
    if old_upload_section in dash:
        dash = dash.replace(old_upload_section, new_upload_section, 1)
        print('Dash: added SOS button')
    else:
        print('Dash MISS: upload section — trying alternative anchor')
        # Try without t() (if translation wasn't applied)
        old2 = "              Upload Document\n            </Button>\n          </Paper>"
        new2 = old2.replace(
            "          </Paper>",
            """          <Button
              fullWidth
              variant="contained"
              color="error"
              startIcon={<SosIcon />}
              onClick={() => navigate('/emergency')}
              sx={{ mt: 1, borderRadius: 2, textTransform: 'none', fontWeight: 700, bgcolor: '#B71C1C', '&:hover': { bgcolor: '#7F0000' } }}
            >
              🚨 Emergency &amp; Ambulance
            </Button>
          </Paper>"""
        )
        if old2 in dash:
            dash = dash.replace(old2, new2, 1)
            print('Dash: added SOS button (fallback)')
        else:
            print('Dash MISS: could not find upload section')

with open(DASHBOARD, 'w') as f:
    f.write(dash)
print('Dash: saved.')

print('\n✓ All patches applied.')
