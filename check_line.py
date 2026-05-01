with open('/opt/healthcare/frontend/src/i18n.js', 'r', encoding='utf-8') as f:
    lines = f.read().split('\n')
# Print lines around 3793-3797 (0-indexed: 3792-3796)
for i in range(3789, 3800):
    print(f"line {i+1}: {repr(lines[i])}")
