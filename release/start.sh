#!/bin/bash
# ======================================================================
# Smart Stationery Inventory Management System - Linux / macOS Launcher
# ======================================================================

set -e

PORT=${1:-8080}

echo "======================================================================"
echo "         SMART STATIONERY INVENTORY MANAGEMENT SYSTEM"
echo "            Standalone Executable Distribution Launcher"
echo "======================================================================"
echo ""

# Check Java
if ! command -v java &> /dev/null; then
    echo "[ERROR] Java is not installed or not in PATH."
    echo "Please install Java 21+ LTS: https://adoptium.net/"
    exit 1
fi

echo "[OK] Java runtime detected: $(java -version 2>&1 | head -n 1)"
echo "[OK] Target Port: $PORT"
echo ""
echo "======================================================================"
echo " Server is starting at: http://localhost:$PORT/"
echo " Press Ctrl+C to terminate the application."
echo "======================================================================"
echo ""

# Open browser if available
if command -v xdg-open &> /dev/null; then
    (sleep 3 && xdg-open "http://localhost:$PORT/") &
elif command -v open &> /dev/null; then
    (sleep 3 && open "http://localhost:$PORT/") &
fi

exec java -jar smart-stationery-system.jar "$PORT"
