#!/usr/bin/env python3
import re

conf_path = "/etc/nginx/sites-enabled/geomedico-ssl"
with open(conf_path, "r") as f:
    content = f.read()

# Remove all inserted ambulance.svg blocks (they were inserted before "# CORS for static assets")
ambulance_svg_block = """\n    # Ambulance favicon - exact match to avoid regex interception\n    location = /ambulance.svg {\n        proxy_pass http://127.0.0.1:5000/ambulance/ambulance.svg;\n    }\n"""
# Remove all occurrences of this block
while ambulance_svg_block in content:
    content = content.replace(ambulance_svg_block, "")

# Now insert exactly once before "# CORS for static assets"
insert_before = "    # CORS for static assets"
single_block = """    # Ambulance favicon - exact match to avoid regex interception
    location = /ambulance.svg {
        proxy_pass http://127.0.0.1:5000/ambulance/ambulance.svg;
    }

    """ + insert_before.strip()
content = content.replace(insert_before, single_block, 1)

with open(conf_path, "w") as f:
    f.write(content)

print("Done - ambulance.svg block inserted once")
# Show ambulance locations
for i, line in enumerate(content.splitlines(), 1):
    if "ambulance" in line and ("location" in line or "svg" in line):
        print(f"{i}: {line}")