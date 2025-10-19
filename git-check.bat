@echo off
echo ========================================
echo    Git Check - Temprole V2
echo ========================================
echo.

echo Checking git status...
git status

echo.
echo Checking remote origin...
git remote -v

echo.
echo Checking branches...
git branch -a

echo.
echo Checking commits...
git log --oneline -5

echo.
echo ========================================
echo    Git Check Complete!
echo ========================================
echo.
pause
