path = "/opt/healthcare/frontend/src/pages/Appointments.jsx"
with open(path, "r") as f:
    src = f.read()

# 1. Add safeFmt helper after formatForInput
old_fmt_input = """    const formatForInput = (dateString) => {
      if (!dateString) return '';
      try {
        return format(new Date(dateString), "yyyy-MM-dd'T'HH:mm");
      } catch (e) {
        return '';
      }
    };"""

new_fmt_input = """    const formatForInput = (dateString) => {
      if (!dateString) return '';
      try {
        return format(new Date(dateString), "yyyy-MM-dd'T'HH:mm");
      } catch (e) {
        return '';
      }
    };

    // Safe date formatter: never throws, returns '' for invalid/null dates
    const safeFmt = (d, pattern) => {
      if (!d) return '';
      try {
        const dt = new Date(d);
        if (isNaN(dt.getTime())) return '';
        return format(dt, pattern);
      } catch (_) {
        return '';
      }
    };"""

if old_fmt_input in src:
    src = src.replace(old_fmt_input, new_fmt_input)
    print("OK: added safeFmt helper")
else:
    print("ERROR: formatForInput not found - trying alternate")
    # Try finding just the closing of the function
    marker = "      } catch (e) {\n        return '';\n      }\n    };"
    idx = src.find(marker)
    if idx != -1:
        insert_after = idx + len(marker)
        addition = """\n\n    // Safe date formatter: never throws, returns '' for invalid/null dates\n    const safeFmt = (d, pattern) => {\n      if (!d) return '';\n      try {\n        const dt = new Date(d);\n        if (isNaN(dt.getTime())) return '';\n        return format(dt, pattern);\n      } catch (_) {\n        return '';\n      }\n    };"""
        src = src[:insert_after] + addition + src[insert_after:]
        print("OK: added safeFmt via alternate method")

# 2. Replace all format(parseISO(a.appointment_date), ...) calls
import re

# Replace format(parseISO(X.appointment_date), pattern) with safeFmt(X.appointment_date, pattern)
# Handle different variable names: a.appointment_date, appointment.appointment_date, nextAppt.appointment_date, selectedAppointment.appointment_date
def replace_format_call(s):
    # Pattern: format(parseISO(VAR.appointment_date), 'PATTERN')
    # Replacement: safeFmt(VAR.appointment_date, 'PATTERN')
    pattern = r"format\(parseISO\(([a-zA-Z_]+\.appointment_date)\),\s*('[^']*')\)"
    result = re.sub(pattern, lambda m: f"safeFmt({m.group(1)}, {m.group(2)})", s)
    
    # Pattern: format(new Date(VAR.appointment_date), 'PATTERN')
    # Replacement: safeFmt(VAR.appointment_date, 'PATTERN')
    pattern2 = r"format\(new Date\(([a-zA-Z_]+\.appointment_date)\),\s*('[^']*')\)"
    result = re.sub(pattern2, lambda m: f"safeFmt({m.group(1)}, {m.group(2)})", result)
    
    return result

old_src = src
src = replace_format_call(src)

# Count replacements
count_parseISO = old_src.count("format(parseISO(") - src.count("format(parseISO(")
count_newDate = old_src.count("format(new Date(") - src.count("format(new Date(")
print(f"OK: replaced {count_parseISO} format(parseISO(...)) calls")
print(f"OK: replaced {count_newDate} format(new Date(...)) calls")

# Check for remaining unsafe calls in appointment_date context
remaining = [l.strip() for l in src.split('\n') if 'format(' in l and 'appointment_date' in l]
print(f"\nRemaining format+appointment_date lines ({len(remaining)}):")
for r in remaining:
    print(f"  {r}")

with open(path, "w") as f:
    f.write(src)
print("\nDone")
