# start-local.ps1 — Chạy BlueMoon local KHÔNG dùng Docker
# Gồm 3 thành phần: MySQL portable -> Backend (9090) -> Frontend (3000)
# Dùng: powershell -File scripts\start-local.ps1

$ErrorActionPreference = 'Continue'
$root = Split-Path $PSScriptRoot -Parent
$mysqlBin = "D:\mysql-local\mysql-8.0.44-winx64\bin\mysqld.exe"
$myIni = "D:\mysql-local\my.ini"

function Test-Port($port) {
    return [bool](Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
}

# 1. MySQL portable
if (Test-Port 3306) {
    Write-Host "[MySQL] da chay tren port 3306" -ForegroundColor Green
} else {
    Write-Host "[MySQL] starting mysqld..." -ForegroundColor Cyan
    Start-Process -FilePath $mysqlBin -ArgumentList "--defaults-file=`"$myIni`"","--console" -WindowStyle Hidden
    $ok = $false
    for ($i = 0; $i -lt 20; $i++) {
        Start-Sleep -Seconds 1
        if (Test-Port 3306) { $ok = $true; break }
    }
    if ($ok) { Write-Host "[MySQL] OK port 3306" -ForegroundColor Green }
    else { Write-Host "[MySQL] FAIL - xem log D:\mysql-local\mysql-error.log" -ForegroundColor Red; exit 1 }
}

# 2. Backend Spring Boot (9090)
if (Test-Port 9090) {
    Write-Host "[Backend] da chay tren port 9090" -ForegroundColor Green
} else {
    Write-Host "[Backend] starting mvnw spring-boot:run..." -ForegroundColor Cyan
    Start-Process -FilePath "powershell" -ArgumentList "-NoProfile","-Command","cd '$root\Backend'; .\mvnw.cmd spring-boot:run" -WindowStyle Minimized
    Write-Host "[Backend] dang khoi dong (30-60s lan dau)..." -ForegroundColor Yellow
}

# 3. Frontend React (3000)
if ((Test-Port 3000) -or (Test-Port 3100)) {
    Write-Host "[Frontend] da chay" -ForegroundColor Green
} else {
    Write-Host "[Frontend] starting npm start..." -ForegroundColor Cyan
    Start-Process -FilePath "powershell" -ArgumentList "-NoProfile","-Command","cd '$root\FrontEnd'; npm start" -WindowStyle Minimized
}

Write-Host ""
Write-Host "Truy cap: http://localhost:3000  (admin / 1234567890)" -ForegroundColor Green
Write-Host "Backend API: http://localhost:9090/api" -ForegroundColor Green
