import re
with open('C:/Myproject/geo_medmain/i18n_current.js', encoding='utf-8') as f:
    content = f.read()
en_start = content.index('  en: {')
hi_start = content.index('  hi: {')
en_block = content[en_start:hi_start]
common_keys = re.findall(r"'(common\.[^']+)'", en_block)
print('common keys:', common_keys)
pt_keys = re.findall(r"'(pt\.[^']+)'", en_block)
print('pt keys:', pt_keys[:30])
