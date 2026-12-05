@echo off
cd /d "%~dp0.."
if not exist "..\.run" mkdir "..\.run"
npm run dev > "..\.run\web.log" 2>&1
