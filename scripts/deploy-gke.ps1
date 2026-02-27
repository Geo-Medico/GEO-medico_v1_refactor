<#+
.SYNOPSIS
Automates opinionated GKE deployment for the healthcare platform.

.DESCRIPTION
Creates (or reuses) a GKE cluster, builds and pushes Docker images, patches
Kubernetes manifests with the provided GCP project ID, and applies them in order.
The script is idempotent and skips steps when resources already exist.
#>

[CmdletBinding()]
param(
	[Parameter(Mandatory = $true)]
	[string]$ProjectId,

	[string]$ClusterName = "healthcare-cluster",

	[string]$Region = "us-central1",

	[string]$Zone = "us-central1-a",

	[int]$MinNodes = 3,

	[int]$MaxNodes = 10,

	[string]$MachineType = "e2-standard-4",

	[switch]$SkipBuild,

	[switch]$SkipClusterCreate
)

$ErrorActionPreference = "Stop"

$scriptRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$repoRoot = Resolve-Path (Join-Path $scriptRoot "..")
$k8sRoot = Join-Path $repoRoot "k8s"
$tempK8sDir = Join-Path $k8sRoot ".gke-tmp"

function Assert-CommandExists {
	param([string]$Name)

	if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
		throw "Required command '$Name' is not available. Install it and rerun the script."
	}
}

function Invoke-CommandChecked {
	param([string]$Command)

	Write-Host "`n→ $Command" -ForegroundColor Cyan
	Invoke-Expression $Command
}

function Test-ClusterExists {
	try {
		$args = @("container", "clusters", "describe", $ClusterName, "--project", $ProjectId)

		if ($Zone) {
			$args += @("--zone", $Zone)
		}
		elseif ($Region) {
			$args += @("--region", $Region)
		}
		else {
			throw "Provide either Zone or Region."
		}

		& gcloud @args | Out-Null
		return $true
	}
	catch {
		return $false
	}
}

$locationFlag = if ($Zone) { "--zone $Zone" } elseif ($Region) { "--region $Region" } else { throw "Provide either Zone or Region." }

Assert-CommandExists -Name "gcloud"
Assert-CommandExists -Name "kubectl"
Assert-CommandExists -Name "docker"

Write-Host "Setting active project to $ProjectId" -ForegroundColor Green
Invoke-CommandChecked "gcloud config set project $ProjectId" | Out-Null

$servicesToEnable = @(
	"container.googleapis.com",
	"compute.googleapis.com",
	"containerregistry.googleapis.com"
)

Write-Host "Ensuring required Google APIs are enabled" -ForegroundColor Green
Invoke-CommandChecked "gcloud services enable $($servicesToEnable -join ' ') --project $ProjectId"

Write-Host "Configuring Docker authentication for gcr.io" -ForegroundColor Green
Invoke-CommandChecked "gcloud auth configure-docker gcr.io --project $ProjectId --quiet"

if (-not $SkipClusterCreate) {
	Write-Host "Checking for existing cluster '$ClusterName'" -ForegroundColor Green
	$clusterExists = Test-ClusterExists

	if (-not $clusterExists) {
		Write-Host "Creating cluster '$ClusterName'" -ForegroundColor Yellow
		Invoke-CommandChecked "gcloud container clusters create $ClusterName --project $ProjectId $locationFlag --enable-autoscaling --min-nodes $MinNodes --max-nodes $MaxNodes --num-nodes $MinNodes --machine-type $MachineType"
	}
	else {
		Write-Host "Cluster '$ClusterName' already exists. Skipping creation." -ForegroundColor Yellow
	}
}
else {
	Write-Host "Skipping cluster creation per --SkipClusterCreate" -ForegroundColor Yellow
}

Write-Host "Fetching cluster credentials" -ForegroundColor Green
Invoke-CommandChecked "gcloud container clusters get-credentials $ClusterName $locationFlag --project $ProjectId"

if (-not $SkipBuild) {
	Write-Host "Building and pushing Docker images" -ForegroundColor Green
	& (Join-Path $scriptRoot "build-and-push.ps1") -ProjectId $ProjectId
}
else {
	Write-Host "Skipping image build/push per --SkipBuild" -ForegroundColor Yellow
}

if (Test-Path $tempK8sDir) {
	Remove-Item $tempK8sDir -Recurse -Force
}
New-Item -ItemType Directory -Path $tempK8sDir | Out-Null

try {
	Get-ChildItem -Path $k8sRoot -Filter *.yaml | ForEach-Object {
		Copy-Item $_.FullName -Destination (Join-Path $tempK8sDir $_.Name)
	}

	Get-ChildItem -Path $tempK8sDir -Filter *.yaml | ForEach-Object {
		(Get-Content $_.FullName) -replace 'PROJECT_ID', $ProjectId |
			Set-Content $_.FullName
	}

	$manifestOrder = @(
		"00-namespace.yaml",
		"01-postgres.yaml",
		"02-user-service.yaml",
		"03-provider-service.yaml",
		"04-appointment-service.yaml",
		"05-medical-records-service.yaml",
		"06-consent-service.yaml",
		"07-billing-service.yaml",
		"08-analytics-service.yaml",
		"09-api-gateway.yaml",
		"10-frontend.yaml",
		"11-hpa.yaml"
	)

	Write-Host "Applying manifests" -ForegroundColor Green
	foreach ($manifest in $manifestOrder) {
		$manifestPath = Join-Path $tempK8sDir $manifest
		if (-not (Test-Path $manifestPath)) {
			throw "Missing manifest $manifestPath"
		}

		Invoke-CommandChecked "kubectl apply -f `"$manifestPath`""
	}

	$deployments = @(
		"user-service",
		"provider-service",
		"appointment-service",
		"medical-records-service",
		"consent-service",
		"billing-service",
		"analytics-service",
		"api-gateway",
		"frontend"
	)

	Write-Host "Waiting for deployments to become ready" -ForegroundColor Green
	foreach ($deployment in $deployments) {
		Invoke-CommandChecked "kubectl rollout status deployment/$deployment -n healthcare"
	}
}
finally {
	if (Test-Path $tempK8sDir) {
		Remove-Item $tempK8sDir -Recurse -Force
	}
}

Write-Host "`nDeployment complete!" -ForegroundColor Green
Write-Host "Use 'kubectl get svc -n healthcare' to view external IPs." -ForegroundColor Green