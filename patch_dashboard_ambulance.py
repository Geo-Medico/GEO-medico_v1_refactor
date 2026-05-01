path = "/opt/healthcare/frontend/src/pages/Dashboard.jsx"
with open(path, "r") as f:
    src = f.read()

# 1. Add LocalShippingIcon import after LocalHospitalIcon import
old_import = "import LocalHospitalIcon from '@mui/icons-material/LocalHospital';"
new_import = """import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';"""

if old_import in src and "LocalShippingIcon" not in src:
    src = src.replace(old_import, new_import)
    print("OK: added LocalShippingIcon import")
elif "LocalShippingIcon" in src:
    print("SKIP: LocalShippingIcon already imported")
else:
    print("ERROR: LocalHospitalIcon import not found")

# 2. Add Emergency Ambulance to patient sidebar nav list
# Find the sidebar nav items list
old_sidebar = """                { icon: <CardMembershipIcon fontSize="small" />, label: 'Care Plans',     path: `/patient/${user.id}/careplan` },"""
new_sidebar = """                { icon: <CardMembershipIcon fontSize="small" />, label: 'Care Plans',     path: `/patient/${user.id}/careplan` },
                { icon: <LocalShippingIcon fontSize="small" />,  label: '🚑 Emergency Ambulance', path: '/ambulance/request', external: true },"""

if old_sidebar in src:
    src = src.replace(old_sidebar, new_sidebar)
    print("OK: added ambulance to sidebar nav")
else:
    print("ERROR: sidebar nav end not found")

# 3. Update the nav button renderer to handle external links
old_nav_btn = """                  key={item.label}
                  startIcon={item.icon}
                  onClick={() => navigate(item.path)}
                  fullWidth"""
new_nav_btn = """                  key={item.label}
                  startIcon={item.icon}
                  onClick={() => item.external ? (window.location.href = item.path) : navigate(item.path)}
                  fullWidth"""

if old_nav_btn in src:
    src = src.replace(old_nav_btn, new_nav_btn, 1)  # Only replace the first occurrence (patient sidebar)
    print("OK: updated nav button to support external links")
else:
    print("ERROR: nav button onClick not found")

with open(path, "w") as f:
    f.write(src)
print("Done")
