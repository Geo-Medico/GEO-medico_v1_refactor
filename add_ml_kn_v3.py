#!/usr/bin/env python3
"""
Add Malayalam (ml) and Kannada (kn) translation blocks to i18n.js
Strips all CR characters first, works in pure LF, then re-adds CR only if needed.
"""
import re, time, sys
from deep_translator import GoogleTranslator

FILE = '/opt/healthcare/frontend/src/i18n.js'

with open(FILE, 'rb') as f:
    raw = f.read()

# Normalise to LF only (strip all \r)
content = raw.replace(b'\r\n', b'\n').replace(b'\r', b'\n').decode('utf-8')

# Write back normalised (LF only) so the inserted block won't have mixed endings
with open(FILE, 'w', encoding='utf-8', newline='\n') as f:
    f.write(content)

# ── Extract English keys ─────────────────────────────────────────────────────
en_start = content.index('  en: {')
hi_start = content.index('  hi: {')
en_block = content[en_start:hi_start]
kv_pattern = re.compile(r"'([^']+)'\s*:\s*'((?:[^'\\]|\\.)*)'")
kv_pairs = kv_pattern.findall(en_block)
print(f'Found {len(kv_pairs)} English keys')

def translate_block(lang_code, lang_name):
    translator = GoogleTranslator(source='en', target=lang_code)
    lines = []
    errors = 0
    batch_size = 30
    for i in range(0, len(kv_pairs), batch_size):
        batch = kv_pairs[i:i+batch_size]
        for key, value in batch:
            if not value.strip():
                lines.append(f"      '{key}': '',")
                continue
            if value.startswith('http') or value.startswith('/') or re.match(r'^\s*\{.*\}\s*$', value):
                lines.append(f"      '{key}': '{value}',")
                continue
            # Protect {{interpolation}} tokens
            placeholders = re.findall(r'\{\{[^}]+\}\}', value)
            safe_value = value
            tokens = {}
            for idx, ph in enumerate(placeholders):
                tok = f'XPHX{idx}X'
                tokens[tok] = ph
                safe_value = safe_value.replace(ph, tok)
            try:
                translated = translator.translate(safe_value) or safe_value
                for tok, ph in tokens.items():
                    translated = translated.replace(tok, ph)
                # Escape single quotes and remove any stray newlines/CRs
                translated = translated.replace('\r', '').replace('\n', ' ').replace("'", "\\'")
                lines.append(f"      '{key}': '{translated}',")
            except Exception as e:
                errors += 1
                escaped = value.replace("'", "\\'")
                lines.append(f"      '{key}': '{escaped}',")
        time.sleep(0.3)
        done = min(i + batch_size, len(kv_pairs))
        print(f'  {lang_name}: {done}/{len(kv_pairs)} done...', flush=True)
    print(f'  {lang_name}: {errors} errors (fell back to English)')
    body = '\n'.join(lines)
    return f"  {lang_code}: {{\n\n    translation: {{\n\n{body}\n\n    }},\n\n  }},\n"

print('Translating to Malayalam (ml)...')
ml_block = translate_block('ml', 'Malayalam')

print('Translating to Kannada (kn)...')
kn_block = translate_block('kn', 'Kannada')

# ── Find insertion point: the `};` that closes the resources object ───────────
# Look for `\n};\n` followed by whitespace/blank lines then `i18n`
m = re.search(r'(\n\};\n)(\s*\ni18n)', content, re.DOTALL)
if not m:
    print('ERROR: insertion marker not found')
    # Show last 10 lines of resources for debugging
    idx = content.rfind('\n};')
    print(repr(content[idx-50:idx+30]))
    sys.exit(1)

insert_at = m.start(2)  # insert before the blank lines + 'i18n'
new_content = content[:insert_at] + '\n' + ml_block + '\n' + kn_block + content[insert_at:]

with open(FILE, 'w', encoding='utf-8', newline='\n') as f:
    f.write(new_content)

print(f'\nDone! i18n.js updated with ml and kn blocks')

# Quick verify
with open(FILE, 'r') as f:
    verify = f.read()
langs = re.findall(r'^\s{2}([a-z]{2}): \{', verify, re.MULTILINE)
print(f'Language blocks present: {langs}')
