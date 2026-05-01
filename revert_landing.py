path = "/opt/healthcare/frontend/src/pages/Landing.jsx"
with open(path, "r") as f:
    src = f.read()

# ── 1. Restore allSections order (ambulance back to position 6) ──────────────
old_sections = """  const allSections = [
    { key: 'ambulance',   title: t('landing.sections.ambulance.title'),   icon: <LocalShippingIcon />,    chips: t('landing.sections.ambulance.chips',   { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1516574187841-cb9cc2ca948b?auto=format&fit=crop&w=600&q=80' },
    { key: 'lab',         title: t('landing.sections.lab.title'),         icon: <ScienceIcon />,         chips: t('landing.sections.lab.chips',         { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=600&q=80' },
    { key: 'pharmacy',    title: t('landing.sections.pharmacy.title'),    icon: <InventoryIcon />,        chips: t('landing.sections.pharmacy.chips',    { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1582719478250-b6c033a2c451?auto=format&fit=crop&w=600&q=80' },
    { key: 'homeCare',    title: t('landing.sections.homeCare.title'),    icon: <HomeIcon />,             chips: t('landing.sections.homeCare.chips',    { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1584515933487-779824d29309?auto=format&fit=crop&w=600&q=80' },
    { key: 'virtualCare', title: t('landing.sections.virtualCare.title'), icon: <VideocamIcon />,         chips: t('landing.sections.virtualCare.chips', { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1584982751601-97dcc096659c?auto=format&fit=crop&w=600&q=80' },
    { key: 'insurance',   title: t('landing.sections.insurance.title'),   icon: <SecurityIcon />,         chips: t('landing.sections.insurance.chips',   { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=600&q=80' },
    { key: 'urgentCare',  title: t('landing.sections.urgentCare.title'),  icon: <LocalHospitalIcon />,    chips: t('landing.sections.urgentCare.chips',  { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=600&q=80' },
    { key: 'rehab',       title: t('landing.sections.rehab.title'),       icon: <AccessibilityNewIcon />, chips: t('landing.sections.rehab.chips',       { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1549570652-97324981a6fd?auto=format&fit=crop&w=600&q=80' },
  ];"""

new_sections = """  const allSections = [
    { key: 'lab',         title: t('landing.sections.lab.title'),         icon: <ScienceIcon />,         chips: t('landing.sections.lab.chips',         { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=600&q=80' },
    { key: 'pharmacy',    title: t('landing.sections.pharmacy.title'),    icon: <InventoryIcon />,        chips: t('landing.sections.pharmacy.chips',    { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1582719478250-b6c033a2c451?auto=format&fit=crop&w=600&q=80' },
    { key: 'homeCare',    title: t('landing.sections.homeCare.title'),    icon: <HomeIcon />,             chips: t('landing.sections.homeCare.chips',    { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1584515933487-779824d29309?auto=format&fit=crop&w=600&q=80' },
    { key: 'virtualCare', title: t('landing.sections.virtualCare.title'), icon: <VideocamIcon />,         chips: t('landing.sections.virtualCare.chips', { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1584982751601-97dcc096659c?auto=format&fit=crop&w=600&q=80' },
    { key: 'insurance',   title: t('landing.sections.insurance.title'),   icon: <SecurityIcon />,         chips: t('landing.sections.insurance.chips',   { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=600&q=80' },
    { key: 'ambulance',   title: t('landing.sections.ambulance.title'),   icon: <LocalShippingIcon />,    chips: t('landing.sections.ambulance.chips',   { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1516574187841-cb9cc2ca948b?auto=format&fit=crop&w=600&q=80' },
    { key: 'urgentCare',  title: t('landing.sections.urgentCare.title'),  icon: <LocalHospitalIcon />,    chips: t('landing.sections.urgentCare.chips',  { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=600&q=80' },
    { key: 'rehab',       title: t('landing.sections.rehab.title'),       icon: <AccessibilityNewIcon />, chips: t('landing.sections.rehab.chips',       { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1549570652-97324981a6fd?auto=format&fit=crop&w=600&q=80' },
  ];"""

if old_sections in src:
    src = src.replace(old_sections, new_sections)
    print("OK: restored allSections order")
else:
    print("ERROR: allSections pattern not found")

# ── 2. Remove SOS button from hero ──────────────────────────────────────────
import re

sos_block = """                <Button variant="contained" size="large" startIcon={<LocalShippingIcon />}
                  onClick={() => { window.location.href = '/ambulance'; }}
                  sx={{ bgcolor: '#D32F2F', color: '#fff', fontWeight: 700, px: 3, py: 1.4, borderRadius: 2,
                    '&:hover': { bgcolor: '#B71C1C' }, boxShadow: '0 4px 20px rgba(211,47,47,0.5)',
                    animation: 'sosPulse 2s ease-in-out infinite',
                    '@keyframes sosPulse': {
                      '0%,100%': { boxShadow: '0 4px 20px rgba(211,47,47,0.5)' },
                      '50%': { boxShadow: '0 4px 32px rgba(211,47,47,0.9)' },
                    },
                  }}>
                  \U0001f691 Emergency Ambulance
                </Button>
"""

if sos_block in src:
    src = src.replace(sos_block, "")
    print("OK: removed SOS hero button")
else:
    print("ERROR: SOS block not found — trying line scan")
    lines = src.split("\n")
    in_sos = False
    new_lines = []
    skip_count = 0
    for i, line in enumerate(lines):
        if "bgcolor: '#D32F2F'" in line or ("startIcon={<LocalShippingIcon" in line and "Emergency" in "".join(lines[i:i+15])):
            in_sos = True
        if in_sos:
            if "Emergency Ambulance" in line and "</Button>" in "".join(lines[i:i+3]):
                # find end
                for j in range(i, min(i+5, len(lines))):
                    if "</Button>" in lines[j]:
                        skip_count = j - i + 1
                        break
                in_sos = False
                continue
            skip_count -= 1
            if skip_count > 0:
                continue
            in_sos = False
        new_lines.append(line)
    src = "\n".join(new_lines)

# ── 3. Revert onClick on section cards (remove ambulance condition) ──────────
old_onclick = "                onClick={sec.key === 'lab' ? () => navigate('/lab-partner') : sec.key === 'ambulance' ? () => { window.location.href = '/ambulance'; } : undefined}"
new_onclick = "                onClick={sec.key === 'lab' ? () => navigate('/lab-partner') : undefined}"

if old_onclick in src:
    src = src.replace(old_onclick, new_onclick)
    print("OK: reverted onClick on section cards")
else:
    print("ERROR: onClick pattern not found")

# ── 4. Revert cursor style on section cards ────────────────────────────────
old_cursor = "                  cursor: (sec.key === 'lab' || sec.key === 'ambulance') ? 'pointer' : 'default',"
new_cursor = "                  cursor: sec.key === 'lab' ? 'pointer' : 'default',"

if old_cursor in src:
    src = src.replace(old_cursor, new_cursor)
    print("OK: reverted cursor style")
else:
    print("ERROR: cursor pattern not found")

with open(path, "w") as f:
    f.write(src)
print("Landing.jsx done")
