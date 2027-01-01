# blood-net

Multiplayer for games written in [Blood](https://blood-lang.org). Friends join over Steam, from a browser or by address, all in the same match.

You write the rules of a game once, as if everybody sat at one PC. blood-net runs them on every player's machine and carries only what each of them holds down. One of the players' machines holds the room, so a match needs no server, and when that player leaves, the others play on.

[Floe](floe) is a whole game made with it: up to four round animals on a floe of ice that breaks away at the edge, one stick, one button, and bots on the empty seats. You can play it in your browser on [the project's page](https://hortonsoftware.github.io/blood-net/), where four copies of it share one match: crash the host there, or make the network worse, and see what the match does.

![Four animals with hats on a floe of ice. At its left edge the ice is cracking, and one of them has fallen into the water.](docs/floe.png)

## Try Floe

You need a PC with Windows 10 or 11, [Git](https://git-scm.com) and Microsoft's C++ build tools. Put this repository into a folder with a short path and no blanks in it, such as `C:\games\blood-net`, and open PowerShell there:

```
.\b build floe.pc.main -o out\floe.exe
start out\floe.exe
```

`.\b` is Blood, in the one version that this repository is written for. The first call fetches it into the folder `.tools`. It installs nothing; if Git or the build tools are missing, it stops and prints the command that installs them. The first build takes some minutes.

The arrows or WASD walk. The space bar, held down and let go, dashes. Enter begins, Escape opens the menu. An Xbox gamepad works as well. In a browser, and when Steam starts the game, so do most others.

The same game as a page:

```
.\b run floe.tools.main -- page
.\b build --release --target wasm32-unknown-unknown --emit cdylib --opt=z floe.page -o out\page\floe.wasm
.\b build meeting.server.main -o out\meeting.exe
out\meeting.exe --folder out\page
```

The last one says where the page is, and runs until you press Ctrl+C. Open the page twice: in one press Escape, take Invite, then Copy link, and open that link in the other. A running `floe.exe` joins it as well: Ctrl+V. [Going on](docs/going-on.md) says how friends elsewhere get there.

## Make your own

1. [Your first game](docs/first-game.md): from an empty folder to two players in one match. The whole game with its program has 78 lines, and they are all there.
2. [Going on](docs/going-on.md): friends elsewhere, your game as a page, Steam, a server, and what keeps every machine computing the same.

## How it works

- A game is three types and one function: the world, what a player holds down, what is heard once, and the rules that take the world from one sixtieth of a second to the next.
- Every machine has the whole world and runs the same rules with the same presses, so all of them get the same world. Only the presses travel. With four players who never keep still, each guest sends about 7 KB a second and gets about 10, and the machine that holds the room sends about 29.
- What you press counts on your own screen at once. What the others press is guessed until it arrives. If a guess was wrong, the world goes back and the last ticks run again, all within one picture.
- One machine holds the room: it says which presses counted in which tick, and waits for nobody. If it falls silent, the others agree on another one. If too few of them are left to be sure, they stand still, because a match must never become two.
- Blood itself refuses rules that look at the clock, draw chance from the machine, read a file, or lose a change in a copy. And sixty times a second each machine compares a sum of its world with the one that holds the room: if two of them ever compute differently, the game can say when, and in which number of the world.
- Steam, browsers and plain UDP are layers that the `main` of a game names. The game knows none of them, and a test puts others in their place.

[docs/DECISIONS.md](docs/DECISIONS.md) says what was decided and why. The details are in [the room](docs/spec/room.md), [the ways to other players](docs/spec/ways.md) and [the game](docs/spec/game.md). [Working here](docs/spec/checks.md) has the commands and the tests, and [Blood 0.0.30](docs/blood.md) what that language refuses, and what to write instead.

## What is in it

| Folder | |
|---|---|
| `net` | the room. The only package that a game has to know |
| `udp`, `web`, `steam` | the ways to other players: by address, browsers and codes, Steam |
| `screen`, `window`, `page` | picture, sound and presses: for every machine, for Windows, for browsers |
| `meeting`, `house` | the server where pages and codes meet; what a program needs that holds matches and plays in none |
| `floe`, `games` | Floe; the small game of the guide, as a program and as a page |
| `pretend`, `trial`, `ways`, `agree` | for tests: a made-up network with a made-up Steam and browsers; lines without a game; several ways at once; the proof that a match never becomes two |
| `webtransport`, `vendor` | QUIC for browsers; WebRTC by somebody else |
| `tools` | the set-up, real browsers for tests, Valve's declarations, and the run that tries everything: `.\b run accept.main` in a fresh clone. It takes some hours and all of the PC, and starts Chrome and Edge without a window |

## What it cannot do

- **At most eight players** in a match, and a world of at most half a megabyte. Up to about a thousand moving things are fine.
- **Nothing is secret, and nothing stops a cheat.** Every machine has the whole world. A changed game can show its player everything, such as the cards in another hand, and if it holds the room it can change the world for all. This is for people who trust each other; `kick` and `ban` send somebody out.
- **A crash of the game that holds the room** does not end the match while more than half of the players are left and reach each other. If nobody is farther away than a fifth of a second there and back, hardly anybody sees it. At a third of a second the picture stands still for about that long, at six tenths for one to three seconds. If only half of them or fewer are left, such as one of two, the match stands still, and the game can offer "Play on without them". After a goodbye it always goes on, also with two.
- **Three or more players who are all more than half a second apart**, there and back, play in slow motion: at seven tenths at about four fifths of the speed, at eight tenths at two thirds.
- **Windows and browsers**, nothing else: Chrome and Edge from 108 on, Firefox from 101 on, Safari and iOS from 16 on. A phone plays in its browser.
- **Blood is pre-alpha and changes a lot.** This repository pins version 0.0.30. Nobody has audited Blood's cryptography, on which every line between two players rests. Only what a program for Windows says to the meeting server goes through AWS-LC instead.
- **A program for Windows needs a processor with AVX2**, unless you build it [for all others](docs/going-on.md#giving-it-away).
- **Windows is wary of programs that nobody has signed.** Windows Defender has taken freshly built programs for malware here, wrongly. If a program is missing after it was built, build it again; if that happens once more, allow it under Windows Security, Protection history.

## Not tried yet

Two people with the real Steam. A phone. Firefox and Safari, and versions of Chrome and Edge older than today's. Windows 10, and any other PC than the one it was built on. A gamepad in somebody's hands, and the sound in somebody's ears: tests press and listen in their place. Two homes with a real network between them. The code for all of it is here and passes its tests on stand-ins and in Chrome and Edge, and that is all that is known.

## Licence

MIT, see [LICENSE](LICENSE). What others have made keeps its own terms: [THIRD_PARTY.md](THIRD_PARTY.md). A game that you give away takes both files along, and Blood's own notices. A page takes `notices.txt`, which has all of them. The last part of [Going on](docs/going-on.md#giving-it-away) names each file.
