path = "/opt/ambulance/src/controllers/trip.controller.ts"
with open(path, "r") as f:
    src = f.read()

# The block appears twice - find second occurrence and remove it
marker = "  // Create appointment record for emergency trip"
first = src.find(marker)
second = src.find(marker, first + 1)

if second == -1:
    print("No duplicate found - nothing to do")
else:
    # Find the end of the second block (up to the res.json line)
    res_json_line = '  res.json({ success: true, message: "Trip completed successfully", data: trip });'
    end_pos = src.find(res_json_line, second)
    if end_pos == -1:
        print("ERROR: could not find res.json line after second block")
    else:
        # Remove everything from second marker up to (but not including) res.json
        src = src[:second] + src[end_pos:]
        with open(path, "w") as f:
            f.write(src)
        print("OK: removed duplicate appointment block")

# Verify
count = src.count("// Create appointment record for emergency trip")
print(f"Appointment blocks remaining: {count}")
