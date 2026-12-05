@echo off
setlocal EnableExtensions
cd /d "%~dp0"

echo ========================================
echo   Qoldau - start web + Telegram bot
echo ========================================

if not exist "web\.env.local" (
  echo [ERROR] web\.env.local not found.
  echo Copy web\.env.example to web\.env.local and set keys.
  pause
  exit /b 1
)

if not exist "web\node_modules\" (
  echo [..] npm install in web\
  pushd web
  call npm install
  if errorlevel 1 (
    echo [ERROR] npm install failed
    popd
    pause
    exit /b 1
  )
  popd
)

if not exist ".run" mkdir ".run"

echo [..] Stopping previous Qoldau processes if any...
call "%~dp0stop.bat" /quiet

echo [..] Starting Next.js on http://localhost:3000
start "Qoldau-Web" cmd /c "%~dp0web\scripts\run-web.cmd"

echo [..] Waiting for site...
set /a _tries=0
:wait_web
set /a _tries+=1
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -Uri http://localhost:3000/ru -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -ge 200) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>&1
if not errorlevel 1 goto web_ready
if %_tries% GEQ 60 (
  echo [ERROR] Site did not start in time. See .run\web.log
  type ".run\web.log"
  pause
  exit /b 1
)
ping -n 3 127.0.0.1 >nul
goto wait_web

:web_ready
echo [OK] Site is up.

echo [..] Starting Telegram long-poll bot
start "Qoldau-Bot" cmd /c "%~dp0web\scripts\run-bot.cmd"

ping -n 3 127.0.0.1 >nul
echo.
echo ========================================
echo   READY
echo   Web:      http://localhost:3000/ru
echo   Demo:     http://localhost:3000/ru/request
echo   Telegram: open your bot - /start then /help text
echo   Logs:     .run\web.log  .run\bot.log
echo   Stop:     stop.bat
echo ========================================
echo.
start "" "http://localhost:3000/ru"
endlocal
exit /b 0
