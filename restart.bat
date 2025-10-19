@echo off
echo ========================================
echo    Restarting Temprole V2 Services
echo ========================================
echo.

echo Stopping existing services...
pm2 stop temprole-v2-bot
pm2 stop temprole-v2-web
pm2 delete temprole-v2-bot
pm2 delete temprole-v2-web

echo.
echo Waiting 3 seconds...
timeout /t 3 /nobreak >nul

echo.
echo Starting services again...
pm2 start src/index.js --name "temprole-v2-bot" --time
pm2 start src/web-server.js --name "temprole-v2-web" --time

echo.
echo ========================================
echo    Services Restarted Successfully!
echo ========================================
echo.
echo Bot and web server are running again
echo Web Dashboard: http://localhost:3213
echo.
pause
