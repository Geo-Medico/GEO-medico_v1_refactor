FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(FILE, 'r') as f:
    content = f.read()

old = "              {t('pt.dash.appointments')}</Typography>"
new = "              <Typography variant=\"h6\" fontWeight={700}>{t('pt.dash.appointments')}</Typography>"
if old in content:
    content = content.replace(old, new, 1)
    print('OK: fixed Appointments header')
else:
    print('MISS: already fixed or different text')

with open(FILE, 'w') as f:
    f.write(content)
print('Done')
