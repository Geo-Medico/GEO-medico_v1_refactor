#!/usr/bin/env python3
import subprocess, json

# DB direct with psql inside postgres container
def psql(sql):
    r = subprocess.run(
        ["docker", "exec", "healthcare-postgres-1",
         "psql", "-U", "postgres", "-d", "healthcaredb", "-t", "-c", sql],
        capture_output=True, text=True
    )
    return r.stdout.strip()

print("=== USERS BY ROLE ===")
print(psql("SELECT role, count(*) FROM users GROUP BY role ORDER BY count DESC;"))

print("\n=== HOSPITALS TABLE ===")
# first check columns
print(psql("SELECT column_name FROM information_schema.columns WHERE table_name='hospitals' ORDER BY ordinal_position;"))

print("\n=== HOSPITAL COUNT ===")
print(psql("SELECT count(*) FROM hospitals;"))

print("\n=== PROVIDERS TABLE CHECK ===")
print(psql("SELECT column_name FROM information_schema.columns WHERE table_name='providers' ORDER BY ordinal_position LIMIT 20;"))

print("\n=== PROVIDERS COUNT ===")
print(psql("SELECT count(*) FROM providers;"))

print("\n=== DEPARTMENT_BEDS TOTAL ===")
print(psql("SELECT sum(total_beds), sum(occupied_beds), sum(available_beds) FROM department_beds;"))
