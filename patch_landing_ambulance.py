path = "/opt/healthcare/frontend/src/pages/Landing.jsx"
with open(path, "r") as f:
    src = f.read()

old = "                onClick={sec.key === 'lab' ? () => navigate('/lab-partner') : undefined}"
new = "                onClick={sec.key === 'lab' ? () => navigate('/lab-partner') : sec.key === 'ambulance' ? () => { window.location.href = '/ambulance'; } : undefined}"

if old in src:
    src = src.replace(old, new)
    print("OK: updated onClick")
else:
    print("ERROR: onClick pattern not found")

old2 = "                  cursor: sec.key === 'lab' ? 'pointer' : 'default',"
new2 = "                  cursor: (sec.key === 'lab' || sec.key === 'ambulance') ? 'pointer' : 'default',"

if old2 in src:
    src = src.replace(old2, new2)
    print("OK: updated cursor style")
else:
    print("ERROR: cursor pattern not found")

with open(path, "w") as f:
    f.write(src)
print("Done")
