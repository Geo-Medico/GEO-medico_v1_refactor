#!/bin/bash
set -e

TRACKING=/opt/ambulance/client/src/pages/patient/TrackingPage.tsx
HOSPITAL=/opt/ambulance/client/src/pages/patient/HospitalTrackingPage.tsx

# Fix TrackingPage: guard against literal "undefined" requestId
python3 - <<'PYEOF'
import re

for fpath in [
    "/opt/ambulance/client/src/pages/patient/TrackingPage.tsx",
    "/opt/ambulance/client/src/pages/patient/HospitalTrackingPage.tsx",
]:
    with open(fpath, "r") as f:
        content = f.read()

    # Fix the enabled guard
    original = "enabled: !!requestId,"
    patched  = "enabled: !!requestId && requestId !== 'undefined',"
    if patched in content:
        print(f"Already patched: {fpath}")
        continue
    if original not in content:
        print(f"WARN: pattern not found in {fpath}")
        continue
    content = content.replace(original, patched, 1)

    # Add early return after the useParams line if not already present
    invalid_guard = "  if (!requestId || requestId === 'undefined') {\n    return (\n      <div className=\"min-h-screen bg-gray-50 flex items-center justify-center\">\n        <div className=\"text-center p-8\">\n          <h2 className=\"text-xl font-bold text-gray-700 mb-2\">Invalid tracking link</h2>\n          <p className=\"text-gray-500\">This tracking link is invalid or has expired.</p>\n        </div>\n      </div>\n    );\n  }\n"
    # Insert before the return statement of the component
    if "Invalid tracking link" not in content:
        content = content.replace(
            "  return (\n    <div className=\"min-h-screen",
            invalid_guard + "  return (\n    <div className=\"min-h-screen",
            1
        )

    with open(fpath, "w") as f:
        f.write(content)
    print(f"Patched: {fpath}")

PYEOF

echo "Verifying..."
grep -n "enabled:" $TRACKING $HOSPITAL
