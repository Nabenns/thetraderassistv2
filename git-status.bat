@echo off
echo ========================================
echo    Git Status - Temprole V2
echo ========================================
echo.

echo Current git status:
git status

echo.
echo ========================================
echo    Git Log (Last 5 commits)
echo ========================================
echo.
git log --oneline -5

echo.
echo ========================================
echo    Remote Information
echo ========================================
echo.
git remote -v

echo.
pause
