import subprocess, json, urllib.request

# Test qrcode package inside user-service container
r = subprocess.run(
    ['docker', 'exec', 'healthcare-user-service-1', 'node', '-e',
     "const qr=require('qrcode'); qr.toDataURL('https://geomedico.com/qr-login?t=test').then(d=>console.log('OK len='+d.length)).catch(e=>console.log('ERR:'+e.message))"],
    capture_output=True, text=True
)
print('qrcode test:', r.stdout.strip(), r.stderr.strip())

# Test id-card route exists in users.js
r2 = subprocess.run(
    ['docker', 'exec', 'healthcare-user-service-1', 'grep', '-n', 'id-card', '/app/src/routes/users.js'],
    capture_output=True, text=True
)
print('id-card route in users.js:', r2.stdout.strip())

# Test qr-request route exists in auth.js
r3 = subprocess.run(
    ['docker', 'exec', 'healthcare-user-service-1', 'grep', '-n', 'qr-request', '/app/src/routes/auth.js'],
    capture_output=True, text=True
)
print('qr-request route in auth.js:', r3.stdout.strip())
