#!/bin/bash
sudo docker inspect healthcare-provider-service-1 | grep -A2 JWT_SECRET
