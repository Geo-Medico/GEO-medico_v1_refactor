import json
with open('/opt/healthcare/frontend/package.json','r') as f:
    p = json.load(f)
if 'socket.io-client' not in p.get('dependencies', {}):
    p.setdefault('dependencies', {})['socket.io-client'] = '^4.7.5'
    with open('/opt/healthcare/frontend/package.json','w') as f:
        json.dump(p, f, indent=2)
    print('added socket.io-client ^4.7.5')
else:
    print('already present: ' + p['dependencies']['socket.io-client'])
