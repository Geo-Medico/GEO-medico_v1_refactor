path = "/opt/healthcare/frontend/src/components/Navigation.jsx"
with open(path, "r") as f:
    src = f.read()

# 1. Add LocalShippingIcon import
old_import = "import ScienceIcon from '@mui/icons-material/Science';"
new_import = "import ScienceIcon from '@mui/icons-material/Science';\nimport LocalShippingIcon from '@mui/icons-material/LocalShipping';"

if old_import in src and "LocalShippingIcon" not in src:
    src = src.replace(old_import, new_import)
    print("OK: added LocalShippingIcon import")
elif "LocalShippingIcon" in src:
    print("SKIP: LocalShippingIcon already imported")
else:
    print("ERROR: ScienceIcon import not found")

# 2. Add Transportation to LOGIN_SEGMENTS
old_seg = """    { label: 'Home Care',    icon: <HomeIcon fontSize="small" />,             path: '/login?persona=virtualhome_admin', color: '#6D4C41' },
  ];"""
new_seg = """    { label: 'Home Care',    icon: <HomeIcon fontSize="small" />,             path: '/login?persona=virtualhome_admin', color: '#6D4C41' },
    { label: 'Transportation', icon: <LocalShippingIcon fontSize="small" />,   path: '/ambulance/login',                color: '#B71C1C', external: true },
  ];"""

if old_seg in src:
    src = src.replace(old_seg, new_seg)
    print("OK: added Transportation to LOGIN_SEGMENTS")
else:
    print("ERROR: LOGIN_SEGMENTS end not found")

# 3. Update desktop dropdown onClick to handle external
old_desktop_click = "              onClick={() => { navigate(seg.path); setLoginMenuOpen(false); }}"
new_desktop_click = "              onClick={() => { seg.external ? (window.location.href = seg.path) : navigate(seg.path); setLoginMenuOpen(false); }}"

if old_desktop_click in src:
    src = src.replace(old_desktop_click, new_desktop_click)
    print("OK: updated desktop onClick")
else:
    print("ERROR: desktop onClick not found")

# 4. Update mobile drawer onClick to handle external
old_mobile_click = "                    onClick={() => { navigate(seg.path); setDrawerOpen(false); setDrawerLoginOpen(false); }}"
new_mobile_click = "                    onClick={() => { seg.external ? (window.location.href = seg.path) : navigate(seg.path); setDrawerOpen(false); setDrawerLoginOpen(false); }}"

if old_mobile_click in src:
    src = src.replace(old_mobile_click, new_mobile_click)
    print("OK: updated mobile drawer onClick")
else:
    print("ERROR: mobile drawer onClick not found")

with open(path, "w") as f:
    f.write(src)
print("Done")
