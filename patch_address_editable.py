#!/usr/bin/env python3
"""Make the address field in EmergencyFlow.jsx editable."""

PAGE = '/opt/healthcare/frontend/src/pages/EmergencyFlow.jsx'

with open(PAGE, 'r') as f:
    src = f.read()

# 1. Add a separate addressText state right after userLocation state
old_state = "  const [userLocation, setUserLocation] = useState(null); // { lat, lng, address }"
new_state = (
    "  const [userLocation, setUserLocation] = useState(null); // { lat, lng, address }\n"
    "  const [addressText, setAddressText] = useState(''); // editable address display"
)
if old_state in src:
    src = src.replace(old_state, new_state, 1)
    print('OK: added addressText state')
else:
    print('MISS: userLocation state')

# 2. When setUserLocation is called from geolocation, also set addressText
old_set = "        setUserLocation({ lat, lng, address });"
new_set = (
    "        setUserLocation({ lat, lng, address });\n"
    "        setAddressText(address);"
)
if old_set in src:
    src = src.replace(old_set, new_set, 1)
    print('OK: sync addressText on geolocation')
else:
    print('MISS: setUserLocation call')

# 3. Replace the static location pill with an editable TextField
old_pill = """            {/* Location pill */}
            <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: '#fff8e1', border: '1px solid #ffe082', mb: 2.5, display: 'flex', alignItems: 'center', gap: 1 }}>
              <LocationOnIcon sx={{ color: '#f57f17', flexShrink: 0 }} />
              {locationLoading ? (
                <Typography variant="body2" color="text.secondary">Detecting your location\u231b</Typography>
              ) : userLocation ? (
                <Typography variant="body2" noWrap sx={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {userLocation.address}
                </Typography>
              ) : (
                <Button size="small" startIcon={<MyLocationIcon />} onClick={getLocation}>
                  Detect Location
                </Button>
              )}
            </Box>"""

new_pill = """            {/* Location — editable */}
            <TextField
              fullWidth
              size="small"
              label="Pickup Address"
              value={addressText}
              onChange={(e) => {
                setAddressText(e.target.value);
                // keep lat/lng but update address text
                setUserLocation((prev) => prev ? { ...prev, address: e.target.value } : { lat: null, lng: null, address: e.target.value });
              }}
              placeholder={locationLoading ? 'Detecting your location\u231b' : 'Enter or edit your pickup address'}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LocationOnIcon sx={{ color: '#f57f17' }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <Tooltip title="Re-detect my location">
                      <span>
                        <IconButton size="small" onClick={getLocation} disabled={locationLoading}>
                          <MyLocationIcon fontSize="small" />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </InputAdornment>
                ),
              }}
              sx={{ mb: 2.5, bgcolor: '#fff8e1', borderRadius: 2,
                '& .MuiOutlinedInput-root': { borderRadius: 2 },
                '& fieldset': { borderColor: '#ffe082' }
              }}
            />"""

if old_pill in src:
    src = src.replace(old_pill, new_pill, 1)
    print('OK: replaced static pill with editable TextField')
else:
    # try without the unicode escape (in case file has literal char)
    import re
    pattern = r'\{/\* Location pill \*/\}.*?</Box>'
    m = re.search(pattern, src, re.DOTALL)
    if m:
        src = src[:m.start()] + new_pill + src[m.end():]
        print('OK: replaced via regex')
    else:
        print('MISS: location pill block')

# 4. Ensure InputAdornment, Tooltip, IconButton are imported from @mui/material
# Check if InputAdornment is already imported
if 'InputAdornment' not in src:
    src = src.replace(
        "import { Box,",
        "import { Box, InputAdornment, Tooltip, IconButton,",
        1
    )
    print('OK: added InputAdornment/Tooltip/IconButton imports')
elif 'Tooltip' not in src:
    src = src.replace('InputAdornment,', 'InputAdornment, Tooltip, IconButton,', 1)
    print('OK: added Tooltip/IconButton imports')
else:
    print('OK: MUI imports already present')

# 5. Update the disabled condition — allow proceed when addressText is non-empty (no lat/lng needed)
old_disabled = "disabled={!complaint.trim() || !userLocation}"
new_disabled = "disabled={!complaint.trim() || !addressText.trim()}"
if old_disabled in src:
    src = src.replace(old_disabled, new_disabled, 1)
    print('OK: updated disabled condition')
else:
    print('MISS: disabled condition')

with open(PAGE, 'w') as f:
    f.write(src)
print('\nDone.')
