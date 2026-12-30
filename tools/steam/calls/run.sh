#!/bin/sh
# Runs steam/real.blood, all that stands between us and Valve's library, over a library of our own, and compares each call and each answer with what Valve's
# headers want. For whoever changes that file: no test on `pretend.Steam` sees it, and otherwise only a person with the real Steam would.
#
#     sh tools/steam/calls/run.sh
#
# Nothing of Steam is opened, started or read: our library goes by another name than Valve's, and neither it nor the program has a function that opens a session.
# It needs Valve's headers, which `./b run records.main` fetches.
cd "$(dirname "$0")/../../.." || exit 1
version=$(sed -n 's/^ *toolchain: "\(.*\)".*/\1/p' workspace.blood | tr -d '\r')
. "${BLOOD_NET_TOOLS:-$PWD/.tools}/env-$version.sh"
tools=${BLOOD_CC%/shim/*}
set -e
rm -rf out/calls && mkdir -p out/calls/alone out/calls/other out/calls/tree
git ls-files -z -co --exclude-standard | xargs -0 cp --parents -t out/calls/tree
(
    cd out/calls/tree
    sed -i 's/steam_api64\.dll/own_valve.dll/' steam/real.blood
    mkdir tools/steam/calls/vendor
    cd tools/steam/calls/vendor
    sed 's/steam_api64\.dll/own_valve.dll/' ../../steam_api64.def > own_valve.def
    "$tools/zig-0.17.0/zig" dlltool -m i386:x86-64 -d own_valve.def -l own_valve.lib
)
library() { "$tools/zig-0.17.0/zig" c++ -target x86_64-windows-gnu -std=c++17 -w -fno-sanitize=all -I "$tools/valve-1.61" -shared tools/steam/calls/own_valve.cpp -o "$@"; }
library out/calls/own_valve.dll
library out/calls/other/own_valve.dll -DWITHOUT_ONE
(cd out/calls/tree && blood build steam.calls.main -o ../calls.exe)
cp out/calls/calls.exe out/calls/alone/
cp out/calls/calls.exe out/calls/other/

look() { echo "== $1"; shift; "$@" 2>&1 | tr -d '\r' || true; }
cd out/calls
{
    look "a player" ./calls.exe player 0
    look "a server" ./calls.exe server 0
    look "nobody said that Steam shall be used" ./calls.exe player -1
    look "Steam says no" ./calls.exe player 1
    look "Steam has gone in that moment" ./calls.exe player 2
    look "Steam is too old" ./calls.exe player 3
    OWN_VALVE="not running" look "Steam does not run" ./calls.exe player 0
    OWN_VALVE="no friends" look "an interface is missing" ./calls.exe player 0
    OWN_VALVE="no server sockets" look "an interface is missing for a server" ./calls.exe server 0
    OWN_VALVE="other game" look "Steam takes it for another game" ./calls.exe player 0
    OWN_VALVE="no ear" look "Steam gives no ear" ./calls.exe player 0
    OWN_VALVE="no group" look "Steam gives no group" ./calls.exe player 0
    look "no library beside the program, only in the folder where we stand" ./alone/calls.exe player 0
    look "a library without one of the names" ./other/calls.exe player 0
} | sed 's/^\(launch_text +connect_lobby [0-9]*\) .*calls\.exe player 0$/\1 AND THE COMMAND LINE/' > got.txt
diff ../../tools/steam/calls/expected.txt got.txt || { echo "steam/real.blood does not do what tools/steam/calls/expected.txt says" >&2; exit 1; }
echo "$(grep -c '^    ' got.txt) calls of $(grep '^    ' got.txt | sed 's/^    \([a-z ]*: \)\{0,1\}\([A-Za-z0-9]*\).*/\2/' | sort -u | wc -l) kinds went into Valve's functions as Valve's headers want them, and came back as they were meant"
