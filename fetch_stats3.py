#!/usr/bin/env python3
import subprocess, json

def psql(sql):
    r = subprocess.run(
        ["docker", "exec", "healthcare-postgres-1",
         "psql", "-U", "postgres", "-d", "healthcaredb", "-t", "-c", sql],
        capture_output=True, text=True
    )
    return r.stdout.strip()

print("=== PROVIDERS BY TYPE ===")
print(psql("SELECT type, count(*) FROM providers GROUP BY type ORDER BY count DESC;"))

print("\n=== PROVIDER COLUMNS EXTENDED ===")
print(psql("SELECT column_name FROM information_schema.columns WHERE table_name='providers' ORDER BY ordinal_position;"))

print("\n=== SAMPLE PROVIDERS (type/name) ===")
print(psql("SELECT id, name, type, city FROM providers LIMIT 20;"))

print("\n=== DEPARTMENT_BEDS COLUMNS ===")
print(psql("SELECT column_name FROM information_schema.columns WHERE table_name='department_beds' ORDER BY ordinal_position;"))

print("\n=== DEPARTMENT_BEDS SAMPLE ===")
print(psql("SELECT * FROM department_beds LIMIT 10;"))

print("\n=== ALL TABLES ===")
print(psql("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename;"))
