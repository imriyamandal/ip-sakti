@echo off
title IP-SAKTI Frontend Web App (Port 3000)
echo ====================================================
echo Starting IP-SAKTI Sahayak Next.js Frontend Server...
echo ====================================================
cd /d "%~dp0frontend"
npm run dev
pause
