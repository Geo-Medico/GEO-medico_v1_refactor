#!/bin/bash
sudo find /opt /home /var/app -name 'docker-compose*.yml' 2>/dev/null | head -10
sudo ls /opt/healthcare/ 2>/dev/null || sudo ls /opt/ 2>/dev/null
