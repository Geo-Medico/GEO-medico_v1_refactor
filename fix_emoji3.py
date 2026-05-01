#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Fix Landing.jsx stats useEffect with proper unicode."""

LANDING = '/opt/healthcare/frontend/src/pages/Landing.jsx'
with open(LANDING, 'r', encoding='utf-8', errors='replace') as f:
    src = f.read()

OLD_DOCTORS_EFFECT = """  useEffect(() => {
    api.get('/providers/directory').then((r) => {
      if (r.data?.providers?.length) setDoctors(r.data.providers);
    }).catch(() => {});
  }, []);"""

HOSPITAL_EMOJI = '\U0001F3E5'
EM_DASH = '\u2014'

NEW_DOCTORS_EFFECT = (
    "  useEffect(() => {\n"
    "    api.get('/providers/directory').then((r) => {\n"
    "      if (r.data?.providers?.length) setDoctors(r.data.providers);\n"
    "    }).catch(() => {});\n"
    "  }, []);\n"
    "\n"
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
    "            '" + HOSPITAL_EMOJI + " ' + d.totalBeds.toLocaleString() + '+ beds tracked across ' + d.hospitalCount + ' hospitals on GeoMedico'\n"
    "          );\n"
    "        }\n"
    "        if (d.topHospitals && d.topHospitals.length) {\n"
    "          d.topHospitals.slice(0, 5).forEach((h) => {\n"
    "            items.push('" + HOSPITAL_EMOJI + " ' + h.name + (h.city ? ', ' + h.city : '') + ' " + EM_DASH + " ' + h.beds + ' beds');\n"
    "          });\n"
    "        }\n"
    "        setBulletinItems(items);\n"
    "      }\n"
    "    }).catch(() => {});\n"
    "  }, []);"
)

if OLD_DOCTORS_EFFECT in src:
    src = src.replace(OLD_DOCTORS_EFFECT, NEW_DOCTORS_EFFECT, 1)
    print('OK stats useEffect written')
else:
    print('MISS - already replaced or changed')

with open(LANDING, 'w', encoding='utf-8') as f:
    f.write(src)
print('Done')
