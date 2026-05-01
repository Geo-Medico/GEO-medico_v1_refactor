import re
with open('/opt/healthcare/frontend/src/i18n.js') as f:
    content = f.read()
en_start = content.index('  en: {')
hi_start = content.index('  hi: {')
en_block = content[en_start:hi_start]
keys = re.findall(r"'(dashboard\.[^']+)'", en_block)
print('dashboard keys:', keys)
