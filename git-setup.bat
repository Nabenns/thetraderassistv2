@echo off
echo ========================================
echo    Git Setup for Temprole V2
echo ========================================
echo.

echo Setting up git configuration...
echo Please enter your GitHub email:
set /p GIT_EMAIL=
echo Please enter your GitHub username:
set /p GIT_NAME=

echo.
echo Configuring git user...
git config user.email "%GIT_EMAIL%"
git config user.name "%GIT_NAME%"

echo.
echo Initializing git repository...
git init

echo.
echo Adding remote origin...
git remote add origin https://github.com/Nabenns/thetraderassistv2.git

echo.
echo Adding all files to git...
git add .

echo.
echo Creating initial commit...
git commit -m "Initial commit: Temprole V2 - Discord Temporary Role Bot with Web Dashboard"

echo.
echo Pushing to GitHub...
git branch -M main
git push -u origin main

echo.
echo ========================================
echo    Git Setup Complete!
echo ========================================
echo.
echo Repository: https://github.com/Nabenns/thetraderassistv2.git
echo.
pause
