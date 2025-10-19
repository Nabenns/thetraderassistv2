@echo off
echo ========================================
echo    Stopping Temprole V2 Services
echo ========================================
echo.

echo Stopping Discord bot...
pm2 stop temprole-v2-bot
pm2 delete temprole-v2-bot

echo.
echo Stopping web server...
pm2 stop temprole-v2-web
pm2 delete temprole-v2-web

echo.
echo ========================================
echo    All services stopped successfully!
echo ========================================
echo.
pause
