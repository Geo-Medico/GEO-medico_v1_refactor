#!/usr/bin/env python3
"""
Add patient dashboard translation keys (pt.dash.* and common.*) to i18n.js
Translates new keys for all existing language blocks: hi, or, ml, kn
"""
import re, time
from deep_translator import GoogleTranslator

FILE = '/opt/healthcare/frontend/src/i18n.js'

# New keys in English
NEW_KEYS = [
    ('pt.dash.myAppointments',  'My Appointments'),
    ('pt.dash.favourites',      'Favourites'),
    ('pt.dash.medicalRecords',  'Medical Records'),
    ('pt.dash.labTests',        'Lab Tests'),
    ('pt.dash.invoices',        'Invoices'),
    ('pt.dash.vitals',          'Vitals'),
    ('pt.dash.prescriptions',   'Prescriptions'),
    ('pt.dash.carePlans',       'Care Plans'),
    ('pt.dash.uploadDoc',       'Upload Document'),
    ('pt.dash.bookAppt',        'Book a new Appointment'),
    ('pt.dash.healthRecords',   'Health Records'),
    ('pt.dash.appointments',    'Appointments'),
    ('pt.dash.carePlanSubs',    'Care Plan Subscriptions'),
    ('pt.dash.noUpcomingAppts', 'No upcoming appointments'),
    ('pt.dash.notifications',   'Notifications'),
    ('pt.dash.noNotifications', 'No notifications'),
    ('pt.dash.analytics',       'Analytics'),
    ('pt.dash.heartRate',       'Heart Rate'),
    ('pt.dash.bloodPressure',   'Blood Pressure'),
    ('pt.dash.bodyTemp',        'Body Temp'),
    ('pt.dash.glucose',         'Glucose'),
    ('pt.dash.spo2',            'SpO2'),
    ('pt.dash.bmi',             'BMI'),
    ('pt.dash.pastAppts',       'Past Appointments'),
    ('pt.dash.noPastAppts',     'No past appointments'),
    ('pt.dash.dependants',      'Dependants'),
    ('pt.dash.familyMembers',   'Family Members'),
    ('pt.dash.addDependantsDesc', 'Add dependants to manage their care'),
    ('pt.dash.reports',         'Reports'),
    ('pt.dash.noAppts',         'No appointments'),
    ('pt.dash.favDoctors',      'Favourite Doctors'),
    ('pt.dash.overallReport',   'Overall Report'),
    ('common.viewAll',          'View All'),
    ('common.seeAll',           'See All'),
    ('common.addNew',           'Add New'),
    ('common.viewDetails',      'View Details'),
    ('common.doctor',           'Doctor'),
]

LANG_TARGETS = [
    ('hi', 'Hindi'),
    ('or', 'Odia'),
    ('ml', 'Malayalam'),
    ('kn', 'Kannada'),
]

def translate_keys(keys, lang_code, lang_name):
    translator = GoogleTranslator(source='en', target=lang_code)
    result = []
    for key, value in keys:
        try:
            translated = translator.translate(value) or value
            translated = translated.replace('\r', '').replace('\n', ' ').replace("'", "\\'")
            result.append((key, translated))
        except Exception as e:
            escaped = value.replace("'", "\\'")
            result.append((key, escaped))
        time.sleep(0.1)
    print(f'  {lang_name}: translated {len(result)} keys')
    return result


# Read and normalise
with open(FILE, 'rb') as f:
    raw = f.read()
content = raw.replace(b'\r\n', b'\n').replace(b'\r', b'\n').decode('utf-8')

# Build English lines to append
en_lines = '\n'.join(f"      '{k}': '{v}'," for k, v in NEW_KEYS)

# Translate for all target langs
translations = {}
for lang_code, lang_name in LANG_TARGETS:
    print(f'Translating to {lang_name}...')
    translations[lang_code] = translate_keys(NEW_KEYS, lang_code, lang_name)

def insert_keys_into_block(content, lang_code, lang_name, kv_pairs):
    """Insert kv_pairs before the closing '    },' of a language block's translation object"""
    lang_marker = f'  {lang_code}: {{'
    lang_pos = content.find(lang_marker)
    if lang_pos == -1:
        print(f'ERROR: {lang_name} block not found')
        return content

    # Find the closing of the translation object: '    },' followed by blank line then '  },'
    # Pattern: look for \n\n    },\n\n  }, within this lang block
    # Find the next language block start (or end of resources)
    next_lang_pos = len(content)
    for lc, _ in LANG_TARGETS + [('en', ''), ('hi', ''), ('or', ''), ('ml', ''), ('kn', '')]:
        if lc == lang_code:
            continue
        p = content.find(f'\n  {lc}: {{', lang_pos + 1)
        if p != -1 and p < next_lang_pos:
            next_lang_pos = p
    # Also check for end of resources object
    end_res = content.find('\n};\n', lang_pos + 1)
    if end_res != -1 and end_res < next_lang_pos:
        next_lang_pos = end_res

    block = content[lang_pos:next_lang_pos]

    # Find the last occurrence of '      \'some.key\': ...' in the block
    # Then insert after it, before the closing '\n\n    },'
    # Look for the pattern: last key line followed by \n\n    },
    closing_pattern = re.search(r"\n\n    \},\n", block)
    if not closing_pattern:
        # Try alternative: \n    },\n
        closing_pattern = re.search(r"\n    \},\n", block)
    
    if not closing_pattern:
        print(f'WARNING: could not find closing pattern in {lang_name} block')
        print(repr(block[-200:]))
        return content
    
    insert_offset = lang_pos + closing_pattern.start()
    new_lines = '\n'.join(f"      '{k}': '{v}'," for k, v in kv_pairs)
    insert_text = '\n' + new_lines
    content = content[:insert_offset] + insert_text + content[insert_offset:]
    print(f'  Inserted {len(kv_pairs)} keys into {lang_name} block')
    return content


# Insert English keys
print('Inserting into en block...')
content = insert_keys_into_block(content, 'en', 'English', NEW_KEYS)

# Insert translated keys for each lang
for lang_code, lang_name in LANG_TARGETS:
    print(f'Inserting into {lang_name} block...')
    content = insert_keys_into_block(content, lang_code, lang_name, translations[lang_code])

with open(FILE, 'w', encoding='utf-8', newline='\n') as f:
    f.write(content)

print('\nDone! Verifying...')
with open(FILE, 'r') as f:
    v = f.read()
langs = re.findall(r'^\s{2}([a-z]{2}): \{', v, re.MULTILINE)
print(f'Language blocks: {langs}')
# Verify new key in each lang
for lc, ln in [('en','English')] + list(LANG_TARGETS):
    count = len(re.findall(r"'pt\.dash\.", v))
    break
pat = "'" + r"pt\.dash\."
count = len(re.findall(pat, v))
print(f'pt.dash.* occurrences total: {count}')
