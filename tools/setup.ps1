# Fetches what this repository is built with into .tools: Blood 0.0.30, and Zig 0.17.0 for the C compiler and the linkers
# inside it. Installs nothing and changes nothing outside that folder but the library below. Run it as often as you like: what
# is there stays. With -SteamOnly it makes that library with the Zig that is in the folder already, and fetches nothing.
param([string]$Into = (Join-Path (Split-Path $PSScriptRoot -Parent) '.tools'), [switch]$SteamOnly)
$ErrorActionPreference = 'Stop'
# PowerShell 7 hands its own module folders down to this older one, which cannot use them.
$env:PSModulePath = "$PSHOME\Modules"

# What a program with Steam links against: no file of Valve's, only the names of its functions, out of the list that
# tools\steam\gen writes. The list it was made of lies beside it, and b looks there whether it is still the same one.
function New-SteamLibrary([string]$Tools) {
    $list = Join-Path $PSScriptRoot 'steam\steam_api64.def'
    $folder = Join-Path (Split-Path $PSScriptRoot -Parent) 'steam\session\vendor'
    New-Item -ItemType Directory -Force $folder | Out-Null
    $isThere = { (Test-Path steam_api64.lib) -and (Test-Path steam_api64.def) -and (Get-FileHash steam_api64.def).Hash -eq (Get-FileHash $list).Hash }
    Push-Location $folder # so that Zig need not understand every letter in the path
    try {
        if (& $isThere) { return }
        # Several starts of b may be here at once: each makes its own, and whoever is late throws it away.
        $own = "$PID"
        Copy-Item $list "$own.def"
        $env:ZIG_GLOBAL_CACHE_DIR = $env:ZIG_LOCAL_CACHE_DIR = Join-Path $Tools 'zig-cache'
        & (Join-Path $Tools 'zig-0.17.0\zig.exe') dlltool -m i386:x86-64 -d "$own.def" -l "$own.lib"
        if ($LASTEXITCODE -ne 0) { throw 'steam_api64.lib could not be made.' }
        if (& $isThere) { return }
        Move-Item -Force "$own.lib" steam_api64.lib
        Move-Item -Force "$own.def" steam_api64.def
    } finally { Remove-Item "$own.def", "$own.lib" -ErrorAction SilentlyContinue; Pop-Location }
}
if ($SteamOnly) { New-SteamLibrary (Resolve-Path $Into).Path; exit 0 }
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

# Blood's version is in the names that the starters look for, so a new one fetches itself. Zig's is not: for a new Zig alone, give the
# env files and the folder shim other names here and in b and b.cmd, and change forward.c. Else nobody who has the old one gets it.
$pins = @(
    @{ Name = 'blood-0.0.30'; Skip = 0; Sum = 'cd2afe5aeeb4a63d72cf7800b27bb349a99b069ddbae7592852778dbf9fddbec'
       From = 'https://github.com/anomalyco/blood/releases/download/v0.0.30/blood-0.0.30-windows-x86_64.zip' }
    @{ Name = 'zig-0.17.0'; Skip = 1; Sum = 'b5663f69581dcf391293fbf16c06cb80d81d806545ce618b4d0bab7f0eb8c428'
       From = 'https://ziglang.org/download/0.17.0/zig-x86_64-windows-0.17.0.zip' }
)

$wanted = [regex]::Match([IO.File]::ReadAllText((Join-Path (Split-Path $PSScriptRoot -Parent) 'workspace.blood')), 'toolchain: "(.+?)"').Groups[1].Value
if ($pins[0].Name -ne "blood-$wanted") { throw "workspace.blood wants Blood $wanted, but tools\setup.ps1 fetches $($pins[0].Name)." }
if (-not [Environment]::Is64BitOperatingSystem) { throw 'This needs 64-bit Windows 10 or 11.' }
if (-not (Get-Command git.exe -ErrorAction SilentlyContinue)) {
    Write-Host 'Git is missing: Blood fetches packages with it. This installs it:'
    Write-Host '  winget install Git.Git'
    Write-Host 'Then open a new window and run this again.'
    exit 1
}

# The one thing that cannot be fetched into a folder: Microsoft's C++ libraries and the Windows SDK.
$finder = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
$studio = if (Test-Path $finder) { & $finder -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -latest -property installationPath }
$sdk = Join-Path ${env:ProgramFiles(x86)} 'Windows Kits\10\Lib'
if (-not $studio -or -not (Test-Path $sdk)) {
    Write-Host 'Microsoft''s C++ build tools are missing. This installs them (about 7 GB, asks for administrator rights once):'
    Write-Host '  winget install Microsoft.VisualStudio.2022.BuildTools --override "--wait --passive --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"'
    Write-Host 'Then run this again.'
    exit 1
}

New-Item -ItemType Directory -Force $Into | Out-Null
$Into = (Resolve-Path $Into).Path
Set-Location $Into # so that no program below has to understand every letter in its path
foreach ($pin in $pins) {
    $home_ = Join-Path $Into $pin.Name
    if (Test-Path (Join-Path $home_ 'complete')) { continue }
    $zip = "$home_.zip"
    Write-Host "Fetching $($pin.Name) ..."
    Invoke-WebRequest $pin.From -OutFile $zip -UseBasicParsing
    if ((Get-FileHash $zip -Algorithm SHA256).Hash -ne $pin.Sum) { Remove-Item $zip; throw "$($pin.Name) is not the file this repository expects. Nothing was unpacked." }
    if (Test-Path $home_) { Remove-Item $home_ -Recurse -Force }
    New-Item -ItemType Directory $home_ | Out-Null
    & "$env:SystemRoot\System32\tar.exe" -xf "$($pin.Name).zip" -C $pin.Name --strip-components $pin.Skip
    if ($LASTEXITCODE -ne 0) { throw "$($pin.Name) could not be unpacked." }
    Remove-Item $zip
    New-Item -ItemType File (Join-Path $home_ 'complete') | Out-Null
}

$shim = Join-Path $Into 'shim'
if (-not (Test-Path (Join-Path $shim 'wasm-ld.exe'))) {
    New-Item -ItemType Directory -Force $shim | Out-Null
    $env:ZIG_GLOBAL_CACHE_DIR = $env:ZIG_LOCAL_CACHE_DIR = Join-Path $Into 'zig-cache'
    & (Join-Path $Into 'zig-0.17.0\zig.exe') cc -O2 -s (Join-Path $PSScriptRoot 'forward.c') -o (Join-Path $shim 'clang.exe')
    if ($LASTEXITCODE -ne 0) { throw 'The stand-in for clang.exe could not be built.' }
    foreach ($name in 'lld-link.exe', 'wasm-ld.exe') { Copy-Item (Join-Path $shim 'clang.exe') (Join-Path $shim $name) }
}

# Blood unpacks a .zip with tar, and the tar of Git Bash cannot: Windows' own stands before it.
if (-not (Test-Path (Join-Path $shim 'tar.exe'))) { Copy-Item "$env:SystemRoot\System32\tar.exe" (Join-Path $shim 'tar.exe') }

New-SteamLibrary $Into

# What the two starters, b and b.cmd, read before they start Blood. The names carry the version, so a new one fetches itself. The
# folder may be moved, and Visual Studio may update itself: both are looked up at every start. Blood's cache stays where Blood
# puts it: it takes none inside a checkout.
$cmd = @"
set "PATH=%~dp0blood-$wanted\bin;%~dp0shim;%PATH%"
set "BLOOD_CC=%~dp0shim\clang.exe"
set "BLOOD_WASM_LD=%~dp0shim\wasm-ld.exe"
set "ZIG_GLOBAL_CACHE_DIR=%~dp0zig-cache"
set "ZIG_LOCAL_CACHE_DIR=%~dp0zig-cache"
set "studio=$studio"
if not exist "%studio%\VC\Auxiliary\Build\Microsoft.VCToolsVersion.default.txt" echo Microsoft's C++ build tools are gone from "%studio%". Delete "%~f0" and start again. 1>&2 & exit /b 1
for /f "usebackq" %%v in ("%studio%\VC\Auxiliary\Build\Microsoft.VCToolsVersion.default.txt") do set "VCToolsInstallDir=%studio%\VC\Tools\MSVC\%%v\"
"@
$sh = @"
here=`$(cygpath -m "`$(dirname "`${BASH_SOURCE[0]}")")
export PATH="`$(cygpath "`$here")/blood-$wanted/bin:`$(cygpath "`$here")/shim:`$PATH"
export BLOOD_CC="`$here/shim/clang.exe" BLOOD_WASM_LD="`$here/shim/wasm-ld.exe"
export ZIG_GLOBAL_CACHE_DIR="`$here/zig-cache" ZIG_LOCAL_CACHE_DIR="`$here/zig-cache"
studio='$studio'
now="`$studio\VC\Auxiliary\Build\Microsoft.VCToolsVersion.default.txt"
[ -e "`$now" ] || { echo "Microsoft's C++ build tools are gone from `$studio. Delete `${BASH_SOURCE[0]} and start again." >&2; exit 1; }
now=`$(tr -d '\r\n ' < "`$now")
export VCToolsInstallDir="`$studio\VC\Tools\MSVC\\`$now\\"
"@
$plain = New-Object Text.UTF8Encoding $false
[IO.File]::WriteAllText((Join-Path $Into "env-$wanted.cmd"), $cmd.Replace("`r`n", "`n").Replace("`n", "`r`n") + "`r`n", $plain)
[IO.File]::WriteAllText((Join-Path $Into "env-$wanted.sh"), $sh.Replace("`r`n", "`n") + "`n", $plain)
Write-Host 'Ready. Start Blood with .\b, for example: .\b check .'
