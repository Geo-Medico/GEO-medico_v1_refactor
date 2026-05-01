#!/usr/bin/env python3
FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(FILE, 'r') as f:
    lines = f.readlines()

# Find notifications section
print('=== Notifications section ===')
for i, l in enumerate(lines, 1):
    if 'Notification' in l or 'notification' in l or 'no-show' in l or 'Appointment with' in l:
        print(f'{i}: {repr(l)}')

print('\n=== View Details button context ===')
for i, l in enumerate(lines, 1):
    if 'viewDetails' in l.lower() or ('view' in l.lower() and 'detail' in l.lower()):
        start = max(0, i-3)
        end = min(len(lines), i+3)
        for j in range(start, end):
            print(f'{j+1}: {repr(lines[j])}')
        print()
