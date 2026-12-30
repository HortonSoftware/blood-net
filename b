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
# Without this Blood 0.0.26 computes some whole-number loops wrongly in WebAssembly (Blood issue 4424).
case " $* " in *" --target wasm32"* | *" --target=wasm32"*) export BLOOD_CPU=-mno-simd128 ;; esac
exec blood "$@"
