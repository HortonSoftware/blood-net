@echo off
rem The first real session with Steam. Only a person starts this: it plays under the account that is signed in, and asks before it does.
rem     tools\steam\first.cmd            looks whether Steam does what we take for granted
rem     tools\steam\first.cmd floe.exe   starts a game from the folder out as Steam would
rem It builds out\steam-first.exe, which does all of that. A PC without this repository needs only three files in one folder, that one, the game and steam_api64.dll:
rem     .\steam-first.exe --steam --start floe.exe
rem What it needs and what it does: "The first real session" in docs\spec\ways.md.
setlocal
cd /d "%~dp0..\.." || exit /b 1
if not "%~1"=="" if not exist "out\%~1" echo There is no %~1 in the folder out. Build it first. For Floe that is: .\b build floe.pc.main -o out\floe.exe& exit /b 1
if not exist out\steam_api64.dll echo Put steam_api64.dll from Valve's SDK 1.61 into the folder out, then start this again.& exit /b 1
call .\b.cmd build steam.first.main --release -o out/steam-first.exe || exit /b 1
cd out
rem With this file beside it Steam takes the program for Valve's example game. It goes again, so that nothing else in here is taken for it.
>steam_appid.txt echo 480
if "%~1"=="" (.\steam-first.exe --steam) else (.\steam-first.exe --steam --start "%~1")
set "code=%errorlevel%"
del steam_appid.txt
exit /b %code%
