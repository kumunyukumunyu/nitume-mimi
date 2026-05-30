@echo off
title NITUME MIMI — Reset Metro cache
cd /d "%~dp0"
echo Stopping anything on port 8081...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":8081" ^| findstr LISTENING') do taskkill /PID %%a /F 2>nul
node "%~dp0scripts\reset-metro-cache.mjs"
echo.
echo Start Metro:  npx react-native start --reset-cache
echo Then reload app on emulator (press R twice in Metro window).
pause
