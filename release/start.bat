@echo off
TITLE Smart Stationery Inventory Management System
COLOR 0B
CLS

echo ======================================================================
echo          SMART STATIONERY INVENTORY MANAGEMENT SYSTEM
echo             Standalone Executable Distribution Launcher
echo ======================================================================
echo.

:: 1. Check for Java Runtime (JRE / JDK 21+)
echo [1/3] Checking Java runtime environment...
java -version >nul 2>&1
IF %ERRORLEVEL% NEQ 0 (
    COLOR 0C
    echo [ERROR] Java is not detected in your system PATH!
    echo Please install Java 21 or higher (LTS) from https://adoptium.net/
    echo and ensure 'java' is available in your environment variables.
    echo.
    pause
    exit /b 1
)
echo [OK] Java runtime found.
echo.

:: 2. Check port configuration (default 8080 or passed as first argument)
SET APP_PORT=8080
IF NOT "%~1"=="" SET APP_PORT=%~1

echo [2/3] Preparing application on port %APP_PORT%...
echo   -> Configuration: db.properties
echo   -> Database: MySQL (port 3306)
echo   -> Web Assets: frontend/dist/
echo.

:: 3. Launch the standalone application
echo [3/3] Starting Smart Stationery System...
echo ======================================================================
echo  Server is launching at: http://localhost:%APP_PORT%/
echo  Press Ctrl+C to stop the application at any time.
echo ======================================================================
echo.

:: Launch browser in background after 3 seconds
start /B cmd /c "timeout /t 3 >nul && start http://localhost:%APP_PORT%/"

:: Run the JAR
java -jar smart-stationery-system.jar %APP_PORT%
IF %ERRORLEVEL% NEQ 0 (
    COLOR 0C
    echo.
    echo [NOTICE] Application terminated with exit code %ERRORLEVEL%.
    pause
)
