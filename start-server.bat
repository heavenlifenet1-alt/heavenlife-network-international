@echo off
title Heavenlife Network - Dev Server
cd /d "%~dp0"

echo ============================================================
echo   Heavenlife Network International - Development Server
echo ============================================================
echo.

REM --- Prerequisite checks ---
where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js is not installed or not in PATH.
    pause
    exit /b 1
)

if not exist .env (
    echo [WARN] .env file not found - copy .env.example and configure it.
    echo        Falling back to SQLite storage.
) else (
    echo [INFO] .env loaded - database: MySQL ^(Laragon^)
)

if not exist node_modules (
    echo [INFO] Installing dependencies...
    call npm install
    if errorlevel 1 (
        echo [ERROR] npm install failed.
        pause
        exit /b 1
    )
)

REM --- MySQL check (port 3306) ---
powershell -NoProfile -Command "exit ([int](-not (Test-NetConnection -ComputerName 127.0.0.1 -Port 3306 -InformationLevel Quiet -WarningAction SilentlyContinue)))" >nul 2>&1
if errorlevel 1 (
    echo.
    echo [WARN] MySQL is not reachable on 127.0.0.1:3306.
    echo        Start MySQL from the Laragon control panel first,
    echo        otherwise the API will fail to connect to the database.
    echo        ^(The app will fall back to local SQLite if MySQL vars are unset.^)
    echo.
    choice /C YN /N /M "Start the servers anyway? [Y/N] "
    if errorlevel 2 exit /b 0
)

echo.
echo [INFO] Starting API server (port 3002, MySQL backend) + Vite dev server...
echo [INFO] Frontend: http://localhost:5173   API: http://localhost:3002
echo [INFO] Press Ctrl+C to stop both servers.
echo.

call npm run dev:all

pause
