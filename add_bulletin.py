#!/usr/bin/env python3
"""
Add a sticky bulletin ticker at the very top of Landing.jsx,
above the hero section. Scrolls left-to-right with health announcements.
Admin-configurable items are hardcoded for now (easy to swap to API).
"""
FILE = '/opt/healthcare/frontend/src/pages/Landing.jsx'
with open(FILE, 'r') as f:
    src = f.read()

# ── 1. Add CampaignIcon import ────────────────────────────────────────────
OLD_ICON = "import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';"
NEW_ICON = (OLD_ICON +
    "\nimport CampaignIcon from '@mui/icons-material/Campaign';"
    "\nimport FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';")
if OLD_ICON in src:
    src = src.replace(OLD_ICON, NEW_ICON, 1); print('OK: icon imports')
else: print('MISS: RocketLaunchIcon import')

# ── 2. Add BULLETIN_ITEMS constant after GEO_CONFIG block ─────────────────
OLD_CONST = "const TEAL = '#00796B';"
NEW_CONST = """const BULLETIN_ITEMS = [
  '🏥 GeoMedico now live across 12+ countries — bringing world-class healthcare to your doorstep',
  '🚑 Emergency Ambulance Booking available 24/7 — tap SOS from your Patient Dashboard',
  '👨‍⚕️ 500+ verified doctors onboarded — book an instant consultation today',
  '🔬 Lab test results delivered to your health record automatically — no paperwork needed',
  '💊 Digital prescriptions & care plans now available — ask your doctor at your next visit',
  '📱 GeoMedico mobile experience optimised — works seamlessly on all devices',
  '🌐 Now supporting 12 languages including Hindi, Odia, Malayalam, Kannada & more',
  '🩺 Virtual Home Care service available — get a nurse or doctor at home',
  '🔐 Your health data is 100% encrypted and HIPAA-compliant — your privacy is our priority',
];

""" + OLD_CONST
if OLD_CONST in src:
    src = src.replace(OLD_CONST, NEW_CONST, 1); print('OK: BULLETIN_ITEMS added')
else: print('MISS: TEAL const')

# ── 3. Insert the bulletin bar JSX as the FIRST child inside return Box ────
OLD_RETURN_BOX = """  return (
    <Box sx={{ bgcolor: BG, minHeight: '100vh' }}>

      {/* HERO */}"""

NEW_RETURN_BOX = """  return (
    <Box sx={{ bgcolor: BG, minHeight: '100vh' }}>

      {/* ── BULLETIN TICKER ───────────────────────────────────────────── */}
      <Box sx={{
        bgcolor: '#B71C1C',
        color: '#fff',
        py: 0.6,
        overflow: 'hidden',
        position: 'sticky',
        top: 0,
        zIndex: 1300,
        display: 'flex',
        alignItems: 'center',
        boxShadow: '0 2px 8px rgba(183,28,28,0.4)',
      }}>
        {/* LIVE label */}
        <Box sx={{
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          gap: 0.75,
          px: 2,
          borderRight: '1px solid rgba(255,255,255,0.3)',
          mr: 1,
          minWidth: 80,
        }}>
          <CampaignIcon sx={{ fontSize: 18 }} />
          <Typography variant="caption" fontWeight={800} sx={{ letterSpacing: 1.5, fontSize: '0.68rem', textTransform: 'uppercase' }}>
            LIVE
          </Typography>
          <Box sx={{
            width: 7, height: 7, borderRadius: '50%', bgcolor: '#FF8A80',
            animation: 'bulletinBlink 1.2s ease-in-out infinite',
            '@keyframes bulletinBlink': { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.2 } },
          }} />
        </Box>

        {/* Scrolling text */}
        <Box sx={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
          <Box sx={{
            display: 'flex',
            gap: 6,
            animation: 'bulletinScroll 55s linear infinite',
            '&:hover': { animationPlayState: 'paused' },
            width: 'max-content',
            '@keyframes bulletinScroll': {
              '0%':   { transform: 'translateX(0%)' },
              '100%': { transform: 'translateX(-50%)' },
            },
          }}>
            {[...BULLETIN_ITEMS, ...BULLETIN_ITEMS].map((item, i) => (
              <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
                <FiberManualRecordIcon sx={{ fontSize: 7, opacity: 0.7 }} />
                <Typography variant="caption" sx={{ fontSize: '0.82rem', fontWeight: 500, whiteSpace: 'nowrap', letterSpacing: 0.2 }}>
                  {item}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>
      </Box>

      {/* HERO */}"""

if OLD_RETURN_BOX in src:
    src = src.replace(OLD_RETURN_BOX, NEW_RETURN_BOX, 1); print('OK: bulletin bar inserted')
else: print('MISS: return box anchor')

with open(FILE, 'w') as f:
    f.write(src)
print('\nDone.')
