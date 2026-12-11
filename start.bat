@echo off
cd /d "%~dp0"
echo Starting JS Learning Hub on http://localhost:5500/ ...
start "" "http://localhost:5500/"
node scripts\serve.mjs
pause
