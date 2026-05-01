#!/usr/bin/env python3
"""
Insert pre-built ml and kn blocks into i18n.js
(handles CRLF line endings)
"""
import re, time, sys
from deep_translator import GoogleTranslator

FILE = '/opt/healthcare/frontend/src/i18n.js'

with open(FILE, 'rb') as f:
    raw = f.read()

# Detect line ending
crlf = b'\r\n' in raw
le = b'\r\n' if crlf else b'\n'
content = raw.decode('utf-8')

# ── Extract English keys ─────────────────────────────────────────────────────
en_start = content.index("  en: {")
hi_start = content.index("  hi: {")
en_block = content[en_start:hi_start]
kv_pattern = re.compile(r"'([^']+)'\s*:\s*'((?:[^'\\]|\\.)*)'")
kv_pairs = kv_pattern.findall(en_block)
print(f"Found {len(kv_pairs)} keys in the English block")

def build_block(lang_code, lang_name):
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
            placeholders = re.findall(r'\{\{[^}]+\}\}', value)
            safe_value = value
            tokens = {}
            for idx, ph in enumerate(placeholders):
                token = f'XPHX{idx}X'
                tokens[token] = ph
                safe_value = safe_value.replace(ph, token)
            try:
                translated = translator.translate(safe_value) or safe_value
                for token, ph in tokens.items():
                    translated = translated.replace(token, ph)
                translated = translated.replace("'", "\\'")
                lines.append(f"      '{key}': '{translated}',")
            except Exception as e:
                errors += 1
                escaped = value.replace("'", "\\'")
                lines.append(f"      '{key}': '{escaped}',")
        time.sleep(0.3)
        done = min(i + batch_size, len(kv_pairs))
        print(f"  {lang_name}: {done}/{len(kv_pairs)} done...", flush=True)
    print(f"  {lang_name}: {errors} errors")
    return "\n".join(lines)

print("Translating to Malayalam (ml)...")
ml_lines = build_block('ml', 'Malayalam')
print("Translating to Kannada (kn)...")
kn_lines = build_block('kn', 'Kannada')

ml_block = f"\n  ml: {{\n\n    translation: {{\n\n{ml_lines}\n\n    }},\n\n  }},\n"
kn_block = f"\n  kn: {{\n\n    translation: {{\n\n{kn_lines}\n\n    }},\n\n  }},\n"

# Find the closing `};` of the resources object
# It looks like:  \n};\r\n\r\n\r\ni18n
# Use a regex to find `};\n` followed by blank lines then `i18n`
marker_re = re.compile(r'(\n\};\r?\n(?:\r?\n)*)(i18n\s)', re.DOTALL)
m = marker_re.search(content)
if m:
    insert_pos = m.start(2)  # insert right before 'i18n'
    content = content[:insert_pos] + ml_block + kn_block + "\n" + content[insert_pos:]
    # Normalise to original line endings
    if crlf:
        content = content.replace('\r\n', '\n').replace('\n', '\r\n')
    with open(FILE, 'wb') as f:
        f.write(content.encode('utf-8'))
    print(f"\nDone! Added ml and kn to {FILE}")
else:
    print("ERROR: insertion point not found")
    sys.exit(1)
