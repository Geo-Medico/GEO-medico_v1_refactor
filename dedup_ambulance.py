path = "/opt/healthcare/frontend/src/pages/Dashboard.jsx"
with open(path, "r") as f:
    src = f.read()

# Remove the duplicate ambulance entry
dup = """                { icon: <LocalShippingIcon fontSize="small" />,  label: '\U0001f691 Emergency Ambulance', path: '/ambulance/request', external: true },
                { icon: <LocalShippingIcon fontSize="small" />,  label: '\U0001f691 Emergency Ambulance', path: '/ambulance/request', external: true },"""
single = """                { icon: <LocalShippingIcon fontSize="small" />,  label: '\U0001f691 Emergency Ambulance', path: '/ambulance/request', external: true },"""

if dup in src:
    src = src.replace(dup, single)
    with open(path, "w") as f:
        f.write(src)
    print("OK: removed duplicate")
else:
    # Count occurrences
    label_str = "Emergency Ambulance"
    count = src.count(label_str)
    print(f"Duplicate pattern not matched exactly. Found {count} occurrences of '{label_str}'")
    # Try line-by-line dedup
    lines = src.split("\n")
    seen = set()
    new_lines = []
    for line in lines:
        if "Emergency Ambulance" in line and line in seen:
            print(f"  Removing duplicate line: {line.strip()}")
            continue
        seen.add(line)
        new_lines.append(line)
    src = "\n".join(new_lines)
    with open(path, "w") as f:
        f.write(src)
    print("OK: deduped via line scan")
