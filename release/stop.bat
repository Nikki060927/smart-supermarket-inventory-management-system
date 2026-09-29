@echo off
TITLE Stop Smart Stationery System
COLOR 0E

echo Stopping Smart Stationery System running on port 8080...
FOR /F "tokens=5" %%P IN ('netstat -ano ^| findstr :8080 ^| findstr LISTENING') DO (
    echo Terminating PID: %%P
    taskkill /F /PID %%P >nul 2>&1
)
echo Server stopped.
pause
