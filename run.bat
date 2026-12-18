@echo off
echo ==========================================
echo   AgriOrchard AI - Starting All Services
echo ==========================================
echo.

set PROJECT=%~dp0
if "%PROJECT:~-1%"=="\" set PROJECT=%PROJECT:~0,-1%
set BACKEND_PY=%PROJECT%\backend\venv\Scripts\python.exe
if not exist "%BACKEND_PY%" set BACKEND_PY=python

where docker >nul 2>nul
if %ERRORLEVEL%==0 (
  echo [0/4] Starting MongoDB + InfluxDB + Mosquitto (docker compose)...
  docker compose -f "%PROJECT%\docker-compose.yml" up -d mongo influxdb mosquitto
) else (
  echo [WARN] Docker not found. Ensure MongoDB (27017), InfluxDB (8086), Mosquitto (1883) are running.
)

echo [1/4] Starting Backend API (port 8000)...
start "Backend API" cmd /k "cd /d ""%PROJECT%\backend"" && ""%BACKEND_PY%"" -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000"

timeout /t 4 /nobreak >nul

echo [2/4] Starting Frontend Dashboard (port 5173)...
start "Frontend Dev" cmd /k "cd /d ""%PROJECT%\frontend"" && npm run dev"

timeout /t 3 /nobreak >nul

echo [3/4] Starting Ingestion Bridge (optional)...
start "Ingestion Bridge" cmd /k "cd /d ""%PROJECT%\backend"" && ""%BACKEND_PY%"" -m app.ingestion.mqtt_to_influx"

echo.
echo ==========================================
echo   Services started
echo   Frontend:     http://localhost:5173
echo   Backend API:  http://localhost:8000/docs
echo   Health:       http://localhost:8000/api/health
echo   Note: MongoDB is required for login/farms.
echo ==========================================
pause