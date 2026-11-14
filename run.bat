@echo off
echo ==========================================
echo   AgriOrchard AI - Starting All Services
echo ==========================================
echo.

set PROJECT=E:\FY PROJECT\Project
set BACKEND_PY=%PROJECT%\backend\venv\Scripts\python.exe

echo [1/3] Starting Backend API (port 8000)...
start "Backend API" cmd /k "cd /d %PROJECT%\backend && %BACKEND_PY% -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000"

timeout /t 4 /nobreak >nul

echo [2/3] Starting Frontend Dashboard (port 5173)...
start "Frontend Dev" cmd /k "cd /d %PROJECT%\frontend && npm run dev"

timeout /t 3 /nobreak >nul

echo [3/3] Starting Ingestion Bridge...
start "Ingestion Bridge" cmd /k "cd /d %PROJECT%\backend && %BACKEND_PY% -m app.ingestion.mqtt_to_influx"

echo.
echo ==========================================
echo   All services started!
echo   Frontend:     http://localhost:5173
echo   Backend API:  http://localhost:8000/docs
echo ==========================================
pause
