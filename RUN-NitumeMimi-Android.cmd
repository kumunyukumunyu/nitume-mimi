@echo off
title NITUME MIMI — Android (emulator + Metro + app)
cd /d "%~dp0"
set "SDK=%LOCALAPPDATA%\Android\Sdk"
set "PATH=%SDK%\platform-tools;%SDK%\emulator;%PATH%"
set "ANDROID_HOME=%SDK%"
set "ANDROID_AVD=Pixel_9"

echo.
echo NITUME MIMI — Android run
echo   1. Waits for Pixel_9 emulator (RN CLI only waits 30s — too short on Windows)
echo   2. adb reverse Metro port 8081
echo   3. Builds and installs the app
echo.
echo Tip: Keep Metro in another window: npx react-native start
echo      Or this script will start the packager if port 8081 is free.
echo.

node "%~dp0scripts\wait-android-emulator.mjs"
if errorlevel 1 (
  echo.
  echo Emulator failed. Try manually: emulator @Pixel_9
  pause
  exit /b 1
)

node "%~dp0scripts\adb-reverse-metro.mjs"
if errorlevel 1 exit /b 1

call npx react-native run-android
set ERR=%ERRORLEVEL%
if %ERR% neq 0 (
  echo.
  echo If build succeeded but launch failed, start Metro first:
  echo   npx react-native start
  echo Then: npx react-native run-android --no-packager
)
pause
exit /b %ERR%
