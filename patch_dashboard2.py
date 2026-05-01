FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(FILE, 'r') as f:
    content = f.read()

changes = 0
old1 = '<Typography variant="subtitle2" fontWeight={700}>Overall Report</Typography>'
new1 = "<Typography variant=\"subtitle2\" fontWeight={700}>{t('pt.dash.overallReport')}</Typography>"
if old1 in content:
    content = content.replace(old1, new1, 1)
    print('OK: Overall Report')
    changes += 1
else:
    print('MISS: Overall Report')

old2 = '                  Care Plan Subscriptions\n                </Typography>'
new2 = "                  {t('pt.dash.carePlanSubs')}\n                </Typography>"
if old2 in content:
    content = content.replace(old2, new2, 1)
    print('OK: Care Plan Subscriptions')
    changes += 1
else:
    print('MISS: Care Plan Subscriptions')

with open(FILE, 'w') as f:
    f.write(content)
print(f'Done. {changes} changes.')
