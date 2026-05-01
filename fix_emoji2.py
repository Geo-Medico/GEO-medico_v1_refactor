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

NEW_DOCTORS_EFFECT = """  useEffect(() => {
    api.get('/providers/directory').then((r) => {
      if (r.data?.providers?.length) setDoctors(r.data.providers);
    }).catch(() => {});
  }, []);

  // Fetch real platform stats for hero cards + bulletin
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
            '\u{1F3E5} ' + d.totalBeds.toLocaleString() + '+ hospital beds tracked across ' + d.hospitalCount + ' facilities on GeoMedico'
          );
        }
        if (d.topHospitals && d.topHospitals.length) {
          d.topHospitals.slice(0, 5).forEach((h) => {
            items.push('\u{1F3E5} ' + h.name + (h.city ? ', ' + h.city : '') + ' \u2014 ' + h.beds + ' beds on GeoMedico');
          });
        }
        setBulletinItems(items);
      }
    }).catch(() => {});
  }, []);"""

if OLD_DOCTORS_EFFECT in src:
    src = src.replace(OLD_DOCTORS_EFFECT, NEW_DOCTORS_EFFECT, 1)
    print('OK stats useEffect written')
else:
    print('MISS')

with open(LANDING, 'w', encoding='utf-8') as f:
    f.write(src)
print('Done')
