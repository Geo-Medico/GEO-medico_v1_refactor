#!/bin/bash
# Adds trust proxy setting to ambulance backend server.ts
FILE=/opt/ambulance/src/server.ts
if grep -q 'trust proxy' "$FILE"; then
  echo "trust proxy already set"
else
  # Insert after 'const app = express();'
  awk '/const app = express\(\);/{print; print "app.set(\"trust proxy\", 1);"; next}1' "$FILE" > /tmp/server.ts.tmp
  sudo mv /tmp/server.ts.tmp "$FILE"
  echo "Added trust proxy"
fi
grep -n 'trust proxy\|const app = express' "$FILE"
