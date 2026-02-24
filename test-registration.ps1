# test-registration.ps1 - Test user registration
Write-Host "Testing Healthcare Platform Registration" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ""

# Test data
$testUser = @{
    email = "testuser@example.com"
    password = "SecurePass123"
    firstName = "Test"
    lastName = "User"
    role = "patient"
    phone = "555-1234"
} | ConvertTo-Json

Write-Host "1. Testing User Service health..." -ForegroundColor Yellow
try {
    $health = Invoke-RestMethod -Uri "http://localhost:3001/health" -Method GET
    Write-Host "   User Service: $($health.status)" -ForegroundColor Green
} catch {
    Write-Host "   User Service: FAILED - $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "   Make sure services are running: .\start-dev.ps1" -ForegroundColor Yellow
    exit 1
}

Write-Host ""
Write-Host "2. Testing API Gateway health..." -ForegroundColor Yellow
try {
    $health = Invoke-RestMethod -Uri "http://localhost:8080/health" -Method GET
    Write-Host "   API Gateway: $($health.status)" -ForegroundColor Green
} catch {
    Write-Host "   API Gateway: FAILED - $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "3. Testing registration endpoint..." -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "http://localhost:8080/api/auth/register" `
        -Method POST `
        -ContentType "application/json" `
        -Body $testUser
    
    Write-Host "   Registration: SUCCESS" -ForegroundColor Green
    Write-Host "   User ID: $($response.user.id)" -ForegroundColor Gray
    Write-Host "   Email: $($response.user.email)" -ForegroundColor Gray
    Write-Host "   Role: $($response.user.role)" -ForegroundColor Gray
    Write-Host "   Token received: Yes" -ForegroundColor Gray
} catch {
    Write-Host "   Registration: FAILED" -ForegroundColor Red
    Write-Host "   Status Code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
    Write-Host "   Status Description: $($_.Exception.Response.StatusDescription)" -ForegroundColor Red
    
    if ($_.ErrorDetails.Message) {
        try {
            $errorDetail = $_.ErrorDetails.Message | ConvertFrom-Json
            Write-Host "   Error: $($errorDetail.error)" -ForegroundColor Red
            
            if ($errorDetail.errors) {
                Write-Host "   Validation errors:" -ForegroundColor Yellow
                foreach ($err in $errorDetail.errors) {
                    Write-Host "     - $($err.msg): $($err.param)" -ForegroundColor Gray
                }
            }
        } catch {
            Write-Host "   Raw Error: $($_.ErrorDetails.Message)" -ForegroundColor Red
        }
    } else {
        Write-Host "   Error: $($_.Exception.Message)" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "Test complete!" -ForegroundColor Cyan
Write-Host ""
Write-Host "To start services: .\start-dev.ps1" -ForegroundColor Gray
Write-Host "To stop services: .\stop-dev.ps1" -ForegroundColor Gray
Write-Host ""
