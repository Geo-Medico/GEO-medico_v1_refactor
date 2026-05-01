import re

path = "/opt/ambulance/src/controllers/trip.controller.ts"
with open(path, "r") as f:
    src = f.read()

# 1. Change the include in completeTrip to also fetch patientName, chiefComplaint, emergencyType
old_include = "include: { request: { select: { id: true, patientId: true } } },"
new_include = """include: {
      request: {
        select: {
          id: true,
          patientId: true,
          patientName: true,
          chiefComplaint: true,
          emergencyType: true,
          severity: true,
        },
      },
    },"""

if old_include not in src:
    print("ERROR: old_include not found")
    print(repr(src[src.find("include: { request"):src.find("include: { request")+120]))
else:
    src = src.replace(old_include, new_include)
    print("OK: replaced include")

# 2. Add appointment creation AFTER the hospital handover section, before the final res.json
old_end = '  res.json({ success: true, message: "Trip completed successfully", data: trip });'
new_end = '''  // Create appointment record for emergency trip
  if (trip.request.patientId) {
    const patientIdInt = parseInt(trip.request.patientId, 10);
    if (!isNaN(patientIdInt)) {
      try {
        const apptRand = Math.floor(Math.random() * 9000000000) + 1000000000;
        const apptPublicId = `APMT${apptRand}`;
        const apptNotes = [
          patientConditionOnDelivery ? `Condition on delivery: ${patientConditionOnDelivery}` : null,
          handoverNotes ? `Handover notes: ${handoverNotes}` : null,
          treatmentGiven ? `Treatment given: ${treatmentGiven}` : null,
          `Trip ID: ${id}`,
        ].filter(Boolean).join(" | ");

        await prisma.$executeRaw`
          INSERT INTO appointments
            (patient_id, appointment_date, duration_minutes, type, reason, notes,
             appointment_source, appointment_id, status, patient_name, doctor_name,
             created_at, updated_at)
          VALUES (
            ${patientIdInt},
            ${trip.completedAt ?? new Date()},
            30,
            'emergency',
            ${trip.request.chiefComplaint ?? trip.request.emergencyType ?? "Emergency"},
            ${apptNotes},
            'emergency',
            ${apptPublicId},
            'completed',
            ${trip.request.patientName},
            ${hospitalName ?? trip.hospitalName ?? null},
            NOW(),
            NOW()
          )
        `;
      } catch (apptErr) {
        // Non-fatal: log but don't fail trip completion
        console.error("Failed to create appointment for emergency trip:", apptErr);
      }
    }
  }

  res.json({ success: true, message: "Trip completed successfully", data: trip });'''

if old_end not in src:
    print("ERROR: old_end not found")
else:
    src = src.replace(old_end, new_end)
    print("OK: added appointment creation")

with open(path, "w") as f:
    f.write(src)
print("Done")
