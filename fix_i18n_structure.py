#!/usr/bin/env python3
"""
Fix i18n.js where ml and kn blocks are outside the resources object.

Current (broken) structure:
  const resources = { en, hi, or };  ← }; is too early
  ml: { ... },                        ← outside resources
  kn: { ... },                        ← outside resources
  i18n.use(...)

Target (correct) structure:
  const resources = { en, hi, or, ml, kn };
  i18n.use(...)
"""
import re, sys

FILE = '/opt/healthcare/frontend/src/i18n.js'

with open(FILE, 'r', encoding='utf-8') as f:
    content = f.read()

print(f'File: {content.count(chr(10))+1} lines')

# Step 1: Remove the premature "};" that appears right before "  ml: {"
# Pattern in file: ...or block ends...\n};\n\n  ml: {
count_before = len(re.findall(r'\n\};', content))
content, n1 = re.subn(r'\n\};\n(\n  ml: \{)', r'\n\1', content)
print(f'  Step 1 – removed premature }};: {n1} replacements (was {count_before} }}; total)')

if n1 == 0:
    # Try slightly different spacing
    content2_original = content
    content, n1 = re.subn(r'\n\};\n\n(  ml: \{)', r'\n\n\1', content)
    print(f'  Step 1 retry – {n1} replacements')
    if n1 == 0:
        print('ERROR: could not find premature }; before ml block')
        # Show context
        idx = content.find('\n};\n')
        print(repr(content[idx-20:idx+80]))
        sys.exit(1)

# Step 2: Insert "};" before "i18n" (which comes after the kn block ends)
# The kn block closes with "  }," then some blank lines, then "i18n"
count_before2 = len(re.findall(r'\n\};', content))
content, n2 = re.subn(r'(  \},\n+)(i18n)', r'\1};\n\n\2', content)
print(f'  Step 2 – inserted }}; before i18n: {n2} replacements (now {count_before2+n2} }}; total)')

if n2 == 0:
    print('ERROR: could not find i18n insertion point')
    idx = content.find('i18n')
    print(repr(content[idx-100:idx+20]))
    sys.exit(1)

with open(FILE, 'w', encoding='utf-8', newline='\n') as f:
    f.write(content)

print('Written.')

# Verify
with open(FILE, 'r') as f:
    v = f.read()
lines = v.split('\n')
langs = re.findall(r'^\s{2}([a-z]{2}): \{', v, re.MULTILINE)
print(f'Language blocks detected: {langs}')
brace_lines = [(i+1, l) for i, l in enumerate(lines) if l == '};']
print(f'}}; occurrences: {brace_lines}')
