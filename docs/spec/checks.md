# Working here, and what proves that it works

How to run, test and accept this library. What each test of a package shows stands in that package's text: [room.md](room.md#11-tests), [ways.md](ways.md#9-tests), [game.md](game.md#7-tests). What Blood itself refuses: [blood.md](../blood.md). What was decided, and why: [DECISIONS.md](../DECISIONS.md).

*(measured)*: on a PC with 28 threads and Windows 11.

## 1 Every day

One command does everything: `.\b` in PowerShell (`b.cmd`), `./b` in Git Bash (`b`). It fetches the tools if they are missing (part 7), sets what Blood needs here and passes the rest on to `blood`.

| You want | Type |
|---|---|
| to know whether it compiles | `.\b check`. It also says ok to some things that `test` and `build` refuse, see [blood.md](../blood.md#what-check-lets-pass-and-test-or-build-refuses) |
| one test | `.\b test --exact -k "its name"` |
| the same with many seeds | `.\b test --release --seeds 0:300 --exact -k "its name"`: 300 seeds from 0 on. Without that it is the seeds 0 to 7 |
| to see what a test writes | `--show-output` behind it |
| the line in which a test was ended | `--engine native` behind it |
| the rules of the games in Blood's own machine, which refuses clocks and files | `.\b test --engine vm --tag rules` |
| the linter for one package | `.\b lint net` |
| to write `package.lock` anew after a change of what depends on what | `.\b pkg lock` |
| to know whether the tests of a file would find a bug | `.\b run accept.bugs.main -- net/agree.blood`: plants only the bugs in files whose path begins so |
| to look at one random match | `.\b build rooms.main -o out/rooms.exe`, then `out\rooms tale 17` |
| to know whether everything holds | the acceptance run, part 3 |

Read the last line of a test run: `passed=1 failed=0 skipped=0 refused=0`. `refused` is a test that did not compile. A name that no test has ends with an error.

**Programs that tests need.** A test does not build other programs. Whoever runs one alone builds these first, with the commands in `tools/accept` (`page.blood`, `meeting.blood`, `house.blood`, `floe.blood`):

| Tests | need in `out` |
|---|---|
| `ways/browser_tests` | `trial.exe`, `meeting.exe`, `trial/trial.wasm`, `trial/wrong.wasm`, `page/floe.wasm` |
| `ways/program_tests` | `trial-server.exe` |
| `meeting/server/browser_tests` | `meeting.exe` |
| `floe/whole/pages_tests` | `page`, `stars`, `meeting.exe`, `whole.exe` |
| `floe/whole/shapes_tests` | `stars`, `meeting.exe` |
| `floe/whole/programs_tests` | `whole.exe`, `floe-server.exe` |

If one is not there, the test says "out/trial.exe is missing. Was it built, or has Windows Defender taken it away?" One that is there but old is used without a word: build again after every change.

**The tests of the changed package are not always enough.** A time limit, a count or a message of one package can stand written out in the test of another: those of `net`, `web`, `udp` and `steam` in `ways` and `pretend`, for example. A search for the number or the words through the whole repository finds them. Twice that was missed at first. Since the players in `ways/web_tests` give up after ten seconds of knocking, as in the room, another test of that file, which let somebody knock for longer, failed for several commits: the tests that were run meanwhile were those of the room. And a commit that was meant to correct sentences also gave the first look at Steam a fifth key, which changed the number of messages that a test in `pretend/steam_tests` counts.

**A test may take two minutes.** The starter sets `BLOOD_TEST_TIMEOUT_MS=120000`, unless you have set it: Blood's own 30 s stop right tests on a busy PC. What needs more says so with `@timeout`.

## 2 What no test may do

- open a real Steam session. No test and no check calls `SteamAPI_Init*` or `SteamGameServer_Init*` of Valve's library; how that is kept stands in [ways.md](ways.md#no-test-and-no-agent-opens-steam). A real session is started by a person, with `tools/steam/first.cmd`.
- need an account, or a name on the internet.
- listen on another address than 127.0.0.1 or ::1. Anything else makes Windows ask about its firewall.
- make a sound, show a window, take the focus or the clipboard, or send keys, a mouse or a gamepad to anything but its own window.
- leave a program behind. Every child gets `own_group: true` and ends with the test, however that ends.
- sleep in made-up time, or wait for real time where an event can be waited for. Real networks and browsers are waited for with a limit.
- use a fixed port, or a file outside of its own folder under `out`. Two tests run side by side.

## 3 The acceptance run

`.\b run accept.main` in a fresh clone of `main`. It ends with "ALL 11 LINES PASS" and 0, or with "NOT ACCEPTED" and 1. The eleven lines are those of [PLAN.md](../../PLAN.md).

**What it refuses before it begins:**

- a clone without the first commit, 65f582c: it compares the lines of the plan with those of that commit, so nobody can make a line easier;
- lines of the plan of which a word stands in no piece of `promises.blood`;
- an `out` that is there already: a check could take a program from an earlier run for its own.

If a line of the plan differs from the first commit, if something in the clone is changed or not committed, or changes during the run, all checks run and tell what they found, but the result is "NOT ACCEPTED".

**In what order:** first all builds (`Build`, 3 at once). If one fails, nothing else runs. Then all tests, and after them the planted bugs (`Test`, one at a time): both use the whole PC by themselves. Then what computes (`Think`, 3 at once), then what plays (`Play`, 16 at once): matches by the clock mostly wait, and would not get their time beside a computation.

**Real browsers start three at a time,** in all tests and for the planted bugs. Blood runs as many tests at once as the PC has processors. With 28 browsers, beside two other checks, 19 tests with a page failed, and with 14 still three *(measured)*. So both begin with `blood test --tag browser` and `BLOOD_JOBS=3`, and run the others after that.

**How long:** a check is ended after 30 minutes, "all tests" and the planted bugs after three hours. The model of the agreement takes 4.3 GB of memory and 16 to 20 minutes *(measured, beside other work)*, the 100,000 matches about 13 *(reckoned from 1,000)*, the memory up to 25, the matches of lines 5 and 6 ten by the clock.

**Only some lines:** `.\b run accept.main -- 3 5`. It never counts, and ends with 1. It takes an `out` that is there, and builds only what stands under these lines: `whole.exe`, which most of them start, stands under line 9, the meeting server under line 5.

When a check fails, its last 40 lines stand below its name.

## 4 What proves which piece

`tools/accept/promises.blood` cuts the eleven lines into 19 pieces, in the plan's own words. Each piece needs one check that proves the whole of it. The words are the last line of the program, or its beginning or end.

| Line | Piece | Check | Its last line has |
|---|---|---|---|
| 1 | random matches, 0 differing worlds | `rooms match 0 100000` | "100000 matches, " |
| 1 | at least 12 planted bugs | `accept.bugs.main` | " planted bugs found, " |
| 2 | the known match in four builds | `accept.known.main` | "release build 14074086621384593480, dev build 14074086621384593480, Chrome 14074086621384593480, Edge 14074086621384593480" |
| 2 | the same with Floe | `whole --prove known` | "ten minutes of the known match are the same in the release build, the dev build, Chrome and Edge: " |
| 3 | on after a crash and a goodbye | `rooms still 1000` | "400 crashes and 400 goodbyes with 5 to 8 players, and every time the match went on; 200 crashes and 200 goodbyes with 3 and 4 players at 217 ms, and every time the match went on; 2000 crashes and 2000 goodbyes with 3 and 4 players, and every time the match went on" |
| 3 | never two matches | `rooms cut 0 20000`, and beside it `agree` | "20000 matches cut in two", "and in 10000000 random stories with four players and 2000000 with five" |
| 4 | all that Steam does | `whole --tour` | "rounds 20: lobby 20, invite 20, join game 20, join game closed 20, achievements 20, steam closed 20, identity 20, kick 20, ban 20, quick match 20, public lobbies 20, tickets 20, worlds compared " |
| 4 | Valve's records | `records.main` | "agree with Valve's SDK 1.61, on Windows, Linux and macOS; 185 calls of 65 kinds went in and came back as its headers want them" |
| 5 | ten minutes in browsers | `whole --prove minutes` | "ten minutes in Chrome and in Edge over WebRTC and WebSocket together, and ten minutes over the WebSocket alone, 0 worlds differ: " |
| 6 | ten minutes with everybody | `whole --prove everybody` | "ten minutes in one match with two players over Steam, a page in Chrome and a program over plain UDP, 0 worlds differ: " |
| 7 | a room as a program | `whole --prove server` | "floe-server held a match in each of 2 rooms, 4 players for a minute, 0 worlds differ: " |
| 7 | its memory | `accept.thousand.main` | "the memory did not grow over 1,000 matches: " |
| 8 | over WebTransport | `trial-direct`, and `whole --prove webtransport` | "heard each other for a minute over WebTransport alone: ", "a minute over WebTransport alone in Chrome and a minute in Edge, 0 worlds differ: " |
| 9 | window, browser, keys, gamepad, touch, bots, friends | `whole --prove play` | "played in a window with keys and with a gamepad, in Chrome with keys, fingers and a gamepad, alone against bots to the end of a match, and with a friend, 0 worlds differ: " |
| 9 | with and without Steam | `whole --prove steamless` | "one match came to the same end with Steam, with Steam missing and in a program without it, 0 worlds differ: " |
| 10 | from the README to a game | `accept.stranger.main` | "made with this README and this guide; the game builds; two players meet in it: " |
| 11 | all tests | `accept.suite.main` | " tests passed, every one that there is, " |
| 11 | the linter | `blood lint` | a warning is allowed only in `vendor/` |
| 11 | licences and notices; the last review | `accept.clean.main` | "licences, notices and the last review are in order" |

**Beside them, for no piece,** and just as necessary for a PASS:

| Check | Shows |
|---|---|
| `accept.refused.main` | "32 of 32 mistakes are refused, word for word": what an author must not write into a world, in `tools/refused`, with the messages in `messages.txt`. And in Floe's rules stands neither `target_os` nor `to_bits` |
| `blood test --engine vm --tag rules` | the rules of both games and the known match ask no clock, no processor and no chance of the machine |
| `blood lint --dead accept` | "total: 0 dead (0 lines), 0 only tests use it": no check was written and left out of the list |
| `floe-tools rounds 10000` | the bots are fair to every seat and corner, and the stronger ones win |
| `accept.bare.main` | "6 programs ask for nothing that a bare Windows does not have" |
| `accept.start.main` | "floe.exe opened its window and ended with 0 when that was closed: ", and the same of `stars.exe`: the very files that people start, on a desktop that Windows never shows. The box with which a game says that this PC cannot show the picture is no such window. What they do in a match is shown by the same game inside of `whole.exe` |

Some need more words:

- **`accept.known.main`** holds the number itself, 14074086621384593480. It depends on nothing but the rules of that match and on how Blood computes. So another number means that a build computes differently, and nobody writes the new one into the check. See [room.md, 11.6](room.md#116-the-known-match).
- **`accept.thousand.main`** measures two things side by side: a `floe-server` with eight rooms, to which 1,000 players come one after the other, half by address and half through the meeting server, and one process that plays 1,000 whole matches. It looks ten times, after every hundred, at the memory that they have taken for themselves alone and at how many threads they have. At the last look there may be at most 256 KB more than at the quietest one from the second on, and one thread more for each program. Two things are no part of that memory. The stacks of the threads: every five minutes Windows gives each program threads of its own for a minute or two, also a room in which nobody has ever been *(measured with eight rooms: 48 to 65 threads, so up to 1 MB that comes and goes)*. And what the heaps have but no block is using: the next blocks come there, and there is up to half a megabyte more or less of it from one hundred matches to the next, while what is held moves by less than 0.1 MB *(measured)*. If that grows by more than 2 MB it counts as a loss as well. A last look that finds too much is repeated once a second, 150 times at most. Both run with `BLOOD_RT_NOCACHE=1`: else Blood takes memory in pieces of 1 MB, and a small leak stays unseen.
- **`accept.stranger.main`** does not make the game. Somebody who has nothing but the README and the guide makes it, in `games/stranger` and `games/stranger_pc`, and `NOTES.md` there names the SHA-256 of both texts, each in a line of its own above the first heading, and no other checksum anywhere. So notes that say "the text has changed since, now it is this one" do not count, and after a change of one of them another stranger has to do it again. At least 30 lines of the game have to be its own: they stand neither in `games/stars`, `games/stars_more` and their programs nor in the guide, whatever the game is called, and comments, blanks and brackets do not count. Whether its test would fail if the two did not meet, a program cannot judge: whoever reviews reads it. How that goes: [game.md, 8.6](game.md#86-the-stranger).
- **`accept.clean.main`** compares the licence, the notices in `THIRD_PARTY.md`, the copies in `vendor` by their Git hash and the homes of all packages in `package.lock`. It refuses files that must not be here (DLLs, programs, Valve's headers, `steam_appid.txt`, a server's `steam-yes`) and Blood files that belong to no member of the workspace. And it refuses every file outside of `vendor` that says whose it is, in one of the ten ways that stand in `MARKS` there: whoever brings in work by others puts it into `vendor`, with a row in `THIRD_PARTY.md` and one in `PARTS`. Seven files have such words by right and stand in `BY_RIGHT`. `vendor` itself holds no licence of its own, because its folders stay as their authors have them: the texts stand in `THIRD_PARTY.md`, and every folder needs its row there. The last review is `docs/REVIEW.md`: two reviews or more, each under a heading `## ` of its own, with a line `Commit: ` and the whole hash, the same in all, and a line `Serious findings open: 0`. After that commit only `docs/REVIEW.md`, `PLAN.md` and `NEEDS-STEPHEN.md` may change. **The website is not covered:** what lies in `website/` is a workspace of its own with its own lock file, and no package of the library reads it. So this check does not ask there who made a file, whether a member of the workspace covers it, or whether it changed after the last review. It asks two things: that no file that must not be here lies there, and that `website/site/files/licences.txt` is there as soon as anything is. It does not read what that list says.
- **`agree`** walks through every case of five small matches, 7,340,000 at most in one walk. In 15,000,000 random stories it looks who may open a new match at some moment, and then tries every way on for the old one. And it tells 10,000,000 stories of larger matches with four players to their end, and 2,000,000 with five. What it assumes: [room.md, 11.5](room.md#115-the-model-of-the-agreement).
- **`trial/wrong.wasm`** is built past `b` on purpose, without `BLOOD_CPU`: a page has to notice that it was built wrongly.

## 5 Whoever writes a check

A check is a `Check` in the file of its part in `tools/accept`, and that file's function stands in `all_checks` in `checks.blood`. `blood(..)`, `page(..)` and `program(..)` there make one; `long(..)` gives it three hours. `Holds` says when it holds: `.Ends(words)`, `.Passes(n)` or `.Lints`.

- **One check proves one whole piece alone.** Eleven checks that each prove a word do not add up to the sentence.
- **It counts what it claims,** and fails if a number is too small. A run in which nothing went wrong because nothing happened is a FAIL.
- **Two sides never vouch for each other in one process.** Where a line speaks of programs or browsers, each is a program of its own. Each writes down the sums of its own world, and the check compares those of the same tick (`floe/witness.blood`).
- **Ten minutes are ten minutes by the clock.**
- **Every program that it starts is built in the same run,** in the turn `Build`. A build proves nothing.
- **Its last line is an interface.** The program, `tools/accept` and part 4 say the same words. [game.md, 7.4](game.md#74-whole-games) has those of `whole` as well.
- **It was seen to fail once,** with a mistake made for that.
- **No filter.** A tag serves to run such tests alone, never to leave them out. `accept.suite.main` runs those with a real browser first and then all others, and both together have to be as many as `blood test --list` names, and at least 1,800.

And for a test:

- Every rule has a test that was seen to fail without it. The bug that shows this is planted, part 6.
- The numbers of the rules stand written out in it, not by their name from `net/numbers.blood`. Else a wrong number is right in both places.
- Random tests: find with many seeds in a release build, then make the case small and write it down as a test without chance. Look at what the inputs reach. Random bytes nearly never get past the first length.
- Starts that a test gives to several programs lie at least 1,000 apart. With 1, 2 and 3 two matches can get the same number.
- No name of a test stands twice in the repository: a planted bug finds its test by the name. Only the game of the stranger may repeat those of the guide.

## 6 Planted bugs

A test that never fails proves nothing. So `tools/accept/*.blood` holds bugs: a file, the words that stand there, the words that take their place, and the one test that has to find it. The list is part of the texts: who wants to know what a test is for looks for its name there.

`.\b run accept.bugs.main` copies all files that git knows twelve times into `out/bugs`. First it runs all the finders without a bug, and they have to pass. Then it plants one bug at a time in each copy and runs its finder, for at most 900 s. Those that only a page in a real browser finds come last, in three copies. "N of M planted bugs found, K of them in the room" is the last line. It ends with 0 only if none was missed, at least 12 are in `net/`, and no path was named behind `--`.

- The words stand exactly once in their file. The test "every bug can be planted, and the test that should find it is there" looks at that in a moment; run it after every change of a line in which a bug is planted.
- Found means: the test ran and failed. One that does not compile finds nothing. One that is stopped by the clock finds nothing either, unless the bug says `endless: true`.
- A test that did not even run, or that the clock stopped, has said nothing of the bug: it is asked once more. On a busy PC that happens with a bug and without.
- A finder needs no program from `out`: the copies have none. So no command of `whole.exe` is a finder.
- A row spells out none of the `MARKS` in `tools/accept/clean.blood`, in capitals or not: `accept.clean.main` reads these tables like every other file and would refuse them. The row about such a mark says `MARKS[2]`.
- What git does not know is not copied. `git add` a new file first.

## 7 The set-up

`tools/setup.ps1` fetches two files, compares their SHA-256 and unpacks them into `.tools`. It installs nothing, changes no setting, and writes nothing outside of this folder except Blood's own cache.

| What | From | SHA-256 |
|---|---|---|
| Blood 0.0.30 | github.com/anomalyco/blood | `cd2afe5aeeb4a63d72cf7800b27bb349a99b069ddbae7592852778dbf9fddbec` |
| Zig 0.17.0, as C compiler and linker | ziglang.org | `b5663f69581dcf391293fbf16c06cb80d81d806545ce618b4d0bab7f0eb8c428` |

- **What has to be there:** 64-bit Windows 10 or 11, Git, and Microsoft's C++ build tools with the Windows SDK. If something is missing, the message names the `winget` command.
- **Zig in clang's place:** Blood calls `clang`, `lld-link` and `wasm-ld`. In `.tools/shim` lie three small programs with these names, made from `tools/forward.c`. They call Zig, and end it when they are ended. Beside them lies a copy of Windows' own `tar.exe`: Blood unpacks AWS-LC with the first `tar` it finds, and the one of Git Bash cannot read a `.zip`.
- **Steam's import library** is made from our own list of names, `tools/steam/steam_api64.def`, and again when that list has changed. No file of Valve's is needed to build.
- **Several clones, one set of tools:** `BLOOD_NET_TOOLS` names the folder. If it is set and nothing is there, that is an error; nothing is fetched.
- **What the starter sets:** `BLOOD_CPU=-mno-simd128` for `--target wasm32`, and the two minutes of part 1.
- **Processors:** a program built here needs AVX2. `BLOOD_CPU=generic` makes one for older ones.

**Another version of Blood:** the checksum and the address in `setup.ps1` and the line `toolchain:` in `workspace.blood` change together, or the set-up refuses. The files in `.tools` carry the version in their names, so the next command fetches the new one. It comes in only if the known match gives the same number in all four builds and the whole acceptance passes. Then go through [blood.md](../blood.md), and try whether issue 4424 is mended before the flag goes. **Another Zig:** besides its checksum the names of the `env` files and of the shim change, in `setup.ps1`, `b` and `b.cmd`, or everybody keeps the old one.

## 8 What lies in tools

| Folder | What it is |
|---|---|
| `accept` | the acceptance run, its checks and the planted bugs |
| `browser` | drives a real Chrome or Edge from a test, below |
| `rooms` | `rooms.exe`, the room without a game: `match FROM COUNT`, `cut FROM COUNT`, `still COUNT`, `known`, `time`, and `tale SEED`, `tale cut SEED`, `tale whole SEED`, which tell one match step by step; two more numbers choose the steps. What it runs lies in `net/lab` |
| `refused` | the mistakes that `accept.refused.main` has refused, and the messages |
| `steam` | `records.main`: fetches Valve's headers into `valve-1.61` beside the tools, compares them with `headers.txt`, and lets a C++ compiler say for five systems where each field lies. Then it builds a small library of our own with Valve's declarations and looks whether each call arrives there as it should. It opens nothing. `first.cmd` starts the first real session, and only a person starts it. `steam.gen` (`.\b run steam.gen.main -- SDK_FOLDER`) writes `steam/valve/` anew, for a new SDK or a new function, and `records.main` says so when a file is not as `steam.gen` writes it |

Programs of the game itself are tools too: `whole.exe` (each proof of part 4; `--seconds N` makes one shorter to try it out, and then its last line says so) and `floe-tools.exe` (pictures, a match, rounds between bots, the page). Their commands stand at the top of `floe/whole/main.blood` and `floe/tools/main.blood`.

### A page in a real browser

The package `browser` starts the Chrome or Edge of this PC without a window, muted, with a fresh profile under `out/browser` and its debugging port on 127.0.0.1, and ends it with its layer. `visit()` in `tools/browser/browser_tests.blood` is the pattern to copy. Such a test carries the tag `browser`.

| | |
|---|---|
| `Browser.Live(.Chrome)`, `(.Edge)` | the browser as it is |
| `Browser.Live(.ChromeSoon(port))` | Chrome with the question that it is going to ask before a page may reach this PC over WebRTC |
| `Browser.Live(.ChromeAt(ratio))` | with so many dots for each point |
| `open(address, first)` | a page; `first` is a script that runs before the page's own |
| `page.run(script)`, `page.until(script, ms)` | what a script gives, or a failure that says what went wrong; waits until one is true |
| `page.size(wide, high, touch)`, `key(code, key, down)`, `fingers(.Start, points)`, then `.Move` and `.End` | a screen, keys, fingers. One that moves less than 15 px counts as resting |
| `page.hide()`, `show()`, `picture()`, `close()` | another tab in front of it, away again, a PNG, the end |
| `Browser.complaints()` | what went wrong in pages since the last call: errors, refused requests, a crash. At the end of a test it is empty |

- The page comes from a server of ours on 127.0.0.1, never from `data:` or a file: else it may open no WebSocket and no WebTransport to this PC *(measured)*.
- The browser stands in the test itself, servers are children. A `fork` can hold neither.
- What `run` does is no press of a person. A page may make sound, or go to full screen, only after `key` or `fingers`.
- A covered page gets its processor time here, unlike at a player's. What a hidden page may do with timers and pictures is real.

### The tests of the tools

| File | Shows |
|---|---|
| `accept/bugs_tests` | every planted bug can be planted; one whose line or test has gone is named; only a test that ran and failed has found one |
| `accept/judge_tests` | the pieces are the lines of the plan, whole and word for word; when a check holds |
| `accept/clean_tests` | a notice, a licence or the home of a package that gets lost is missed; work by others is found by what it says; a file that no member covers is found; when a review counts |
| `accept/stranger_tests` | the game of the guide under another name is no game of a stranger's own; the notes name the texts that it was made with, and no others |
| `accept/guide_tests` | the code in the guide is the game that is built here, word for word, and every link leads to a file |
| `accept/memory_tests`, `accept/thousand_tests` | the memory of a program is read rightly, stacks and free gaps apart from it; memory that grows and matches that did not happen are found |
| `accept/bare.blood` | a program that asks for a DLL that Windows does not bring along is found |
| `accept/start_tests` | a program that ends before it shows a window is told, and so is one that shows none, shows another one or only a box with a button, loses it, or ends with something else than 0 |
| `browser/browser_tests` | with real browsers: a page does what it is told, and nothing that goes wrong in it stays hidden |

## 9 Open questions

- **Real Steam, phones, two homes.** No check can answer for them. What a person has to try is in [NEEDS-STEPHEN.md](../../NEEDS-STEPHEN.md); what is asked there in detail, in [ways.md](ways.md#11-open-questions) and [game.md](game.md#10-open-questions).
- **Linux and macOS.** Valve's records are compared for both. The room and the ways are plain Blood, but set-up, starters, window and all checks have only been run on Windows.
- **Processors other than x86-64.** The known match has not been compared on ARM.
