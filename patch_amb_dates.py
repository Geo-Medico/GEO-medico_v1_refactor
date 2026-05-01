import re

FIXES = [
    {
        "path": "/opt/ambulance/client/src/pages/admin/TripsPage.tsx",
        "old": '                  {formatDistanceToNow(new Date(trip.createdAt), { addSuffix: true })}',
        "new": '                  {trip.createdAt && !isNaN(new Date(trip.createdAt).getTime()) ? formatDistanceToNow(new Date(trip.createdAt), { addSuffix: true }) : "\u2014"}',
    },
    {
        "path": "/opt/ambulance/client/src/pages/admin/EmergencyListPage.tsx",
        "old": '                    <span>{formatDistanceToNow(new Date(req.createdAt), { addSuffix: true })}</span>',
        "new": '                    <span>{req.createdAt && !isNaN(new Date(req.createdAt).getTime()) ? formatDistanceToNow(new Date(req.createdAt), { addSuffix: true }) : "\u2014"}</span>',
    },
    {
        "path": "/opt/ambulance/client/src/pages/admin/DashboardPage.tsx",
        "old": '                    {formatDistanceToNow(new Date(req.createdAt), { addSuffix: true })}',
        "new": '                    {req.createdAt && !isNaN(new Date(req.createdAt).getTime()) ? formatDistanceToNow(new Date(req.createdAt), { addSuffix: true }) : "\u2014"}',
    },
]

for fix in FIXES:
    with open(fix["path"], "r") as f:
        src = f.read()
    if fix["old"] in src:
        src = src.replace(fix["old"], fix["new"])
        with open(fix["path"], "w") as f:
            f.write(src)
        print(f"OK: {fix['path']}")
    else:
        print(f"ERROR not found: {fix['path']}")
        # Show nearby lines for debug
        for i, line in enumerate(src.split("\n")):
            if "formatDistanceToNow" in line:
                print(f"  L{i+1}: {repr(line)}")
