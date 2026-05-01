path = "/opt/healthcare/frontend/src/pages/Dashboard.jsx"
with open(path, "r") as f:
    src = f.read()

# ── 1. Remove ambulance sidebar item ─────────────────────────────────────────
old_sidebar = """                { icon: <CardMembershipIcon fontSize="small" />, label: 'Care Plans',     path: `/patient/${user.id}/careplan` },
                { icon: <LocalShippingIcon fontSize="small" />,  label: '\U0001f691 Emergency Ambulance', path: '/ambulance/request', external: true },"""
new_sidebar = """                { icon: <CardMembershipIcon fontSize="small" />, label: 'Care Plans',     path: `/patient/${user.id}/careplan` },"""

if old_sidebar in src:
    src = src.replace(old_sidebar, new_sidebar)
    print("OK: removed ambulance sidebar item")
else:
    print("ERROR: sidebar ambulance pattern not found — trying line scan")
    lines = src.split("\n")
    new_lines = [l for l in lines if "Emergency Ambulance" not in l]
    removed = len(lines) - len(new_lines)
    print(f"  Removed {removed} lines via scan")
    src = "\n".join(new_lines)

# ── 2. Revert onClick back to simple navigate(item.path) ─────────────────────
old_onclick = "                  onClick={() => item.external ? (window.location.href = item.path) : navigate(item.path)}"
new_onclick = "                  onClick={() => navigate(item.path)}"

if old_onclick in src:
    src = src.replace(old_onclick, new_onclick)
    print("OK: reverted onClick to navigate(item.path)")
else:
    print("ERROR: onClick pattern not found")

with open(path, "w") as f:
    f.write(src)
print("Dashboard.jsx done")
