#!/usr/bin/env python3
import json, subprocess

with open('/opt/healthcare/services/user-service/package.json') as f:
    d = json.load(f)
deps = {**d.get('dependencies', {}), **d.get('devDependencies', {})}
print('QR/relevant:', [k for k in deps if any(x in k for x in ['qr', 'canvas', 'crypto', 'nodemailer'])])
print('\nAll deps:')
for k, v in sorted(deps.items()):
    print(f'  {k}: {v}')

# Check if qrcode is installed in node_modules
r = subprocess.run(['ls', '/opt/healthcare/services/user-service/node_modules/'], capture_output=True, text=True)
qr_installed = [x for x in r.stdout.split('\n') if 'qr' in x.lower()]
print('\nqrcode in node_modules:', qr_installed)
