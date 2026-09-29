@echo off
TITLE Smart Stationery - Database Initializer
COLOR 0A
CLS

echo ======================================================================
echo             SMART STATIONERY - DATABASE SETUP SCRIPT
echo ======================================================================
echo.
echo This script initializes the 'inventory_db' database in MySQL.
echo Make sure MySQL server is running on localhost:3306.
echo.

set /p DB_USER="Enter MySQL Username [default: root]: "
if "%DB_USER%"=="" set DB_USER=root

echo.
echo Please enter your MySQL password for user '%DB_USER%' when prompted:
mysql -u %DB_USER% -p -e "CREATE DATABASE IF NOT EXISTS inventory_db;"
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Could not connect to MySQL. Please verify your credentials and ensure MySQL is running.
    pause
    exit /b 1
)

echo Importing schema and initial seed data into inventory_db...
mysql -u %DB_USER% -p inventory_db < "%~dp0schema.sql"
if %ERRORLEVEL% EQU 0 (
    echo.
    echo ======================================================================
    echo  SUCCESS: Database 'inventory_db' created & initialized with seed data!
    echo ======================================================================
) else (
    echo [ERROR] Failed to import schema.sql.
)
echo.
pause
