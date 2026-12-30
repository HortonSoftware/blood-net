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
call "%tools%\env-%version%.cmd" || exit /b 1
rem Without this Blood 0.0.26 computes some whole-number loops wrongly in WebAssembly (Blood issue 4424).
echo %* | findstr /r /c:"--target[ =]wasm32" >nul && set "BLOOD_CPU=-mno-simd128"
blood %*
