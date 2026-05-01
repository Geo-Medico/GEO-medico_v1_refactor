#!/usr/bin/env python3
"""
Patch Landing.jsx + providers.js:
1. Marquee 900s
2. Add /api/providers/stats backend endpoint
3. Landing: real doctor/hospital/bed counts from API
4. Bulletin: dynamic items including top hospital bed data
"""
import subprocess, re

# ─── 1. Marquee speed → 900s ───────────────────────────────────────────────
LANDING = '/opt/healthcare/frontend/src/pages/Landing.jsx'
r = subprocess.run(['sed', '-i', 's/marqueeScroll 800s linear/marqueeScroll 900s linear/', LANDING])
print('OK marquee 900s' if r.returncode == 0 else 'FAIL marquee')

# ─── 2. Add /stats route to provider-service providers.js ─────────────────
PROVIDERS_JS = '/opt/healthcare/services/provider-service/src/routes/providers.js'
with open(PROVIDERS_JS, 'r') as f:
    psrc = f.read()

STATS_ROUTE = '''
// ── GET /api/providers/stats  (public — used by landing page) ─────────────
router.get('/stats', async (req, res) => {
  try {
    const { pool } = require('../config/database');
    const [docRes, hospRes, bedsRes, topHospRes] = await Promise.all([
      pool.query("SELECT count(*) FROM providers WHERE type='doctor' AND is_active=true"),
      pool.query("SELECT count(*) FROM providers WHERE type='hospital' AND is_active=true"),
      pool.query("SELECT count(*) FROM department_beds WHERE is_active=true"),
      pool.query(`
        SELECT p.name, p.city, count(db.id)::int AS beds
        FROM providers p
        JOIN department_beds db ON db.hospital_provider_id = p.id AND db.is_active = true
        WHERE p.type = 'hospital'
        GROUP BY p.id, p.name, p.city
        ORDER BY beds DESC
        LIMIT 8
      `),
    ]);
    res.json({
      doctorCount:   parseInt(docRes.rows[0].count,  10),
      hospitalCount: parseInt(hospRes.rows[0].count, 10),
      totalBeds:     parseInt(bedsRes.rows[0].count, 10),
      topHospitals:  topHospRes.rows,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

'''

# Insert before the first router.get('/directory', ...) line
if "router.get('/stats'," not in psrc:
    psrc = psrc.replace("router.get('/directory',", STATS_ROUTE + "router.get('/directory',", 1)
    with open(PROVIDERS_JS, 'w') as f:
        f.write(psrc)
    print('OK providers /stats added')
else:
    print('SKIP /stats already exists')

# ─── 3. Patch Landing.jsx ──────────────────────────────────────────────────
with open(LANDING, 'r') as f:
    src = f.read()

# 3a. Add platformStats + bulletinItems state after [doctors, setDoctors]
OLD_DOCTORS_STATE = "  const [doctors, setDoctors] = useState([]);\n  const prevCountry = useRef(null);"
NEW_DOCTORS_STATE = """  const [doctors, setDoctors] = useState([]);
  const [platformStats, setPlatformStats] = useState({ doctors: 396, hospitals: 139, beds: 10263 });
  const [bulletinItems, setBulletinItems] = useState(BULLETIN_ITEMS);
  const prevCountry = useRef(null);"""

if OLD_DOCTORS_STATE in src:
    src = src.replace(OLD_DOCTORS_STATE, NEW_DOCTORS_STATE, 1)
    print('OK state added')
else:
    print('MISS doctors state')

# 3b. Add stats fetch useEffect right after the doctors useEffect
OLD_DOCTORS_EFFECT = """  useEffect(() => {
    api.get('/providers/directory').then((r) => {
      if (r.data?.providers?.length) setDoctors(r.data.providers);
    }).catch(() => {});
  }, []);"""

NEW_DOCTORS_EFFECT = """  useEffect(() => {
    api.get('/providers/directory').then((r) => {
      if (r.data?.providers?.length) setDoctors(r.data.providers);
    }).catch(() => {});
  }, []);

  // Fetch real platform stats (doctors, hospitals, beds) for hero + bulletin
  useEffect(() => {
    api.get('/providers/stats').then((r) => {
      const d = r.data;
      if (d && d.doctorCount) {
        setPlatformStats({
          doctors:   d.doctorCount,
          hospitals: d.hospitalCount,
          beds:      d.totalBeds,
        });
        // Build dynamic bulletin: base items + top hospital bed lines
        const items = [...BULLETIN_ITEMS];
        if (d.totalBeds) {
          items.splice(2, 0,
            `\uD83D\uDECF\uFE0F ${d.totalBeds.toLocaleString()}+ hospital beds tracked across ${d.hospitalCount} facilities — real-time availability on GeoMedico`
          );
        }
        if (d.topHospitals && d.topHospitals.length) {
          d.topHospitals.slice(0, 5).forEach((h) => {
            items.push(`\uD83C\uDFE5 ${h.name}${h.city ? ', ' + h.city : ''} — ${h.beds} beds registered on GeoMedico`);
          });
        }
        setBulletinItems(items);
      }
    }).catch(() => {});
  }, []);"""

if OLD_DOCTORS_EFFECT in src:
    src = src.replace(OLD_DOCTORS_EFFECT, NEW_DOCTORS_EFFECT, 1)
    print('OK stats useEffect added')
else:
    print('MISS doctors useEffect')

# 3c. Replace hardcoded stats with real values from platformStats
OLD_STATS = """  const stats = [
    { value: '8,400+', label: t('landing.stats.doctors') },
    { value: '120+',   label: t('landing.stats.hospitals') },
    { value: '99.9%',  label: t('landing.stats.uptime') },
    { value: '12',     label: t('landing.stats.languages') },
  ];"""

NEW_STATS = """  const stats = [
    { value: platformStats.doctors.toLocaleString() + '+', label: t('landing.stats.doctors') },
    { value: platformStats.hospitals + '+',               label: t('landing.stats.hospitals') },
    { value: platformStats.beds.toLocaleString() + '+',   label: 'Hospital Beds' },
    { value: '12',                                        label: t('landing.stats.languages') },
  ];"""

if OLD_STATS in src:
    src = src.replace(OLD_STATS, NEW_STATS, 1)
    print('OK stats array updated')
else:
    print('MISS stats array')

# 3d. Change bulletin JSX to use bulletinItems state instead of BULLETIN_ITEMS
OLD_BULLETIN_MAP = "{[...BULLETIN_ITEMS, ...BULLETIN_ITEMS].map((item, i) => ("
NEW_BULLETIN_MAP = "{[...bulletinItems, ...bulletinItems].map((item, i) => ("
if OLD_BULLETIN_MAP in src:
    src = src.replace(OLD_BULLETIN_MAP, NEW_BULLETIN_MAP, 1)
    print('OK bulletin uses state')
else:
    print('MISS bulletin map')

with open(LANDING, 'w') as f:
    f.write(src)
print('\nLanding patch done.')

# ─── 4. Restart provider-service container ────────────────────────────────
r2 = subprocess.run(['docker', 'restart', 'healthcare-provider-service-1'],
                    capture_output=True, text=True)
print('Provider restart:', r2.stdout.strip() or r2.stderr.strip())
