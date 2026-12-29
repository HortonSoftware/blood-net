# Fetches what this repository is built with into .tools: Blood 0.0.26, and Zig 0.17.0 for the C compiler and the linkers
# inside it. Installs nothing and changes nothing outside that folder. Run it as often as you like: what is there stays.
param([string]$Into = (Join-Path (Split-Path $PSScriptRoot -Parent) '.tools'))
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$pins = @(
    @{ Name = 'blood-0.0.26'; Skip = 0; Sum = '99ce754484151e748bb0a02d67c5e2889c25ba56f1b1a805a28bc4d96d3f3cbb'
       From = 'https://github.com/anomalyco/blood/releases/download/v0.0.26/blood-0.0.26-windows-x86_64.zip' }
    @{ Name = 'zig-0.17.0'; Skip = 1; Sum = 'b5663f69581dcf391293fbf16c06cb80d81d806545ce618b4d0bab7f0eb8c428'
       From = 'https://ziglang.org/download/0.17.0/zig-x86_64-windows-0.17.0.zip' }
)

if (-not [Environment]::Is64BitOperatingSystem) { throw 'This needs 64-bit Windows 10 or 11.' }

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
$version = (Get-Content (Join-Path $studio 'VC\Auxiliary\Build\Microsoft.VCToolsVersion.default.txt') -TotalCount 1).Trim()
$msvc = (Join-Path $studio "VC\Tools\MSVC\$version") + '\'

New-Item -ItemType Directory -Force $Into | Out-Null
$Into = (Resolve-Path $Into).Path
foreach ($pin in $pins) {
    $home_ = Join-Path $Into $pin.Name
    if (Test-Path (Join-Path $home_ 'complete')) { continue }
    $zip = "$home_.zip"
    Write-Host "Fetching $($pin.Name) ..."
    Invoke-WebRequest $pin.From -OutFile $zip -UseBasicParsing
    if ((Get-FileHash $zip -Algorithm SHA256).Hash -ne $pin.Sum) { Remove-Item $zip; throw "$($pin.Name) is not the file this repository expects. Nothing was unpacked." }
    if (Test-Path $home_) { Remove-Item $home_ -Recurse -Force }
    New-Item -ItemType Directory $home_ | Out-Null
    & "$env:SystemRoot\System32\tar.exe" -xf $zip -C $home_ --strip-components $pin.Skip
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

# What the two starters, b and b.cmd, read before they start Blood. Blood's cache stays where Blood puts it: it takes none inside a checkout.
$cmd = @"
set "PATH=%~dp0blood-0.0.26\bin;%~dp0shim;%PATH%"
set "BLOOD_CC=%~dp0shim\clang.exe"
set "BLOOD_WASM_LD=%~dp0shim\wasm-ld.exe"
set "VCToolsInstallDir=$msvc"
set "ZIG_GLOBAL_CACHE_DIR=%~dp0zig-cache"
set "ZIG_LOCAL_CACHE_DIR=%~dp0zig-cache"
set "BLOOD_TOOLCHAIN=local"
"@
$sh = @"
here='$($Into.Replace('\', '/'))'
export PATH="`$(cygpath "`$here")/blood-0.0.26/bin:`$(cygpath "`$here")/shim:`$PATH"
export BLOOD_CC="`$here/shim/clang.exe" BLOOD_WASM_LD="`$here/shim/wasm-ld.exe" BLOOD_TOOLCHAIN=local
export ZIG_GLOBAL_CACHE_DIR="`$here/zig-cache" ZIG_LOCAL_CACHE_DIR="`$here/zig-cache" VCToolsInstallDir='$msvc'
"@
$plain = New-Object Text.UTF8Encoding $false
[IO.File]::WriteAllText((Join-Path $Into 'env.cmd'), $cmd.Replace("`r`n", "`n").Replace("`n", "`r`n") + "`r`n", $plain)
[IO.File]::WriteAllText((Join-Path $Into 'env.sh'), $sh.Replace("`r`n", "`n") + "`n", $plain)
Write-Host 'Ready. Start Blood with .\b, for example: .\b check .'
