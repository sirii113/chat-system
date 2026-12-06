@echo off
cd /d "%~dp0"
if not exist node_modules call npm install
if not exist .env if exist .env.example copy .env.example .env
start "PulseChat Server" cmd /k "cd /d "%~dp0" && npm run start:dev"
timeout /t 4 /nobreak >nul
start "" "http://localhost:3000"
