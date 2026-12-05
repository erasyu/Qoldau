@echo off
setlocal EnableExtensions
cd /d "%~dp0"

set "QUIET=%~1"

if /I not "%QUIET%"=="/quiet" (
  echo ========================================
  echo   Qoldau - stop web + Telegram bot
  echo ========================================
)

taskkill /FI "WINDOWTITLE eq Qoldau-Web*" /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq Qoldau-Bot*" /T /F >nul 2>&1

for /f "tokens=5" %%P in ('netstat -ano ^| findstr /R /C:":3000 .*LISTENING"') do (
  taskkill /PID %%P /T /F >nul 2>&1
)

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\stop-nodes.ps1" >nul 2>&1

if /I not "%QUIET%"=="/quiet" (
  echo [OK] Stopped.
  echo.
)

endlocal
exit /b 0
