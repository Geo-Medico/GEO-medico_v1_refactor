#!/bin/bash
find /opt/healthcare -name "App.jsx" -o -name "HospitalDashboard.jsx" -o -name "Navigation.jsx" 2>/dev/null | head -10
