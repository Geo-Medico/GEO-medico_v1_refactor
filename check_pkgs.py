#!/usr/bin/env python3
import json

with open('/opt/healthcare/frontend/package.json') as f:
    d = json.load(f)

deps = d.get('dependencies', {})
dev = d.get('devDependencies', {})
all_deps = {**deps, **dev}

qr_pkgs = [k for k in all_deps if any(x in k.lower() for x in ['qr', 'canvas', 'pdf', 'print'])]
print('QR/PDF packages:', qr_pkgs)

print('\nAll packages:')
for k in sorted(all_deps.keys()):
    print(' ', k)
