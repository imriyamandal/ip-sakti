# IP-SAKTI Sahayak Local Launcher
Write-Host "====================================================" -ForegroundColor Cyan
Write-Host "🚀 Launching IP-SAKTI Sahayak Full Stack Platform" -ForegroundColor Green
Write-Host "====================================================" -ForegroundColor Cyan

$WorkspaceRoot = $PSScriptRoot
Set-Location $WorkspaceRoot

# 1. Initialize SQLite Database & Tables
Write-Host "[1/3] Verifying Database Schema and Initial Seeding..." -ForegroundColor Yellow
$env:PYTHONPATH = "."
if (Test-Path ".\.venv\Scripts\python.exe") {
    & .\.venv\Scripts\python.exe -c "from backend.database.connection import init_db; init_db(); print('Database ready.')"
} else {
    python -c "from backend.database.connection import init_db; init_db(); print('Database ready.')"
}

# 2. Launch FastAPI Backend
Write-Host "[2/3] Launching FastAPI Backend on http://localhost:8000 ..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$WorkspaceRoot'; `$env:PYTHONPATH='.'; if (Test-Path '.\.venv\Scripts\python.exe') { .\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload } else { python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload }"

Start-Sleep -Seconds 2

# 3. Launch Next.js Frontend
Write-Host "[3/3] Launching Next.js Frontend on http://localhost:3000 ..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$WorkspaceRoot\frontend'; npm run dev"

Write-Host "`n✅ IP-SAKTI Platform is starting up!" -ForegroundColor Green
Write-Host "Frontend Portal: http://localhost:3000" -ForegroundColor Cyan
Write-Host "Backend API Docs: http://localhost:8000/docs`n" -ForegroundColor Cyan
