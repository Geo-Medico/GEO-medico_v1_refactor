#!/usr/bin/env python3
"""
Add Malayalam (ml) and Kannada (kn) translation blocks to i18n.js
by translating all English key-values.
"""
import re, time, sys
from deep_translator import GoogleTranslator

FILE = '/opt/healthcare/frontend/src/i18n.js'

with open(FILE, 'r', encoding='utf-8') as f:
    content = f.read()

# ── Extract all English key-value pairs ─────────────────────────────────────
# Pattern: 'some.key': 'some value'  (handles single-quoted strings)
en_start = content.index("  en: {")
# Find the next top-level language block after en
hi_start = content.index("  hi: {")
en_block = content[en_start:hi_start]

# Extract all key-value lines like: 'key.name': 'text value',
kv_pattern = re.compile(r"'([^']+)'\s*:\s*'((?:[^'\\]|\\.)*)'")
kv_pairs = kv_pattern.findall(en_block)
print(f"Found {len(kv_pairs)} keys in the English block")

def build_block(lang_code, lang_name):
    translator = GoogleTranslator(source='en', target=lang_code)
    lines = []
    errors = 0
    batch_size = 30  # translate in batches to avoid rate limits

    for i in range(0, len(kv_pairs), batch_size):
        batch = kv_pairs[i:i+batch_size]
        for key, value in batch:
            if not value.strip():
                lines.append(f"      '{key}': '',")
                continue
            # Don't translate values that are just placeholders like {{count}}, URLs, etc.
            if value.startswith('http') or value.startswith('/') or re.match(r'^\s*\{.*\}\s*$', value):
                lines.append(f"      '{key}': '{value}',")
                continue
            # Preserve {{interpolation}} placeholders
            # Replace {{var}} with unique tokens before translating
            placeholders = re.findall(r'\{\{[^}]+\}\}', value)
            safe_value = value
            tokens = {}
            for idx, ph in enumerate(placeholders):
                token = f'XPHX{idx}X'
                tokens[token] = ph
                safe_value = safe_value.replace(ph, token)

            try:
                translated = translator.translate(safe_value) or safe_value
                # Restore placeholders
                for token, ph in tokens.items():
                    translated = translated.replace(token, ph)
                # Escape single quotes
                translated = translated.replace("'", "\\'")
                lines.append(f"      '{key}': '{translated}',")
            except Exception as e:
                errors += 1
                # Fallback to English value
                escaped = value.replace("'", "\\'")
                lines.append(f"      '{key}': '{escaped}',")

        # Small pause between batches
        time.sleep(0.3)
        done = min(i + batch_size, len(kv_pairs))
        print(f"  {lang_name}: {done}/{len(kv_pairs)} keys done...", flush=True)

    print(f"  {lang_name}: {errors} errors (fell back to English)")
    return "\n".join(lines)

# ── Build Malayalam block ────────────────────────────────────────────────────
print("Translating to Malayalam (ml)...")
ml_lines = build_block('ml', 'Malayalam')
ml_block = f"""
  ml: {{

    translation: {{

{ml_lines}

    }},

  }},
"""

# ── Build Kannada block ──────────────────────────────────────────────────────
print("Translating to Kannada (kn)...")
kn_lines = build_block('kn', 'Kannada')
kn_block = f"""
  kn: {{

    translation: {{

{kn_lines}

    }},

  }},
"""

# ── Insert before the closing `};` of the resources object ──────────────────
# Find the end of the `or` block (last language block) and insert before `};`
insert_marker = "\n};\n\n\ni18n"
if insert_marker not in content:
    insert_marker = "\n};\n\ni18n"

if insert_marker in content:
    content = content.replace(insert_marker, ml_block + kn_block + insert_marker, 1)
    with open(FILE, 'w', encoding='utf-8') as f:
        f.write(content)
    print(f"\nDone! Added ml and kn blocks to {FILE}")
else:
    print("ERROR: could not find insertion point in i18n.js")
    sys.exit(1)
