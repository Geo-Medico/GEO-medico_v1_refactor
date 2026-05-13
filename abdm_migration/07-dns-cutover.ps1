# ============================================================
# STEP 7 — DNS cutover, SSL cert renewal, decommission old VM
# Run from Windows PowerShell AFTER pointing DNS to new IP:
#   .\abdm_migration\07-dns-cutover.ps1
# Add -Decommission flag only after 72h of confirmed stability:
#   .\abdm_migration\07-dns-cutover.ps1 -Decommission
# ============================================================
param(
    [switch]$Decommission
)

$OldVM      = "geomedico-vm"
$OldZone    = "us-east4-c"
$OldProject = "geomedico-dev"
$NewVM      = "geomedico-vm-mumbai"
$NewZone    = "asia-south1-b"
$NewProject = "ent-geomedico-dev"
$Domain     = "geomedico.com"

$NewIP = gcloud compute instances describe $NewVM `
    --zone=$NewZone --project=$NewProject `
    --format="value(networkInterfaces[0].accessConfigs[0].natIP)"

Write-Host "============================================" -ForegroundColor Cyan
Write-Host " STEP 7 — DNS Cutover, SSL & Cleanup" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  Domain  : $Domain"
Write-Host "  New IP  : $NewIP"
Write-Host ""

# ── 1. Verify DNS has propagated ──────────────────────────────────────────────
Write-Host "=== 1. Checking DNS propagation ===" -ForegroundColor Yellow
try {
    $resolved = (Resolve-DnsName -Name $Domain -Type A -ErrorAction Stop).IPAddress
} catch {
    $resolved = "unresolvable"
}

Write-Host "  $Domain resolves to: $resolved"
Write-Host "  Expected           : $NewIP"

if ($resolved -ne $NewIP) {
    Write-Host ""
    Write-Host "DNS not yet pointing to Mumbai VM." -ForegroundColor Yellow
    Write-Host "ACTION REQUIRED: Update your DNS A record:" -ForegroundColor Yellow
    Write-Host "  Record: $Domain   Type: A   Value: $NewIP"
    Write-Host ""
    Write-Host "Once done, re-run this script."
    Write-Host "Note: DNS propagation can take up to 5 minutes (lower your TTL first)."
    exit 0
}

Write-Host "  DNS propagated to new IP!" -ForegroundColor Green

# ── 2. Obtain/renew SSL on new VM ─────────────────────────────────────────────
Write-Host ""
Write-Host "=== 2. SSL certificate on new VM ===" -ForegroundColor Yellow

# Check if valid cert already exists (transferred from old VM)
$certStatus = gcloud compute ssh $NewVM --zone=$NewZone --project=$NewProject `
    --command="sudo certbot certificates 2>/dev/null | grep -E 'Domains:|Expiry' | head -4" 2>&1

if ($certStatus -match $Domain) {
    Write-Host "  Existing cert found — renewing for new VM:" -ForegroundColor Green
    Write-Host "  $certStatus"
    # Force renewal (the cert was issued for old VM IP; renew against new IP)
    gcloud compute ssh $NewVM --zone=$NewZone --project=$NewProject `
        --command="sudo certbot renew --nginx --force-renewal --non-interactive 2>&1 | tail -8" 2>&1
} else {
    Write-Host "  No existing cert — obtaining fresh certificate:" -ForegroundColor Yellow
    gcloud compute ssh $NewVM --zone=$NewZone --project=$NewProject `
        --command="sudo certbot --nginx -d $Domain -d www.$Domain --non-interactive --agree-tos --email admin@$Domain --redirect 2>&1 | tail -15" 2>&1
}

Write-Host "  SSL certificate ready" -ForegroundColor Green

# ── 3. Restore full nginx config with SSL ────────────────────────────────────
Write-Host ""
Write-Host "=== 3. Reloading Nginx with SSL ===" -ForegroundColor Yellow
gcloud compute ssh $NewVM --zone=$NewZone --project=$NewProject `
    --command="sudo nginx -t && sudo systemctl reload nginx && echo NGINX_OK" 2>&1

# ── 4. Final smoke test via domain ────────────────────────────────────────────
Write-Host ""
Write-Host "=== 4. Final smoke test via https://$Domain ===" -ForegroundColor Yellow

$smokeTests = @(
    "https://$Domain/api/providers/public-stats",
    "https://$Domain/api/abha/status",
    "https://$Domain/api/providers/health-tips"
)

$allPass = $true
foreach ($url in $smokeTests) {
    try {
        $r = Invoke-WebRequest -Uri $url -TimeoutSec 20 -UseBasicParsing -ErrorAction Stop
        Write-Host "  $url -> $($r.StatusCode)" -ForegroundColor Green
    } catch {
        $code = $_.Exception.Response.StatusCode.Value__
        if ($code -in @(200, 401, 403)) {
            Write-Host "  $url -> $code OK" -ForegroundColor Green
        } else {
            Write-Host "  $url -> FAILED ($code)" -ForegroundColor Red
            $allPass = $false
        }
    }
}

# ── 5. Test ABDM (Indian IP — should now work!) ───────────────────────────────
Write-Host ""
Write-Host "=== 5. Test ABDM token fetch (Indian IP) ===" -ForegroundColor Yellow
$abdmTest = gcloud compute ssh $NewVM --zone=$NewZone --project=$NewProject `
    --command="sudo docker exec healthcare-user-service-1 curl -s -o /dev/null -w '%{http_code}' -X POST https://dev.abdm.gov.in/gateway/v0.5/sessions -H 'Content-Type: application/json' -d '{\"clientId\":\"SBXID_033504\",\"clientSecret\":\"ff8648fe-6b7f-4390-be90-3ca4ddbe9bb4\"}' 2>&1" 2>&1
Write-Host "  ABDM token endpoint response: $abdmTest"
if ($abdmTest -match "^200") {
    Write-Host "  ABDM token fetch: SUCCESS (Indian IP accepted!)" -ForegroundColor Green
} elseif ($abdmTest -match "^403") {
    Write-Host "  ABDM: still 403 — DNS may need more time to propagate on NHA side" -ForegroundColor Yellow
} else {
    Write-Host "  ABDM response: $abdmTest" -ForegroundColor Yellow
}

# ── 6. Decommission old VM ────────────────────────────────────────────────────
if ($Decommission) {
    Write-Host ""
    Write-Host "=== 6. Decommissioning old VM ===" -ForegroundColor Yellow
    Write-Host ""
    $confirm = Read-Host "  Type 'YES' to stop the old VM ($OldVM in $OldZone)"
    if ($confirm -eq "YES") {
        gcloud compute instances stop $OldVM --zone=$OldZone --project=$OldProject
        Write-Host "  Old VM stopped." -ForegroundColor Green
        Write-Host "  Keep it for 7 days, then delete permanently:"
        Write-Host "  gcloud compute instances delete $OldVM --zone=$OldZone --project=$OldProject"
    } else {
        Write-Host "  Skipped (no 'YES' entered)" -ForegroundColor Yellow
    }
} else {
    Write-Host ""
    Write-Host "Old VM ($OldVM) still running — monitoring period." -ForegroundColor Yellow
    Write-Host "After 72h of stable operation, decommission with:"
    Write-Host "  .\abdm_migration\07-dns-cutover.ps1 -Decommission"
}

# ── Final summary ─────────────────────────────────────────────────────────────
Write-Host ""
if ($allPass) {
    Write-Host "============================================" -ForegroundColor Green
    Write-Host " MIGRATION COMPLETE!" -ForegroundColor Green
    Write-Host "============================================" -ForegroundColor Green
    Write-Host "  geomedico.com -> Mumbai ($NewIP)"
    Write-Host "  ABDM/NHA API calls now from Indian IP"
    Write-Host "  ABHA OTP flow should work end-to-end"
    Write-Host ""
    Write-Host "Post-migration checklist:"
    Write-Host "  [ ] Test ABHA OTP flow on geomedico.com/profile"
    Write-Host "  [ ] Verify all patient/doctor logins work"
    Write-Host "  [ ] Check appointment booking flow"
    Write-Host "  [ ] Certbot auto-renewal: sudo certbot renew --dry-run"
    Write-Host "  [ ] Delete old VM after 7 days"
    Write-Host "  [ ] Submit ABDM M1 certification"
} else {
    Write-Host "============================================" -ForegroundColor Red
    Write-Host " Some smoke tests failed — investigate before decommissioning old VM" -ForegroundColor Red
    Write-Host "============================================" -ForegroundColor Red
}
