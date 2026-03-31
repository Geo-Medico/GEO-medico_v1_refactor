$zone = "us-east4-c"
$vm   = "geomedico-vm"

Write-Host "=== SCP files to VM ==="
gcloud compute scp `
  services/user-service/src/routes/auth.js `
  services/user-service/src/routes/users.js `
  services/user-service/src/models/User.js `
  services/user-service/src/config/database.js `
  frontend/public/vite.svg `
  frontend/src/pages/AdminUsers.jsx `
  deploy/gcp/deploy-register-fix.sh `
  "${vm}:/tmp/" `
  --zone $zone

Write-Host "=== Running deploy-register-fix.sh on VM ==="
gcloud compute ssh $vm --zone $zone `
  --command "sudo bash /tmp/deploy-register-fix.sh"
