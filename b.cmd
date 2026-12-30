@echo off
rem Blood as this repository pins it. The first call fetches it into .tools: see tools\setup.ps1.
setlocal
for /f "usebackq tokens=1,2 delims=:, " %%a in ("%~dp0workspace.blood") do if "%%a"=="toolchain" set "version=%%~b"
set "tools=%~dp0.tools"
if defined BLOOD_NET_TOOLS set "tools=%BLOOD_NET_TOOLS%"
if exist "%tools%\env-%version%.cmd" goto ready
if defined BLOOD_NET_TOOLS echo BLOOD_NET_TOOLS is set, but there is no "%tools%\env-%version%.cmd" 1>&2 & exit /b 1
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\setup.ps1" "%tools%" || exit /b 1
:ready
call "%%tools%%\env-%%version%%.cmd" || exit /b 1
rem What a program with Steam links against is made once, and again when the list of Valve's functions is another one.
fc /b "%~dp0tools\steam\steam_api64.def" "%~dp0steam\session\vendor\steam_api64.def" >nul 2>nul || powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\setup.ps1" "%BLOOD_CC%\..\.." -SteamOnly || exit /b 1
rem Without this Blood 0.0.26 computes some whole-number loops wrongly in WebAssembly (Blood issue 4424).
echo %* | findstr /r /c:"--target[ =]wasm32" >nul && set "BLOOD_CPU=-mno-simd128"
rem A test may take two minutes. Blood's own 30 s stop a right one when the PC is busy with other work.
if not defined BLOOD_TEST_TIMEOUT_MS set "BLOOD_TEST_TIMEOUT_MS=120000"
blood %*
