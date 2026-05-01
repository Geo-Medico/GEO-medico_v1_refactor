#!/usr/bin/env python3
"""
Patch AdminUsers.jsx:
1. Add BadgeIcon import
2. Add selectedCardUserId state
3. Add ID Card icon button per user row (only if approved)
4. Add IdCardModal render at the bottom
"""

ADM = '/opt/healthcare/frontend/src/pages/AdminUsers.jsx'
with open(ADM) as f:
    s = f.read()

changed = False

# 1. Add BadgeIcon import alongside existing MUI icon imports
BADGE_IMP = "import BadgeIcon from '@mui/icons-material/Badge';"
if BADGE_IMP not in s:
    s = s.replace(
        "import LockResetIcon from '@mui/icons-material/LockReset';",
        "import LockResetIcon from '@mui/icons-material/LockReset';\nimport BadgeIcon from '@mui/icons-material/Badge';",
        1
    )
    changed = True
    print('OK: BadgeIcon import added')
else:
    print('SKIP: BadgeIcon already imported')

# 2. Add selectedCardUserId state near other state declarations
STATE_OLD = "  const [syncingId, setSyncingId] = useState(null);"
STATE_NEW = "  const [syncingId, setSyncingId] = useState(null);\n  const [cardUserId, setCardUserId] = useState(null);"
if STATE_OLD in s and 'cardUserId' not in s:
    s = s.replace(STATE_OLD, STATE_NEW, 1)
    changed = True
    print('OK: cardUserId state added')
else:
    print('SKIP: state already present or anchor missing')

# 3. Add ID Card icon button in the user actions area
# Insert BEFORE the Delete button tooltip (last action, always present)
# The delete button uses: onClick={() => handleDeleteUser(u)}
OLD_DELETE = (
    '                              {/* Delete */}\n'
    "                              {u.role !== 'admin' && (\n"
    '                                <Tooltip title="Delete User">\n'
    '                                  <IconButton size="small" onClick={() => handleDeleteUser(u)} sx={{ color: \'#c62828\' }}>\n'
    '                                    <DeleteIcon fontSize="small" />\n'
    '                                  </IconButton>\n'
    '                                </Tooltip>\n'
    '                              )}\n'
)
NEW_DELETE = (
    '                              {/* ID Card */}\n'
    "                              {(u.approval_status === 'approved' || !u.approval_status) && (\n"
    '                                <Tooltip title="View ID Card">\n'
    '                                  <IconButton size="small" onClick={() => setCardUserId(u.id)} sx={{ color: \'#6c63ff\' }}>\n'
    '                                    <BadgeIcon fontSize="small" />\n'
    '                                  </IconButton>\n'
    '                                </Tooltip>\n'
    '                              )}\n'
    '                              {/* Delete */}\n'
    "                              {u.role !== 'admin' && (\n"
    '                                <Tooltip title="Delete User">\n'
    '                                  <IconButton size="small" onClick={() => handleDeleteUser(u)} sx={{ color: \'#c62828\' }}>\n'
    '                                    <DeleteIcon fontSize="small" />\n'
    '                                  </IconButton>\n'
    '                                </Tooltip>\n'
    '                              )}\n'
)
if OLD_DELETE in s and 'setCardUserId(u.id)' not in s:
    s = s.replace(OLD_DELETE, NEW_DELETE, 1)
    changed = True
    print('OK: ID Card button added per user row')
else:
    print('SKIP/MISS: ID Card button per row', 'already' if 'setCardUserId(u.id)' in s else 'anchor not found')
    # Debug
    idx = s.find('Delete User')
    if idx != -1:
        print('  Context around Delete User:', repr(s[idx-200:idx+200]))

# 4. Add IdCardModal render before the last </Container>
# The file ends with </Container>\n);\n}\n  or similar
CLOSE_OLD = "\nexport default AdminUsers;"
CLOSE_NEW = "\n      <IdCardModal open={Boolean(cardUserId)} onClose={() => setCardUserId(null)} userId={cardUserId} />\nexport default AdminUsers;"
if 'IdCardModal open={Boolean(cardUserId)}' not in s:
    pos = s.rfind(CLOSE_OLD)
    if pos != -1:
        s = s[:pos] + CLOSE_NEW + s[pos + len(CLOSE_OLD):]
        changed = True
        print('OK: IdCardModal render added')
    else:
        print('MISS: export default anchor not found')
else:
    print('SKIP: IdCardModal render already present')

if changed:
    with open(ADM, 'w') as f:
        f.write(s)
    print('\nAdminUsers.jsx updated.')
else:
    print('\nNo changes.')
