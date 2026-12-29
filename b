#!/bin/sh
# Blood as this repository pins it, for Git Bash. The first call fetches it into .tools: see tools/setup.ps1.
root=$(cd "$(dirname "$0")" && pwd)
tools=${BLOOD_NET_TOOLS:-$root/.tools}
[ -e "$tools/env.sh" ] || powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$(cygpath -w "$root/tools/setup.ps1")" "$(cygpath -w "$tools")" || exit 1
. "$tools/env.sh"
# Without this Blood 0.0.26 computes some whole-number loops wrongly in WebAssembly (Blood issue 4424).
case " $* " in *[\ =]wasm32*) export BLOOD_CPU=-mno-simd128 ;; esac
exec blood "$@"
