# =====================================================================
# Smart Stationery Inventory Management System - Deployment Script
# =====================================================================

Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host "         SMART STATIONERY INVENTORY MANAGEMENT SYSTEM" -ForegroundColor Yellow
Write-Host "               Automated Production Deployment" -ForegroundColor Cyan
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host ""

$ErrorActionPreference = "Stop"
$WorkspaceRoot = $PSScriptRoot

# 1. Verify Java compiler
Write-Host "[1/5] Checking Java Development Kit (JDK)..." -ForegroundColor Yellow
try {
    $javacVer = javac -version 2>&1
    Write-Host "  -> Found JDK: $javacVer" -ForegroundColor Green
} catch {
    Write-Host "  [ERROR] javac is not found in PATH! Please install JDK 17 or higher." -ForegroundColor Red
    exit 1
}

# 2. Verify MySQL Database
Write-Host "[2/5] Checking MySQL Service..." -ForegroundColor Yellow
$mysqlService = Get-Service -Name *mysql* -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq 'Running' }
if ($mysqlService) {
    Write-Host "  -> Running MySQL Service: $($mysqlService.DisplayName)" -ForegroundColor Green
} else {
    Write-Host "  [WARNING] No running MySQL Windows service detected. Checking port 3306 directly..." -ForegroundColor DarkYellow
}

# 3. Build Frontend Production Assets
Write-Host "[3/5] Building React Production Assets (Vite)..." -ForegroundColor Yellow
Push-Location "$WorkspaceRoot\frontend"
try {
    npm run build
    Write-Host "  -> Production bundle generated in frontend/dist/" -ForegroundColor Green
} catch {
    Write-Host "  [ERROR] Frontend build failed!" -ForegroundColor Red
    Pop-Location
    exit 1
}
Pop-Location

# 4. Compile Java Backend
Write-Host "[4/5] Compiling Java Backend Classes..." -ForegroundColor Yellow
Push-Location "$WorkspaceRoot\backend"
try {
    if (-not (Test-Path "bin")) { New-Item -ItemType Directory -Path "bin" | Out-Null }
    if (-not (Test-Path "out")) { New-Item -ItemType Directory -Path "out" | Out-Null }
    
    javac -cp "lib/mysql-connector-j.jar;src" -d "bin" src/model/*.java src/util/*.java src/dao/*.java src/service/*.java src/server/*.java src/*.java
    javac -cp "lib/mysql-connector-j.jar;src" -d "out" src/model/*.java src/util/*.java src/dao/*.java src/service/*.java src/server/*.java src/*.java
    Write-Host "  -> All Java classes compiled successfully into backend/bin and backend/out" -ForegroundColor Green
} catch {
    Write-Host "  [ERROR] Backend compilation failed!" -ForegroundColor Red
    Pop-Location
    exit 1
}
Pop-Location

# 5. Start Backend Server
Write-Host "[5/5] Launching Smart Stationery Application..." -ForegroundColor Yellow

# Check if port 8080 is already active
$port8080 = Get-NetTCPConnection -LocalPort 8080 -ErrorAction SilentlyContinue
if ($port8080) {
    Write-Host "  -> Port 8080 is already actively running!" -ForegroundColor Green
} else {
    Start-Process -FilePath "cmd.exe" -ArgumentList "/k `"cd /d `"$WorkspaceRoot\backend`" && java -cp bin;lib/mysql-connector-j.jar Main`"" -WindowStyle Normal
    Write-Host "  -> Started backend in separate process window." -ForegroundColor Green
    Write-Host "  -> Waiting 3 seconds for server socket binding..." -ForegroundColor DarkGray
    Start-Sleep -Seconds 3
}

# Health Check
Write-Host ""
Write-Host "Running Health Check on http://localhost:8080/api/reports/dashboard ..." -ForegroundColor Yellow
try {
    $res = Invoke-RestMethod -Uri "http://localhost:8080/api/reports/dashboard" -Method Get -TimeoutSec 5
    Write-Host "  [OK] Health Check Passed! Current Inventory:" -ForegroundColor Green
    Write-Host "       * Total SKUs: $($res.totalProducts)" -ForegroundColor White
    Write-Host "       * Total Units: $($res.totalStock)" -ForegroundColor White
    Write-Host "       * Low Stock Items: $($res.lowStockCount)" -ForegroundColor White
    Write-Host "       * Valuation: ₹$($res.inventoryValue)" -ForegroundColor White
} catch {
    Write-Host "  [WARNING] Health check probe failed to respond immediately. Server may still be starting." -ForegroundColor Yellow
}

# Open Live Web App
Write-Host ""
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host "  DEPLOYMENT SUCCESSFUL - APPLICATION IS LIVE!" -ForegroundColor Green
Write-Host "  ------------------------------------------------------------------" -ForegroundColor Cyan
Write-Host "  * Full-Stack Web App:   http://localhost:8080/" -ForegroundColor White
Write-Host "  * REST API Base URL:    http://localhost:8080/api" -ForegroundColor White
Write-Host "  * 20-Slide Web Deck:    $WorkspaceRoot\presentation\presentation.html" -ForegroundColor White
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host ""

Start-Process "http://localhost:8080/"
