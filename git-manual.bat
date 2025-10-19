@echo off
echo ========================================
echo    Git Manual Fix - Temprole V2
echo ========================================
echo.

echo This script will help you fix git issues manually
echo.

echo Step 1: Configure git user
echo Please enter your GitHub email:
set /p GIT_EMAIL=
echo Please enter your GitHub username:
set /p GIT_NAME=

echo.
echo Configuring git user...
git config user.email "%GIT_EMAIL%"
git config user.name "%GIT_NAME%"

echo.
echo Step 2: Check if remote exists
git remote -v

echo.
echo Step 3: If no remote, add it
echo git remote add origin https://github.com/Nabenns/thetraderassistv2.git

echo.
echo Step 4: Add all files
git add .

echo.
echo Step 5: Create commit
git commit -m "Initial commit: Temprole V2 - Discord Temporary Role Bot with Web Dashboard"

echo.
echo Step 6: Create main branch
git branch -M main

echo.
echo Step 7: Push to GitHub
git push -u origin main

echo.
echo ========================================
echo    Manual Fix Complete!
echo ========================================
echo.
echo If you still have issues, try:
echo 1. git remote remove origin
echo 2. git remote add origin https://github.com/Nabenns/thetraderassistv2.git
echo 3. git push -u origin main
echo.
pause
