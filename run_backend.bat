@echo off
title IP-SAKTI Backend API (Port 8000)
echo ====================================================
echo Starting IP-SAKTI Sahayak FastAPI Backend Server...
echo ====================================================
cd /d "%~dp0"
set PYTHONPATH=.
if exist ".venv\Scripts\python.exe" (
    .venv\Scripts\python.exe -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
) else (
    python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
)
pause
