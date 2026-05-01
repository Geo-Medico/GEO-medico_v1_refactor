path = "/opt/healthcare/frontend/src/components/Navigation.jsx"
with open(path, "r") as f:
    src = f.read()

# Fix the broken availableLangs line left by sed
import re

# Replace whatever is on that line now with the correct simple assignment
src = re.sub(
    r'  const availableLangs = .*\n.*\n.*ALL_LANGUAGES.*\n.*ALL_LANGUAGES.*;',
    '  const availableLangs = ALL_LANGUAGES;',
    src
)

# Also handle single-line remnants from sed
src = re.sub(
    r'  const availableLangs = true // always show all languages\n.*\n.*ALL_LANGUAGES.*\n.*ALL_LANGUAGES.*;',
    '  const availableLangs = ALL_LANGUAGES;',
    src
)

# Simpler: just find and replace the block
lines = src.split('\n')
new_lines = []
skip_next = 0
i = 0
while i < len(lines):
    line = lines[i]
    if 'const availableLangs = true // always show all languages' in line:
        # Skip this and the next 3 lines (the broken ternary)
        new_lines.append('  const availableLangs = ALL_LANGUAGES;')
        skip_next = 3
        i += 1
        continue
    if skip_next > 0 and ('ALL_LANGUAGES' in line or '? ALL_LANGUAGES' in line or ': ALL_LANGUAGES' in line):
        skip_next -= 1
        i += 1
        continue
    new_lines.append(line)
    i += 1

src = '\n'.join(new_lines)

# Verify
if 'const availableLangs = ALL_LANGUAGES;' in src:
    print("OK: availableLangs now always ALL_LANGUAGES")
else:
    print("WARN: pattern check failed, checking file...")
    for j, l in enumerate(src.split('\n')):
        if 'availableLangs' in l:
            print(f"  line {j+1}: {l}")

with open(path, 'w') as f:
    f.write(src)
print("Done")
