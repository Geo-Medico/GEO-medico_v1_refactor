#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
fix_doctor_ternary.py

fix_cal_click.py accidentally converted the doctor dashboard's
filteredRequests ternary close into an IIFE. Revert it.

WRONG (doctor section lines ~1187-1190):
                  })}          <- 18 spaces (was 16)
                </Stack>       <- 16 spaces (was 14)
              );               <- 14 spaces (WRONG - IIFE return)
            })()}              <- 12 spaces (WRONG - IIFE close)

CORRECT (restore to ternary close):
                })}            <- 16 spaces
              </Stack>         <- 14 spaces
            )}                 <- 12 spaces
"""

FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(FILE, 'r', encoding='utf-8') as f:
    src = f.read()

# The wrong IIFE pattern in the doctor section.
# We need context to ensure we only fix the DOCTOR section
# (before the patient section which should keep its IIFE).
# Doctor section has </Grid> after </Paper>, not {/* Notifications */}
OLD_DOCTOR = (
    "                  })}\n"
    "                </Stack>\n"
    "              );\n"
    "            })()}\n"
    "          </Paper>\n"
    "        </Grid>\n"
    "      </Grid>\n"
)

NEW_DOCTOR = (
    "                })}\n"
    "              </Stack>\n"
    "            )}\n"
    "          </Paper>\n"
    "        </Grid>\n"
    "      </Grid>\n"
)

if OLD_DOCTOR in src:
    src = src.replace(OLD_DOCTOR, NEW_DOCTOR, 1)
    print('OK: doctor ternary close restored')
else:
    print('MISS: pattern not found. Searching for partial matches...')
    # debug: find the </Grid></Grid> section
    idx = src.find("        </Grid>\n"
                   "      </Grid>\n")
    if idx == -1:
        print('  also no </Grid></Grid> found')
    else:
        print('  </Grid></Grid> context:')
        print(repr(src[max(0,idx-200):idx+50]))

with open(FILE, 'w', encoding='utf-8') as f:
    f.write(src)
print('Done.')
