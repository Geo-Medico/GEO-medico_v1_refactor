import re
with open('/opt/healthcare/frontend/src/i18n.js', encoding='utf-8') as f:
    content = f.read()
en_start = content.index('  en: {')
hi_start = content.index('  hi: {')
en_block = content[en_start:hi_start]
common_keys = re.findall(r"'(common\.[^']+)'", en_block)
print('common keys:', common_keys)
pt_keys = re.findall(r"'(pt\.[^']+)'", en_block)
print('pt keys count:', len(pt_keys))
print('pt keys sample:', pt_keys[:20])
