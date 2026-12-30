#!/bin/sh
# Blood as this repository pins it, for Git Bash. The first call fetches it into .tools: see tools/setup.ps1.
root=$(cd "$(dirname "$0")" && pwd)
version=$(sed -n 's/^ *toolchain: "\(.*\)".*/\1/p' "$root/workspace.blood" | tr -d '\r')
tools=${BLOOD_NET_TOOLS:-$root/.tools}
if [ ! -e "$tools/env-$version.sh" ]; then
    [ -z "$BLOOD_NET_TOOLS" ] || { echo "BLOOD_NET_TOOLS is set, but there is no $tools/env-$version.sh" >&2; exit 1; }
    powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$(cygpath -w "$root/tools/setup.ps1")" "$(cygpath -w "$tools")" || exit 1
fi
. "$tools/env-$version.sh"
# What a program with Steam links against is made once, and again when the list of Valve's functions is another one.
cmp -s "$root/tools/steam/steam_api64.def" "$root/steam/session/vendor/steam_api64.def" ||
    powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$(cygpath -w "$root/tools/setup.ps1")" "$(cygpath -w "${BLOOD_CC%/shim/*}")" -SteamOnly || exit 1
# Without this Blood 0.0.26 computes some whole-number loops wrongly in WebAssembly (Blood issue 4424).
case " $* " in *" --target wasm32"* | *" --target=wasm32"*) export BLOOD_CPU=-mno-simd128 ;; esac
# A test may take two minutes. Blood's own 30 s stop a right one when the PC is busy with other work.
export BLOOD_TEST_TIMEOUT_MS="${BLOOD_TEST_TIMEOUT_MS:-120000}"
exec blood "$@"
