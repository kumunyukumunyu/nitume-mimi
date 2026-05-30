# NITUME MIMI — Anzisha backend ya demo (migrate + seed + runserver)
param(
    [switch]$SkipSeed,
    [switch]$Metro
)

$ErrorActionPreference = "Stop"
$Root = Split-Path $PSScriptRoot -Parent
$Backend = Join-Path $Root "backend"
$VenvPython = Join-Path $Backend ".venv\Scripts\python.exe"

function Write-Step([string]$msg) {
    Write-Host ""
    Write-Host "==> $msg" -ForegroundColor Cyan
}

if (-not (Test-Path $Backend)) {
    throw "Backend folder not found: $Backend"
}

if (Test-Path $VenvPython) {
    $py = $VenvPython
} else {
    $py = "python"
}

Write-Step "NITUME MIMI — Ready for Demo"
Write-Host "Root: $Root"

Push-Location $Backend
try {
    Write-Step "Database migrate"
    & $py manage.py migrate
    if (-not $SkipSeed) {
        Write-Step "Seed demo data (users, drivers, admin)"
        & $py manage.py seed_demo
    }
} finally {
    Pop-Location
}

$runCmd = @"
Set-Location '$Backend'
if (Test-Path '.venv\Scripts\Activate.ps1') { . .venv\Scripts\Activate.ps1 }
Write-Host 'Django API: http://0.0.0.0:8000/api/v1/' -ForegroundColor Green
python manage.py runserver 0.0.0.0:8000
"@

Write-Step "Starting Django (new window)"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $runCmd

if ($Metro) {
    $metroCmd = @"
Set-Location '$Root'
Write-Host 'Metro bundler — http://localhost:8081' -ForegroundColor Green
npx react-native start
"@
    Write-Step "Starting Metro (new window)"
    Start-Process powershell -ArgumentList "-NoExit", "-Command", $metroCmd
}

Write-Host ""
Write-Host "Backend:  http://localhost:8000/api/v1/" -ForegroundColor Green
Write-Host "Android:  http://10.0.2.2:8000 (emulator)" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  1. Edit src/config/appRole.ts (customer | driver | admin)"
if (-not $Metro) {
    Write-Host "  2. npm start   (or: npm run demo -- -Metro)"
}
Write-Host "  3. npx react-native run-android"
Write-Host ""
Write-Host "Flows: DEMO_FLOW.md | Accounts in README.md" -ForegroundColor DarkGray
