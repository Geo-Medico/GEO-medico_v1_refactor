import subprocess, re, random

# Get all completed trips that don't yet have an appointment
q = """
SELECT er."patientId", er."patientName", er."chiefComplaint", er."emergencyType",
       at.id as trip_id, at."completedAt", at."hospitalName", at."receivingDoctorName",
       at."handoverNotes", at."patientConditionOnDelivery", at."treatmentGiven"
FROM ambulance_trips at
JOIN emergency_requests er ON er.id = at."requestId"
WHERE at.status = 'COMPLETED'
  AND er."patientId" IS NOT NULL
  AND er."patientId" ~ '^[0-9]+$'
ORDER BY at."completedAt" DESC
LIMIT 50;
"""

result = subprocess.run(
    ['sudo', 'docker', 'exec', '-i', 'healthcare-postgres-1',
     'psql', '-U', 'healthcare', '-d', 'healthcaredb', '-A', '-F', '\t', '-c', q],
    capture_output=True, text=True
)
print("Query result:")
print(result.stdout[:2000])
print(result.stderr[:500] if result.stderr else "")

lines = [l for l in result.stdout.strip().split('\n') if l and not l.startswith('(')]
if len(lines) < 2:
    print("No completed trips found or error")
    exit()

# Parse header
header = lines[0].split('\t')
print(f"Columns: {header}")
rows = [dict(zip(header, l.split('\t'))) for l in lines[1:]]
print(f"Found {len(rows)} completed trips to backfill")

inserted = 0
for row in rows:
    patient_id = int(row.get('patientId', '0') or '0')
    if patient_id == 0:
        continue
    trip_id = row.get('trip_id', '')
    patient_name = (row.get('patientName', '') or '').replace("'", "''")
    chief = (row.get('chiefComplaint', '') or row.get('emergencyType', 'Emergency')).replace("'", "''")
    hospital_name = (row.get('hospitalName', '') or row.get('receivingDoctorName', '') or '').replace("'", "''")
    completed_at = row.get('completedAt', '') or 'NOW()'
    
    notes_parts = []
    if row.get('patientConditionOnDelivery'):
        notes_parts.append(f"Condition on delivery: {row['patientConditionOnDelivery']}")
    if row.get('handoverNotes'):
        notes_parts.append(f"Handover notes: {row['handoverNotes']}")
    if row.get('treatmentGiven'):
        notes_parts.append(f"Treatment given: {row['treatmentGiven']}")
    notes_parts.append(f"Trip ID: {trip_id}")
    notes = ' | '.join(notes_parts).replace("'", "''")

    appt_id = f"APMT{random.randint(1000000000, 9999999999)}"

    insert_q = f"""
INSERT INTO appointments
  (patient_id, appointment_date, duration_minutes, type, reason, notes,
   appointment_source, appointment_id, status, patient_name, doctor_name,
   created_at, updated_at)
SELECT
  {patient_id},
  {f"'{completed_at}'" if completed_at != 'NOW()' else 'NOW()'},
  30,
  'emergency',
  '{chief}',
  '{notes}',
  'emergency',
  '{appt_id}',
  'completed',
  '{patient_name}',
  {f"'{hospital_name}'" if hospital_name else 'NULL'},
  NOW(), NOW()
WHERE NOT EXISTS (
  SELECT 1 FROM appointments
  WHERE appointment_source = 'emergency' AND notes LIKE '%Trip ID: {trip_id}%'
);
"""
    r = subprocess.run(
        ['sudo', 'docker', 'exec', '-i', 'healthcare-postgres-1',
         'psql', '-U', 'healthcare', '-d', 'healthcaredb', '-c', insert_q],
        capture_output=True, text=True
    )
    if 'INSERT 0 1' in r.stdout:
        print(f"  Inserted appointment for patient {patient_id} / trip {trip_id}")
        inserted += 1
    elif 'INSERT 0 0' in r.stdout:
        print(f"  Skipped (already exists) trip {trip_id}")
    else:
        print(f"  ERROR for trip {trip_id}: {r.stderr or r.stdout}")

print(f"\nBackfill complete: {inserted} appointments created")
