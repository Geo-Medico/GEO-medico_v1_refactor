#!/usr/bin/env python3
with open('/opt/ambulance/client/src/pages/patient/TrackingPage.tsx', 'r') as f:
    src = f.read()

# 1. Add ArrowLeft to lucide imports
src = src.replace(
    'import { Phone, Clock, MapPin, CheckCircle, Radio, User } from "lucide-react";',
    'import { Phone, Clock, MapPin, CheckCircle, Radio, User, ArrowLeft } from "lucide-react";'
)

# 2. Replace the header div to include a back button
old_header = '''      {/* Header */}
      <div className={`px-4 py-4 text-white ${isCancelled ? "bg-gray-600" : "bg-red-600"}`}>
        <h1 className="font-bold text-lg">Emergency Tracking</h1>
        <div className="flex items-center gap-2 mt-1">
          {request && <Badge value={request.status} className="bg-white/20 text-white" />}
          {request?.severity && <Badge value={request.severity} className="bg-white/20 text-white" />}
        </div>
      </div>'''

new_header = '''      {/* Header */}
      <div className={`px-4 py-4 text-white ${isCancelled ? "bg-gray-600" : "bg-red-600"}`}>
        <div className="flex items-center gap-3">
          <button
            onClick={() => window.history.length > 1 ? window.history.back() : (window.location.href = "/")}
            className="p-1.5 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
            aria-label="Back to dashboard"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <h1 className="font-bold text-lg">Emergency Tracking</h1>
            <div className="flex items-center gap-2 mt-0.5">
              {request && <Badge value={request.status} className="bg-white/20 text-white" />}
              {request?.severity && <Badge value={request.severity} className="bg-white/20 text-white" />}
            </div>
          </div>
        </div>
      </div>'''

if old_header in src:
    src = src.replace(old_header, new_header)
    print("Header patched OK")
else:
    print("ERROR: could not find header block")
    import sys; sys.exit(1)

with open('/opt/ambulance/client/src/pages/patient/TrackingPage.tsx', 'w') as f:
    f.write(src)
print("Done")
