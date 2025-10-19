@echo off
echo ========================================
echo    Git Fix - Temprole V2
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
echo Checking git status...
git status

echo.
echo Adding all files...
git add .

echo.
echo Creating commit...
git commit -m "Initial commit: Temprole V2 - Discord Temporary Role Bot with Web Dashboard"

echo.
echo Creating main branch...
git branch -M main

echo.
echo Pushing to GitHub...
git push -u origin main

echo.
echo ========================================
echo    Git Fix Complete!
echo ========================================
echo.
echo Repository: https://github.com/Nabenns/thetraderassistv2.git
echo.
pause
