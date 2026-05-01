#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Fix Landing.jsx emoji encoding and write file properly."""
import subprocess

LANDING = '/opt/healthcare/frontend/src/pages/Landing.jsx'
with open(LANDING, 'r', encoding='utf-8', errors='replace') as f:
    src = f.read()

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
        const items = [...BULLETIN_ITEMS];
        if (d.totalBeds) {
          items.splice(2, 0,
            '\uD83C\uDFE5 ' + d.totalBeds.toLocaleString() + '+ hospital beds tracked across ' + d.hospitalCount + ' facilities on GeoMedico'
          );
        }
        if (d.topHospitals && d.topHospitals.length) {
          d.topHospitals.slice(0, 5).forEach((h) => {
            items.push('\uD83C\uDFE5 ' + h.name + (h.city ? ', ' + h.city : '') + ' \u2014 ' + h.beds + ' beds on GeoMedico');
          });
        }
        setBulletinItems(items);
      }
    }).catch(() => {});
  }, []);"""

if OLD_DOCTORS_EFFECT in src:
    src = src.replace(OLD_DOCTORS_EFFECT, NEW_DOCTORS_EFFECT, 1)
    print('OK stats useEffect replaced')
else:
    print('MISS - checking what is there:')
    idx = src.find('providers/directory')
    print(repr(src[idx-50:idx+200]))

# Write back safely
with open(LANDING, 'w', encoding='utf-8') as f:
    f.write(src)
print('File written OK')
