@echo off
echo ========================================
echo    Temprole V2 Setup Script
echo ========================================
echo.

echo Installing dependencies...
call npm install -g pm2
call npm install

echo.
echo Checking if .env file exists...
if not exist .env (
    echo Creating .env file...
    echo DISCORD_TOKEN=your_token_here> .env
    echo Please edit .env file with your Discord bot token
) else (
    echo .env file already exists
)

echo.
echo Creating database directory...
if not exist database mkdir database

echo.
echo ========================================
echo    Setup completed successfully!
echo ========================================
echo.
echo Next steps:
echo 1. Edit .env file with your Discord bot token
echo 2. Run start.bat to start the bot and web server
echo.
echo Web Dashboard will be available at:
echo http://localhost:3213
echo.
echo Note: This version uses local JSON database
echo No external database (Supabase) required!
echo.
pause
