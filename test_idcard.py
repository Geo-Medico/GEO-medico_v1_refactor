import urllib.request, json, sys

creds = {'email': 'admin@geomedico.com', 'password': 'Abhi&2014'}
req = urllib.request.Request(
    'https://geomedico.com/api/auth/login',
    data=json.dumps(creds).encode(),
    headers={'Content-Type': 'application/json'},
    method='POST'
)
try:
    r = urllib.request.urlopen(req)
    body = json.loads(r.read())
    token = body.get('token', body.get('accessToken', ''))
    print('TOKEN=' + token[:40] + '...')
    user_id = body.get('user', {}).get('id', '')
    print('USER_ID=' + str(user_id))
    
    if token and user_id:
        # Test id-card endpoint
        req2 = urllib.request.Request(
            f'https://geomedico.com/api/users/{user_id}/id-card',
            headers={'Authorization': f'Bearer {token}'},
            method='GET'
        )
        r2 = urllib.request.urlopen(req2)
        card = json.loads(r2.read())
        print('ID Card OK:', card.get('userIdCode'), card.get('name'))
        print('QR URL present:', bool(card.get('qrDataUrl')))
        print('QR URL length:', len(card.get('qrDataUrl', '')))
except Exception as e:
    print('ERROR:', e)
    if hasattr(e, 'read'):
        print('Response:', e.read().decode())
