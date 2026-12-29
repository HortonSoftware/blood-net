@echo off
rem Blood as this repository pins it. The first call fetches it into .tools: see tools\setup.ps1.
setlocal
set "tools=%~dp0.tools"
if defined BLOOD_NET_TOOLS set "tools=%BLOOD_NET_TOOLS%"
if not exist "%tools%\env.cmd" powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\setup.ps1" "%tools%" || exit /b 1
call "%tools%\env.cmd"
rem Without this Blood 0.0.26 computes some whole-number loops wrongly in WebAssembly (Blood issue 4424).
echo " %* " | findstr /r /c:"[ =]wasm32" >nul && set "BLOOD_CPU=-mno-simd128"
blood %*
