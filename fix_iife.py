#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Fix the IIFE closing brace that was missed."""
FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(FILE, 'r', encoding='utf-8') as f:
    src = f.read()

# The old replacement left the old close pattern; we need to wrap it properly
# Find the pattern where IIFE is not closed
OLD_CLOSE = """                })}
              </Stack>
            )}
          </Paper>

          {/* Notifications */}"""

NEW_CLOSE = """                  })}
                </Stack>
              );
            })()}
          </Paper>

          {/* Notifications */}"""

if OLD_CLOSE in src:
    src = src.replace(OLD_CLOSE, NEW_CLOSE, 1)
    print('OK: IIFE closing fixed')
else:
    print('MISS - searching nearby...')
    idx = src.find('Notifications')
    print(repr(src[idx-200:idx+20]))

with open(FILE, 'w', encoding='utf-8') as f:
    f.write(src)
print('Done.')
