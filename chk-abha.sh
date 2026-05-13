#!/usr/bin/env bash
grep -n AbhaLinkCard /opt/healthcare/frontend/src/pages/PatientProfile.jsx 2>&1 || echo "NOT IN FILE"
grep -c AbhaLinkCard /opt/healthcare/frontend/src/components/AbhaLinkCard.jsx 2>&1 || echo "COMPONENT MISSING"
