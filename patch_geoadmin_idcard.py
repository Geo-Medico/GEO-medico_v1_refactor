#!/usr/bin/env python3
"""Patch GeoAdmin.jsx – add My ID Card button in header"""

GEO = '/opt/healthcare/frontend/src/pages/GeoAdmin.jsx'
with open(GEO) as f:
    s = f.read()

changed = False

# 1. IdCardModal import
IMP = "import IdCardModal from '../components/IdCardModal';"
if IMP not in s:
    lines = s.split('\n')
    last_imp = 0
    for i, l in enumerate(lines):
        if l.strip().startswith('import '):
            last_imp = i
    lines.insert(last_imp + 1, IMP)
    s = '\n'.join(lines)
    changed = True
    print('OK: import added')

# 2. idCardOpen state
STATE_OLD = "  const [tab, setTab] = useState(0);"
STATE_NEW = "  const [tab, setTab] = useState(0);\n  const [idCardOpen, setIdCardOpen] = useState(false);"
if STATE_OLD in s and 'idCardOpen' not in s:
    s = s.replace(STATE_OLD, STATE_NEW, 1)
    changed = True
    print('OK: state added')

# 3. ID Card button in header
HDR_OLD = (
    "        <LocalHospitalIcon color=\"primary\" sx={{ fontSize: 36 }} />\n"
    "        <Box>\n"
    "          <Typography variant=\"h4\" fontWeight={700}>{t('geoAdmin.title')}</Typography>\n"
    "          <Typography variant=\"body2\" color=\"text.secondary\">{t('geoAdmin.subtitle')}</Typography>\n"
    "        </Box>\n"
    "      </Box>"
)
HDR_NEW = (
    "        <LocalHospitalIcon color=\"primary\" sx={{ fontSize: 36 }} />\n"
    "        <Box flex={1}>\n"
    "          <Typography variant=\"h4\" fontWeight={700}>{t('geoAdmin.title')}</Typography>\n"
    "          <Typography variant=\"body2\" color=\"text.secondary\">{t('geoAdmin.subtitle')}</Typography>\n"
    "        </Box>\n"
    "        <Button size=\"small\" variant=\"outlined\"\n"
    "          onClick={() => setIdCardOpen(true)}\n"
    "          sx={{ textTransform: 'none', borderRadius: 2, borderColor: '#6c63ff', color: '#6c63ff', whiteSpace: 'nowrap' }}\n"
    "        >My ID Card</Button>\n"
    "      </Box>"
)
if HDR_OLD in s and 'setIdCardOpen(true)' not in s:
    s = s.replace(HDR_OLD, HDR_NEW, 1)
    changed = True
    print('OK: ID Card button added in header')
else:
    print('SKIP/MISS: header button', 'already' if 'setIdCardOpen(true)' in s else 'anchor not found')

# 4. IdCardModal render before closing </Container>
CLOSE_OLD = "\n  );\n}\n"
CLOSE_NEW = "\n      <IdCardModal open={idCardOpen} onClose={() => setIdCardOpen(false)} userId={JSON.parse(localStorage.getItem('user') || '{}').id} />\n  );\n}\n"
if 'IdCardModal open={idCardOpen}' not in s:
    # Use rfind to get last occurrence
    pos = s.rfind(CLOSE_OLD)
    if pos != -1:
        s = s[:pos] + CLOSE_NEW + s[pos + len(CLOSE_OLD):]
        changed = True
        print('OK: IdCardModal render added')
    else:
        print('MISS: closing not found')
else:
    print('SKIP: modal already present')

if changed:
    with open(GEO, 'w') as f:
        f.write(s)
    print('GeoAdmin.jsx updated.')
else:
    print('GeoAdmin.jsx – no changes.')
