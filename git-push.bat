@echo off
echo ========================================
echo    Git Push - Temprole V2
echo ========================================
echo.

echo Adding all changes...
git add .

echo.
echo Committing changes...
git commit -m "Update: Enhanced features and bug fixes"

echo.
echo Pushing to GitHub...
git push origin main

echo.
echo ========================================
echo    Push Complete!
echo ========================================
echo.
echo Repository: https://github.com/Nabenns/thetraderassistv2.git
echo.
pause
