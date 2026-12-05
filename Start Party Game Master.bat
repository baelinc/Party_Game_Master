@echo off
title Party Game Master
cd /d "%~dp0"
where node >nul 2>nul
if %errorlevel%==0 (
  node server.js
) else if exist "%~dp0PartyGameMaster.exe" (
  "%~dp0PartyGameMaster.exe"
) else (
  echo Node.js is required. Install the LTS version from https://nodejs.org and run this again.
  pause
)
pause
