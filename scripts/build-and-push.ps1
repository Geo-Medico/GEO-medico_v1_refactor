# Build and push all Docker images to Google Container Registry
# Usage: .\build-and-push.ps1 YOUR_PROJECT_ID

param(
    [Parameter(Mandatory=$true)]
    [string]$ProjectId
)

$Registry = "gcr.io/$ProjectId"

Write-Host "Building and pushing images to $Registry" -ForegroundColor Green

# Array of services
$services = @(
    @{Name="user-service"; Path="services/user-service"},
    @{Name="provider-service"; Path="services/provider-service"},
    @{Name="appointment-service"; Path="services/appointment-service"},
    @{Name="medical-records-service"; Path="services/medical-records-service"},
    @{Name="consent-service"; Path="services/consent-service"},
    @{Name="billing-service"; Path="services/billing-service"},
    @{Name="analytics-service"; Path="services/analytics-service"},
    @{Name="api-gateway"; Path="api-gateway"},
    @{Name="frontend"; Path="frontend"}
)

# Build and push each service
foreach ($service in $services) {
    $name = $service.Name
    $path = $service.Path
    
    Write-Host "`nBuilding $name from $path..." -ForegroundColor Yellow
    
    docker build -t "$Registry/${name}:latest" "./$path"
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "Pushing $name to registry..." -ForegroundColor Yellow
        docker push "$Registry/${name}:latest"
        Write-Host "✓ $name completed" -ForegroundColor Green
    } else {
        Write-Host "✗ Failed to build $name" -ForegroundColor Red
        exit 1
    }
}

Write-Host "`nAll images built and pushed successfully!" -ForegroundColor Green
Write-Host "`nNext steps:" -ForegroundColor Cyan
Write-Host "1. Update k8s/*.yaml files with your project ID"
Write-Host "2. Run: kubectl apply -f k8s/"
