#!/bin/bash
python3 - <<'PYEOF'
path = "/opt/healthcare/services/user-service/src/routes/auth.js"
with open(path, 'r') as f:
    content = f.read()

# Revert the bad change in the destructuring block
# The destructuring block has "const {" before dateOfBirth
# We need to find the occurrence in destructuring and fix it back
# Then ensure the UserModel.create one is correct

# Fix the destructuring block - revert "dateOfBirth: dateOfBirth || null," back to "dateOfBirth,"
# The destructuring is inside "const { ... } = req.body;"
# Find the position of "const {" and then find dateOfBirth after it

import re

# Find the destructuring block and replace the broken line within it
# Pattern: const { ... dateOfBirth: dateOfBirth || null, ... } = req.body
old_destr = "        dateOfBirth: dateOfBirth || null,\n"

# Count occurrences
count = content.count(old_destr)
print(f"Found {count} occurrence(s) of the broken dateOfBirth line")

if count >= 2:
    # First one is in destructuring (bad), second is in UserModel.create (good)
    # Replace only the first occurrence
    idx = content.index(old_destr)
    content = content[:idx] + "        dateOfBirth,\n" + content[idx + len(old_destr):]
    print("Fixed: reverted destructuring dateOfBirth back to simple form")
elif count == 1:
    # Check if it's in the destructuring block or create call
    idx = content.index(old_destr)
    before = content[max(0,idx-500):idx]
    if "const {" in before and "} = req.body" not in content[idx:idx+200]:
        # It's in destructuring, revert it
        content = content[:idx] + "        dateOfBirth,\n" + content[idx + len(old_destr):]
        print("Fixed: reverted destructuring dateOfBirth")
        # Now also fix the UserModel.create call
        old_create = "        dateOfBirth,"
        if old_create in content:
            # Find the one in UserModel.create (after "await UserModel.create")
            create_idx = content.index("UserModel.create(")
            date_idx = content.index(old_create, create_idx)
            content = content[:date_idx] + "        dateOfBirth: dateOfBirth || null," + content[date_idx + len(old_create):]
            print("Also fixed UserModel.create dateOfBirth -> null")
    else:
        print("Only occurrence seems to be in create call - OK")
else:
    # No broken line found - check if we need to add the null fix to UserModel.create
    old_create = "        dateOfBirth,"
    create_idx = content.find("UserModel.create(")
    if create_idx >= 0:
        date_idx = content.find(old_create, create_idx)
        if date_idx >= 0:
            content = content[:date_idx] + "        dateOfBirth: dateOfBirth || null," + content[date_idx + len(old_create):]
            print("Applied null fix to UserModel.create dateOfBirth")
        else:
            print("dateOfBirth already has null fix in create call or not found")
    print("No broken line found")

with open(path, 'w') as f:
    f.write(content)

print("Done")
PYEOF

# Copy to container and restart
docker cp /opt/healthcare/services/user-service/src/routes/auth.js healthcare-user-service-1:/app/src/routes/auth.js
echo "Copied to container"
docker restart healthcare-user-service-1
echo "Restarted"
