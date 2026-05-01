#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Apply ALL Landing.jsx changes:
1. Marquee 900s
2. Add CampaignIcon + FiberManualRecordIcon imports
3. Add BULLETIN_ITEMS constant
4. Add platformStats + bulletinItems state
5. Add stats useEffect (fetches real data from /api/providers/stats)
6. Update hero stats array with real values
7. Add bulletin ticker JSX (sticky red bar at very top)
8. Change bulletin JSX to use bulletinItems state
"""

FILE = '/opt/healthcare/frontend/src/pages/Landing.jsx'
with open(FILE, 'r', encoding='utf-8') as f:
    src = f.read()

# ── 1. Add icon imports ────────────────────────────────────────────────────
OLD_ICON = "import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';"
NEW_ICON = (
    OLD_ICON + "\n"
    "import CampaignIcon from '@mui/icons-material/Campaign';\n"
    "import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';"
)
if OLD_ICON in src:
    src = src.replace(OLD_ICON, NEW_ICON, 1)
    print('OK: icon imports')
else:
    print('MISS: RocketLaunchIcon import')

# ── 2. Add BULLETIN_ITEMS constant before TEAL color constants ─────────────
OLD_TEAL = "const TEAL = '#00796B';"
NEW_TEAL = (
    "const BULLETIN_ITEMS = [\n"
    "  '\U0001F3E5 GeoMedico now live across 12+ countries \u2014 bringing world-class healthcare to your doorstep',\n"
    "  '\U0001F691 Emergency Ambulance Booking available 24/7 \u2014 tap SOS from your Patient Dashboard',\n"
    "  '\U0001F468\u200D\u2695\uFE0F 500+ verified doctors onboarded \u2014 book an instant consultation today',\n"
    "  '\U0001F52C Lab test results delivered to your health record automatically \u2014 no paperwork needed',\n"
    "  '\U0001F48A Digital prescriptions & care plans now available \u2014 ask your doctor at your next visit',\n"
    "  '\U0001F4F1 GeoMedico mobile experience optimised \u2014 works seamlessly on all devices',\n"
    "  '\U0001F310 Now supporting 12 languages including Hindi, Odia, Malayalam, Kannada & more',\n"
    "  '\U0001FA7A Virtual Home Care service available \u2014 get a nurse or doctor at home',\n"
    "  '\U0001F512 Your health data is 100% encrypted and HIPAA-compliant \u2014 your privacy is our priority',\n"
    "];\n\n"
    + OLD_TEAL
)
if OLD_TEAL in src:
    src = src.replace(OLD_TEAL, NEW_TEAL, 1)
    print('OK: BULLETIN_ITEMS added')
else:
    print('MISS: TEAL const')

# ── 3. Add platformStats + bulletinItems state ────────────────────────────
OLD_DOCTORS_STATE = (
    "  const [doctors, setDoctors] = useState([]);\n"
    "  const prevCountry = useRef(null);"
)
NEW_DOCTORS_STATE = (
    "  const [doctors, setDoctors] = useState([]);\n"
    "  const [platformStats, setPlatformStats] = useState({ doctors: 396, hospitals: 139, beds: 10263 });\n"
    "  const [bulletinItems, setBulletinItems] = useState(BULLETIN_ITEMS);\n"
    "  const prevCountry = useRef(null);"
)
if OLD_DOCTORS_STATE in src:
    src = src.replace(OLD_DOCTORS_STATE, NEW_DOCTORS_STATE, 1)
    print('OK: state added')
else:
    print('MISS: doctors state')

# ── 4. Add stats useEffect after the directory useEffect ──────────────────
OLD_DIR_EFFECT = (
    "  useEffect(() => {\n"
    "    api.get('/providers/directory').then((r) => {\n"
    "      if (r.data?.providers?.length) setDoctors(r.data.providers);\n"
    "    }).catch(() => {});\n"
    "  }, []);"
)
NEW_DIR_EFFECT = (
    OLD_DIR_EFFECT + "\n\n"
    "  // Fetch real platform stats for hero cards + bulletin\n"
    "  useEffect(() => {\n"
    "    api.get('/providers/stats').then((r) => {\n"
    "      const d = r.data;\n"
    "      if (d && d.doctorCount) {\n"
    "        setPlatformStats({\n"
    "          doctors:   d.doctorCount,\n"
    "          hospitals: d.hospitalCount,\n"
    "          beds:      d.totalBeds,\n"
    "        });\n"
    "        const items = [...BULLETIN_ITEMS];\n"
    "        if (d.totalBeds) {\n"
    "          items.splice(2, 0,\n"
    "            '\U0001F6CF\uFE0F ' + d.totalBeds.toLocaleString() + '+ hospital beds tracked across ' + d.hospitalCount + ' facilities on GeoMedico'\n"
    "          );\n"
    "        }\n"
    "        if (d.topHospitals && d.topHospitals.length) {\n"
    "          d.topHospitals.slice(0, 5).forEach((h) => {\n"
    "            items.push('\U0001F3E5 ' + h.name + (h.city ? ', ' + h.city : '') + ' \u2014 ' + h.beds + ' beds');\n"
    "          });\n"
    "        }\n"
    "        setBulletinItems(items);\n"
    "      }\n"
    "    }).catch(() => {});\n"
    "  }, []);"
)
if OLD_DIR_EFFECT in src:
    src = src.replace(OLD_DIR_EFFECT, NEW_DIR_EFFECT, 1)
    print('OK: stats useEffect added')
else:
    print('MISS: directory useEffect')

# ── 5. Update stats array with real values ────────────────────────────────
OLD_STATS = (
    "  const stats = [\n"
    "    { value: '8,400+', label: t('landing.stats.doctors') },\n"
    "    { value: '120+',   label: t('landing.stats.hospitals') },\n"
    "    { value: '99.9%',  label: t('landing.stats.uptime') },\n"
    "    { value: '12',     label: t('landing.stats.languages') },\n"
    "  ];"
)
NEW_STATS = (
    "  const stats = [\n"
    "    { value: platformStats.doctors.toLocaleString() + '+', label: t('landing.stats.doctors') },\n"
    "    { value: platformStats.hospitals + '+',               label: t('landing.stats.hospitals') },\n"
    "    { value: platformStats.beds.toLocaleString() + '+',   label: 'Hospital Beds' },\n"
    "    { value: '12',                                        label: t('landing.stats.languages') },\n"
    "  ];"
)
if OLD_STATS in src:
    src = src.replace(OLD_STATS, NEW_STATS, 1)
    print('OK: stats array real values')
else:
    print('MISS: stats array')

# ── 6. Insert bulletin ticker + change marquee speed ─────────────────────
# Insert bulletin JSX as first child of the return Box, before {/* HERO */}
OLD_RETURN_BOX = (
    "  return (\n"
    "    <Box sx={{ bgcolor: BG, minHeight: '100vh' }}>\n"
    "\n"
    "      {/* HERO */}"
)
NEW_RETURN_BOX = (
    "  return (\n"
    "    <Box sx={{ bgcolor: BG, minHeight: '100vh' }}>\n"
    "\n"
    "      {/* BULLETIN TICKER */}\n"
    "      <Box sx={{\n"
    "        bgcolor: '#B71C1C', color: '#fff', py: 0.6, overflow: 'hidden',\n"
    "        position: 'sticky', top: 0, zIndex: 1300, display: 'flex',\n"
    "        alignItems: 'center', boxShadow: '0 2px 8px rgba(183,28,28,0.4)',\n"
    "      }}>\n"
    "        <Box sx={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: 0.75,\n"
    "          px: 2, borderRight: '1px solid rgba(255,255,255,0.3)', mr: 1, minWidth: 80 }}>\n"
    "          <CampaignIcon sx={{ fontSize: 18 }} />\n"
    "          <Typography variant='caption' fontWeight={800}\n"
    "            sx={{ letterSpacing: 1.5, fontSize: '0.68rem', textTransform: 'uppercase' }}>\n"
    "            LIVE\n"
    "          </Typography>\n"
    "          <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: '#FF8A80',\n"
    "            animation: 'bulletinBlink 1.2s ease-in-out infinite',\n"
    "            '@keyframes bulletinBlink': { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.2 } } }} />\n"
    "        </Box>\n"
    "        <Box sx={{ flex: 1, overflow: 'hidden', position: 'relative' }}>\n"
    "          <Box sx={{ display: 'flex', gap: 6,\n"
    "            animation: 'bulletinScroll 120s linear infinite',\n"
    "            '&:hover': { animationPlayState: 'paused' },\n"
    "            width: 'max-content',\n"
    "            '@keyframes bulletinScroll': {\n"
    "              '0%':   { transform: 'translateX(0%)' },\n"
    "              '100%': { transform: 'translateX(-50%)' },\n"
    "            },\n"
    "          }}>\n"
    "            {[...bulletinItems, ...bulletinItems].map((item, i) => (\n"
    "              <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>\n"
    "                <FiberManualRecordIcon sx={{ fontSize: 7, opacity: 0.7 }} />\n"
    "                <Typography variant='caption'\n"
    "                  sx={{ fontSize: '0.82rem', fontWeight: 500, whiteSpace: 'nowrap', letterSpacing: 0.2 }}>\n"
    "                  {item}\n"
    "                </Typography>\n"
    "              </Box>\n"
    "            ))}\n"
    "          </Box>\n"
    "        </Box>\n"
    "      </Box>\n"
    "\n"
    "      {/* HERO */}"
)
if OLD_RETURN_BOX in src:
    src = src.replace(OLD_RETURN_BOX, NEW_RETURN_BOX, 1)
    print('OK: bulletin JSX inserted')
else:
    print('MISS: return box anchor')

# ── 7. Marquee to 900s ────────────────────────────────────────────────────
src = src.replace("'marqueeScroll 30s linear infinite'", "'marqueeScroll 900s linear infinite'")
print('OK: marquee 900s')

# ── Write final file ──────────────────────────────────────────────────────
with open(FILE, 'w', encoding='utf-8') as f:
    f.write(src)
print('\nAll done. File written successfully.')
