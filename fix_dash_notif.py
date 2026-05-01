FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(FILE, 'r') as f:
    content = f.read()

# Fix Notifications header (same issue as Appointments)
old = "              {t('pt.dash.notifications')}</Typography>"
new = '              <Typography variant="h6" fontWeight={700}>{t(\'pt.dash.notifications\')}</Typography>'
if old in content:
    content = content.replace(old, new, 1)
    print('OK: fixed Notifications header')
else:
    print('MISS: Notifications header already fixed')

with open(FILE, 'w') as f:
    f.write(content)
print('Done')
