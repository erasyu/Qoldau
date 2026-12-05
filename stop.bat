@echo off
setlocal EnableExtensions
cd /d "%~dp0"

set "QUIET=%~1"

if /I not "%QUIET%"=="/quiet" (
  echo ========================================
  echo   Qoldau — stop web + Telegram bot
  echo ========================================
)

REM Kill windows started by start.bat
taskkill /FI "WINDOWTITLE eq Qoldau-Web*" /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq Qoldau-Bot*" /T /F >nul 2>&1

REM Kill Next.js listening on 3000
for /f "tokens=5" %%P in ('netstat -ano ^| findstr /R /C:":3000 .*LISTENING"') do (
  taskkill /PID %%P /T /F >nul 2>&1
)

REM Kill telegram poll / next node workers tied to this project
powershell -NoProfile -Command ^
  "$root = (Resolve-Path '%~dp0').Path; ^
   Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | ForEach-Object { ^
     $cmd = $_.CommandLine; ^
     if (-not $cmd) { return }; ^
     if ($cmd -match 'telegram-poll' -or ($cmd -match 'next' -and $cmd -match [regex]::Escape($root))) { ^
       try { Stop-Process -Id $_.ProcessId -Force -ErrorAction Stop } catch {} ^
     } ^
   }" >nul 2>&1

if /I not "%QUIET%"=="/quiet" (
  echo [OK] Stopped.
  echo.
)

endlocal
exit /b 0
