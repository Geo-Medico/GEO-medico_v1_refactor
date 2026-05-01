#!/usr/bin/env python3
import subprocess, json

def psql(sql):
    r = subprocess.run(
        ["docker", "exec", "healthcare-postgres-1",
         "psql", "-U", "postgres", "-d", "healthcaredb", "-t", "-c", sql],
        capture_output=True, text=True
    )
    return r.stdout.strip()

print("=== BEDS PER HOSPITAL (top 15) ===")
print(psql("""
SELECT p.name, p.city,
       count(db.id) AS total_beds,
       count(db.id) FILTER (WHERE db.is_active) AS active_beds
FROM providers p
LEFT JOIN department_beds db ON db.hospital_provider_id = p.id
WHERE p.type = 'hospital'
GROUP BY p.id, p.name, p.city
ORDER BY total_beds DESC
LIMIT 15;
"""))

print("\n=== TOTAL BEDS SYSTEM-WIDE ===")
print(psql("SELECT count(*) FROM department_beds WHERE is_active = true;"))
print(psql("SELECT count(*) FROM department_beds;"))

print("\n=== HOSPITAL PROVIDERS WITH total_beds col ===")
print(psql("""
SELECT name, city, total_beds
FROM providers
WHERE type = 'hospital' AND total_beds IS NOT NULL AND total_beds > 0
ORDER BY total_beds DESC
LIMIT 15;
"""))
