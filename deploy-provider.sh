#!/bin/bash
sudo cp /tmp/hospitalBilling.js /opt/healthcare/services/provider-service/src/routes/hospitalBilling.js
sudo docker restart healthcare-provider-service-1
sleep 4
sudo docker ps --filter name=provider-service
