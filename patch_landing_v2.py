path = "/opt/healthcare/frontend/src/pages/Landing.jsx"
with open(path, "r") as f:
    src = f.read()

# ── 1. Move ambulance to first position in allSections ──────────────────────
old_sections = """  const allSections = [
    { key: 'lab',         title: t('landing.sections.lab.title'),         icon: <ScienceIcon />,         chips: t('landing.sections.lab.chips',         { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=600&q=80' },
    { key: 'pharmacy',    title: t('landing.sections.pharmacy.title'),    icon: <InventoryIcon />,        chips: t('landing.sections.pharmacy.chips',    { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1582719478250-b6c033a2c451?auto=format&fit=crop&w=600&q=80' },
    { key: 'homeCare',    title: t('landing.sections.homeCare.title'),    icon: <HomeIcon />,             chips: t('landing.sections.homeCare.chips',    { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1584515933487-779824d29309?auto=format&fit=crop&w=600&q=80' },
    { key: 'virtualCare', title: t('landing.sections.virtualCare.title'), icon: <VideocamIcon />,         chips: t('landing.sections.virtualCare.chips', { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1584982751601-97dcc096659c?auto=format&fit=crop&w=600&q=80' },
    { key: 'insurance',   title: t('landing.sections.insurance.title'),   icon: <SecurityIcon />,         chips: t('landing.sections.insurance.chips',   { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=600&q=80' },
    { key: 'ambulance',   title: t('landing.sections.ambulance.title'),   icon: <LocalShippingIcon />,    chips: t('landing.sections.ambulance.chips',   { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1516574187841-cb9cc2ca948b?auto=format&fit=crop&w=600&q=80' },
    { key: 'urgentCare',  title: t('landing.sections.urgentCare.title'),  icon: <LocalHospitalIcon />,    chips: t('landing.sections.urgentCare.chips',  { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=600&q=80' },
    { key: 'rehab',       title: t('landing.sections.rehab.title'),       icon: <AccessibilityNewIcon />, chips: t('landing.sections.rehab.chips',       { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1549570652-97324981a6fd?auto=format&fit=crop&w=600&q=80' },
  ];"""

new_sections = """  const allSections = [
    { key: 'ambulance',   title: t('landing.sections.ambulance.title'),   icon: <LocalShippingIcon />,    chips: t('landing.sections.ambulance.chips',   { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1516574187841-cb9cc2ca948b?auto=format&fit=crop&w=600&q=80' },
    { key: 'lab',         title: t('landing.sections.lab.title'),         icon: <ScienceIcon />,         chips: t('landing.sections.lab.chips',         { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=600&q=80' },
    { key: 'pharmacy',    title: t('landing.sections.pharmacy.title'),    icon: <InventoryIcon />,        chips: t('landing.sections.pharmacy.chips',    { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1582719478250-b6c033a2c451?auto=format&fit=crop&w=600&q=80' },
    { key: 'homeCare',    title: t('landing.sections.homeCare.title'),    icon: <HomeIcon />,             chips: t('landing.sections.homeCare.chips',    { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1584515933487-779824d29309?auto=format&fit=crop&w=600&q=80' },
    { key: 'virtualCare', title: t('landing.sections.virtualCare.title'), icon: <VideocamIcon />,         chips: t('landing.sections.virtualCare.chips', { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1584982751601-97dcc096659c?auto=format&fit=crop&w=600&q=80' },
    { key: 'insurance',   title: t('landing.sections.insurance.title'),   icon: <SecurityIcon />,         chips: t('landing.sections.insurance.chips',   { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=600&q=80' },
    { key: 'urgentCare',  title: t('landing.sections.urgentCare.title'),  icon: <LocalHospitalIcon />,    chips: t('landing.sections.urgentCare.chips',  { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=600&q=80' },
    { key: 'rehab',       title: t('landing.sections.rehab.title'),       icon: <AccessibilityNewIcon />, chips: t('landing.sections.rehab.chips',       { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1549570652-97324981a6fd?auto=format&fit=crop&w=600&q=80' },
  ];"""

if old_sections in src:
    src = src.replace(old_sections, new_sections)
    print("OK: moved ambulance to first position")
else:
    print("ERROR: allSections pattern not found")

# ── 2. Add SOS emergency button in hero after the Register button ─────────────
old_hero_btns = """                <Button variant="outlined" size="large" onClick={() => navigate('/register')}
                  sx={{ color: '#fff', borderColor: 'rgba(255,255,255,0.5)', fontWeight: 600, px: 3,
                    '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.08)' } }}>
                  {t('landing.cta.register')}
                </Button>
              </Stack>"""

new_hero_btns = """                <Button variant="outlined" size="large" onClick={() => navigate('/register')}
                  sx={{ color: '#fff', borderColor: 'rgba(255,255,255,0.5)', fontWeight: 600, px: 3,
                    '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.08)' } }}>
                  {t('landing.cta.register')}
                </Button>
                <Button variant="contained" size="large" startIcon={<LocalShippingIcon />}
                  onClick={() => { window.location.href = '/ambulance'; }}
                  sx={{ bgcolor: '#D32F2F', color: '#fff', fontWeight: 700, px: 3, py: 1.4, borderRadius: 2,
                    '&:hover': { bgcolor: '#B71C1C' }, boxShadow: '0 4px 20px rgba(211,47,47,0.5)',
                    animation: 'sosPulse 2s ease-in-out infinite',
                    '@keyframes sosPulse': {
                      '0%,100%': { boxShadow: '0 4px 20px rgba(211,47,47,0.5)' },
                      '50%': { boxShadow: '0 4px 32px rgba(211,47,47,0.9)' },
                    },
                  }}>
                  🚑 Emergency Ambulance
                </Button>
              </Stack>"""

if old_hero_btns in src:
    src = src.replace(old_hero_btns, new_hero_btns)
    print("OK: added SOS button to hero")
else:
    print("ERROR: hero buttons pattern not found")

with open(path, "w") as f:
    f.write(src)
print("Done")
