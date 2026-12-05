@echo off
cd /d "%~dp0.."
if not exist "..\.run" mkdir "..\.run"
node scripts\telegram-poll.mjs > "..\.run\bot.log" 2>&1
