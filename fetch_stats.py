#!/usr/bin/env python3
import subprocess, json

def run(cmd):
    r = subprocess.run(cmd, shell=True, capture_output=True, text=True)
    return r.stdout.strip()

# Providers
run("curl -s http://localhost:3002/api/providers/directory -o /tmp/prov.json")
try:
    d = json.loads(open('/tmp/prov.json').read())
    ps = d.get('providers', [])
    print(f"PROVIDERS total={len(ps)}")
    roles = {}
    for p in ps:
        r = p.get('role', '?')
        roles[r] = roles.get(r, 0) + 1
    print("ROLES:", json.dumps(roles))
    # Hospital list with names
    hospitals = [p for p in ps if p.get('role') in ('hospital', 'hospital_admin')]
    print(f"HOSPITALS count={len(hospitals)}")
    for h in hospitals[:10]:
        print(f"  - {h.get('name','?')} | id={h.get('id','?')}")
except Exception as e:
    print("PROV ERROR:", e)

# Beds summary
run("curl -s http://localhost:3002/api/beds/summary -o /tmp/beds.json")
try:
    b = json.loads(open('/tmp/beds.json').read())
    print("BEDS:", json.dumps(b))
except Exception as e:
    print("BEDS ERROR:", e)

# Users count
run("curl -s 'http://localhost:3001/api/users?limit=1' -H 'x-admin: true' -o /tmp/users.json")
try:
    u = json.loads(open('/tmp/users.json').read())
    print("USERS sample keys:", list(u.keys())[:10])
except Exception as e:
    print("USERS ERROR:", e)

# DB direct count
import subprocess
res = subprocess.run(
    ["sudo", "-u", "postgres", "psql", "-d", "healthcaredb", "-t", "-c",
     "SELECT role, count(*) FROM users GROUP BY role ORDER BY count DESC;"],
    capture_output=True, text=True
)
print("DB USERS BY ROLE:\n", res.stdout)

res2 = subprocess.run(
    ["sudo", "-u", "postgres", "psql", "-d", "healthcaredb", "-t", "-c",
     "SELECT name, total_beds, available_beds FROM hospitals ORDER BY total_beds DESC NULLS LAST LIMIT 10;"],
    capture_output=True, text=True
)
print("DB HOSPITALS BEDS:\n", res2.stdout)

res3 = subprocess.run(
    ["sudo", "-u", "postgres", "psql", "-d", "healthcaredb", "-t", "-c",
     "SELECT count(*) FROM hospitals;"],
    capture_output=True, text=True
)
print("HOSPITAL COUNT:", res3.stdout.strip())
