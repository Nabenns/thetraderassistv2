@echo off
echo ========================================
echo    Starting Temprole V2 Bot
echo ========================================
echo.

echo Checking if port 3213 is available...
netstat -ano | findstr :3213 >nul
if %errorlevel% == 0 (
    echo WARNING: Port 3213 is already in use!
    echo Please run kill-port.bat first to free the port
    echo Or run stop.bat to stop existing services
    echo.
    pause
    exit /b 1
)

echo Port 3213 is available. Starting services...
echo.

echo Starting Discord bot with PM2...
pm2 start src/index.js --name "temprole-v2-bot" --time

echo.
echo Starting web server with PM2...
pm2 start src/web-server.js --name "temprole-v2-web" --time

echo.
echo ========================================
echo    Services Started Successfully!
echo ========================================
echo.
echo Discord Bot: Running in background
echo Web Dashboard: http://localhost:3213
echo.
echo To monitor services:
echo - pm2 monit
echo - pm2 logs
echo.
echo To stop services:
echo - pm2 stop temprole-v2-bot
echo - pm2 stop temprole-v2-web
echo - Or run stop.bat
echo.
echo Press any key to exit...
pause
