# The parts: who builds what, and in which order

`room.md`, `ways.md` and `game.md` say what is built. This text cuts it into parts, so that as many as possible can be built at the same time and no two agents touch the same file.

State: 30 December 2026, 12:13 AM, `main` at 8d9b8ce. The commit behind a branch is its last one at that time. R is this repository. W is the working folder of the build, `C:/Users/Stephen/AppData/Local/blood-net`, and F is `W/from`, as in the other three texts. *(measured)*, *(read)* and *(assumed)* mean what they mean there.

**Contents.** 1 How a part is built · 2 All parts · 3 The open parts · 4 The order, and what the lead joins · 5 What proves which piece of the plan · 6 What has changed since the builders began · 7 The tools

Whoever builds a part reads chapter 1, their part in chapter 3, their rows in chapter 6, and the places in the three texts that their part names.

## 1 How a part is built

`W/BUILDING.md` is the house order, and it has what Blood 0.0.26 refuses. In short:

- **A place of your own**: a clone `W/build/<part>` on a branch with the name of the part. Nobody works in R or in somebody else's clone. What others have built comes with `git pull --no-rebase --no-edit W/build/NAME NAME`: only commits, never files. Small commits, no push.
- **Only the files of your part.** A change elsewhere is as small as it can be, a commit of its own, and named in the report.
- **In every new shell** `export BLOOD_NET_TOOLS=/c/Users/Stephen/AppData/Local/blood-net/tools`. Without it `b` fetches a toolchain of its own into the clone.
- **Only named tests**: those of what you changed, and of its direct callers. Not the full suite, no test file without a name, no full build, not the acceptance run. The lead runs those once, at the end.
- **Each rule has a test that was seen to fail**: plant the bug, see the test fail, take the bug out. The bugs that a text names stay in `tools/accept/<part>.blood`, each with its one test. So does every other bug that taught somebody something.
- **Nobody notices a test**: 127.0.0.1 or ::1 only, port 0, a folder of its own under `out/`, children in a job (`own_group: true`), no sound, no window with focus, nothing of the real Steam.
- **HELD or PAUSED** in the answer of a command means wait. Never work around it.
- **Three pairs of hands.** The builder writes `W/reports/build-<part>.md`, at most 80 lines. Then somebody fresh reads the branch against the texts and changes nothing: `review-<part>.md`. Then a fixer, who adds "After the review" to the builder's report. Then the lead joins the branch.

| Command, in Git Bash (`.\b` in PowerShell) | |
|---|---|
| `./b check` | the types of everything. It says ok to some things that `test` and `build` refuse |
| `./b test --exact -k "NAME"` | one test. Every test below is run like this |
| `./b test --release --seeds 0:300 --exact -k "NAME"` | a test with `(seed: u64)`, with 300 seeds from 0 on. The second number is how many, not the last one |
| `./b test --engine vm --exact -k "NAME"` | a test whose name begins with "rules: a tick takes" |
| `./b lint PACKAGE` | one package |
| `./b run accept.bugs.main -- FOLDER/` | plants only the bugs in the files of that folder |
| `hearth run -- bash ./b ...` | whatever keeps the processor busy for more than a minute |
| `bash W/lead/room-for.sh 6 && hearth run -- ...` | whatever may need more than 2 GB |

## 2 All parts

What a part needs has to be committed before it can be finished; most of it can be begun before, on the stubs in `main`. "Tests" says which table of a text has the names. The bugs to plant stand in the same tables in bold, or where it says.

| Part | Its files | Needs | Tests | Line | State |
|---|---|---|---|---|---|
| `tools` | `b`, `b.cmd`, `tools/` but what others have below, `vendor/` | | chapter 7 | 1, 4, 11 | in `main` |
| `room-base` | `net/`: `bits`, `packet`, `pad`, `parcel`, `list`, `term`, `pick`, `world`, `cue`, `picture`, `busy`, `numbers`, `why`; `net/lab/known`; `tools/rooms`, `tools/refused`; `tools/accept/`: `room`, `known`, `refused` | | `room.md` 11.2, 11.6 | 2 | in `main`. One test of `farewell` waits for the core, branch `room-base-with-core` (7c2defa) |
| `room-core` | `net/`: `core`, `agree`, `desk`, `room`; `net/lab/`: `lab`, `scene`, `toy` and their tests; `room_bugs()` in `tools/accept/room.blood` | `room-base` | `room.md` 11.2 | 1, 3 | first hands done, 0d34f94. **The second hands are at work, 5bb4fb2: 3.1** |
| `model` | `agree/`, `tools/accept/agree.blood` | the first hands of `room-core` | 3.2 | 3 | **open: 3.2** |
| `room-storm` | `net/lab/`: `storm`, `storm_tests`, `referee`, `main`; `room_checks()` in `tools/accept/room.blood` | the first hands of `room-core` | 3.3 | 1, 3 | **open: 3.3** |
| `lines` | `net/`: `below`, `lines`, `keys`, `shelf`; `pretend/`: `town`, `claims`, `roads`; `ways/lines_tests.blood` | | `ways.md` 9, "Lines, over two ways at once"; "Pure", the files of `net` | 4, 5, 6 | being built, 765a855. `keys` and `shelf` are in `main` |
| `webtransport` | `webtransport/` | | its own | 8 | in `main` |
| `meeting` | `meeting/`, `web/words.blood` | | `ways.md` 9, "Pure" | 5 | in `main`. Two rules for `hall` and `words` go to `web` |
| `web` | `web/`: `live`, `card`, `pipes`, `sums`; `pretend/web.blood`; `ways/web_tests.blood` | `lines`, `meeting` | 3.4 | 5, 6, 8 | **open: 3.4. Nobody has begun, and `page`, `pages` and `proofs` need it: start it first** |
| `standin` | `steam/`: `valve`, `letters_tests`, `client`, `real`, `aloud`, `look`, `session`, `first`; `pretend/`: `steam`, `talk`; `tools/steam` | | those that begin with "standin: " and "the talker" | 4 | in `main` |
| `steam` | `steam/live.blood`, `steam/serve.blood`, `ways/steam_tests.blood` | `standin`, `lines` | `ways.md` 9, "Steam, over the stand-in" | 4 | being built, f769990 |
| `udp` | `udp/` | | `ways.md` 9, "Sockets" | 6 | in `main` as reviewed (eedf24e, `W/reports/review-udp.md`). The fixer is at work, 979c267 |
| `wires` | `web/wires/` | `webtransport`, `udp/socket.blood` | `ways.md` 9, "Sockets" | 5, 6, 8 | in `main` |
| `house` | `house/`, `ways/program_tests.blood`, `trial/server/`, `trial/talker.blood` | `lines`, `udp` | `ways.md` 9, "Pure" and "Sockets" | 7 | being built, 72d93a7 |
| `page` | `web/page/`, `trial/` but what `house` has, `ways/browser_tests.blood` | `web`, `wires`, `house` | `ways.md` 9, "Browsers" | 5, 8 | being built, 73173b9 |
| `window` | `screen/` but `touch`, `window/` | | `game.md` 7.3 | 9 | in `main` |
| `rules` | `floe/rules/`, `floe/rounds.blood`; `rounds` in `floe/tools/main.blood` | | `game.md` 7.2 | 2, 9 | being built, 970ebd0 |
| `look` | the other files of `floe/` but those of `play`; `screen/touch.blood`; `floe/tools/`; `floe/pc/floe.ico` | `window`, `rules` | `game.md` 7.3 | 9 | being built, 26b9a95 |
| `play` | `floe/`: `game`, `menu`, `taste`; `floe/pc/`; `floe/whole/`: `table`, `child`, `report`, `alone`, `hidden` | `look`, `room-core`, `steam`, `udp` | `game.md` 7.3: `menu`, `taste`. 7.4: `alone`, `friends`, `guess`, `game`, `address`, `window` | 3, 4, 9 | being built, f468b3b |
| `pages` | `page/`, `floe/page/`; `floe/whole/`: `pages`, `visitor`, `script`, `bare` | `play`, `page` | `game.md` 7.4: `pages`, and `script_tests` | 2, 5, 6, 8, 9 | being built, cae8662 |
| `proofs` | `floe/whole/`: `main`, `programs`, `long`, `customers`, `thousand`, `player`; `floe/house/`; `tools/accept/`: `floe`, `thousand` | at the end `play`, `pages`, all ways | 3.6 | 2, 5 to 8 | begun at 12:12 AM on 33e8555: 3.6 |
| `tour` | `floe/whole/tour`; in `floe/whole/main` the words `--tour`, `--prove play`, `--prove steamless` | at the end `play`, `pages`, `steam`, `web` | 3.6 | 4, 9 | **open: 3.6**. The lead has its task ready |
| `guide` | `README.md`, `docs/first-game.md`, `docs/going-on.md`, `games/`; `tools/accept/`: `guide`, `guide_tests`, `stranger` | at the end everything | 3.7 | 10 | **open: 3.7** |

Every part has its own file in `tools/accept` besides, with `<part>_checks()` and `<part>_bugs()`, and one line for each in `checks.blood` and `bugs.blood`. A test file lies beside the file that it tests and belongs to the same part.

**Where two parts meet in one file:** `tools/accept/room.blood` (the core writes `room_bugs()`, the random matches `room_checks()`), `floe/tools/main.blood` (`rules` has the word `rounds`, `look` the others), `floe/whole/main.blood` and `tools/accept/floe.blood` (belong to `proofs`; `tour` changes only the arms and the lines of its own three words, and moves what is longer than a call into `tour.blood`; `play` and `pages` build them as they stand), `games/stars_page` (belongs to `guide`; one test of `pages` plays it).

**Interfaces that many build on:** `net/ways.blood`, `net/why.blood`, `net/below.blood`, `web/pipes.blood`, `steam/client.blood`, `udp/socket.blood`, `webtransport/host.blood`, and what `room.md` 1 shows. A change there costs every part, so it needs a reason that a player would feel.

**The joined state**: the branch `joined-2`, 33e8555 in `W/build/joined`: `main` and every branch as it stood at 12:01 AM. `./b check` passes on it, and `W/reports/second-link.md` says what ran on it and what is missing. Whoever needs several unfinished parts begins there and takes newer commits of a branch as chapter 1 says. What it does not have is `web`: `web.Live` is a stub in it, so no page gets into a match.

## 3 The open parts

### 3.1 `room-core`, second hands

**Begin** with the branch `room-core`, `main` pulled in. Read `room.md` completely, as it is in `main` now: it has changed since you began. Then `W/reports/build-room-core-1.md` and the code of the first hands. The proven code is M = `F/room-moves/rollback`; `room.md` 12.2 says line by line what of it goes where.

**Build:**

1. What is marked `TO COME` in `net/desk.blood`: a sentence for whoever is not let in (5.1, 5.7), bans (5.7), coming back into a seat (5.3), `NO` from the door that it knocks at, `Removed`, `Banned` and `Elsewhere` (3.3, 3.8, 5.4), a world that is too large (5.2), the orders of a host who does not hold the room (3.5, 5.7).
2. `STRANGER`, and how somebody who is stuck finds the others again (3.3, 5.4).
3. The rows of chapter 6 that name `room-core`. Among them: whose chair it is (3.1, 5.1), a list of another history (5.8), `fit` (3.5, 5.6), the word of whoever leaves (6.6, points 1 and 4), `play_on` and the fifth condition (6.8). `Setup.asks`, `Room.wish` and `Core.take_wish` go.
4. Quick match (5.9), a program without a player (5.8, 6.8), every status and every sentence of `trouble` (2.1, 10.1), a match that has used up its numbers (6.4), memory (10.4).

**Know:**

- The starts that a test gives its machines lie at least 1,000 apart. With 1, 2 and 3 two matches get the same number *(read: `match_number`, `mixed`)*.
- A `Refused` that a way tells while `Net.dial` is still running is lost in `net/busy.blood` *(read)*. It must not be.
- What the random matches find in the core comes to `W/reports/storm-found.md`: a seed, a sentence, a place. Look there after each point.
- A rule of part 6 is changed only for a story that breaks it, and in the model first (3.2).

**Tests.** These ten stand in `net/lab/match_tests.blood` and were never run:

```
door: a knock that comes late gives no chair
door: whoever comes back gets their chair
door: somebody banned stays out, also after the room has moved
again: three players, both guests start their games again, and the match goes on as a new one
again: the host of two starts their game again and is back in their seat
stuck: two and two for 40 seconds, and nobody opens a match
stuck: one press takes along whoever is left
stuck: two who press at once end in one match
stuck: somebody who may come back is waited for
stuck: a match that runs elsewhere after all is not opened again
```

These stand in no file yet. What each shows is in `room.md` 11.2, one whole scene among them. The first four go into `net/lab/scene_tests.blood`, the others into `net/lab/match_tests.blood`:

```
patience: a hundred attempts in vain end nothing
goodbye: a word that was used and forgotten is for nobody
list: whoever went over without its list counts nobody
list: a guest takes every list of its holder, also after 255 changes and one with fewer
wrong: both guests differ, the holder crashes, and the match goes on
wrong: whoever was wrong twice is not named while there is somebody else
pace: after a second without any line nobody is ahead for long
stuck: one of four plays on alone, and nobody opens a match
sleep: a guest finds back to a room held by somebody who came while they slept
sleep: whoever lost their chair while they slept gets another one, also when the room has moved
goodbye: a guest who leaves just after the holder crashed costs nobody the match
goodbye: the answer of the heir ends it
door: each refusal says its reason
door: nobody gets the place of the house by saying so
door: two halves get together again by the old link
leave: nobody comes along, also when the line is down
stuck: a press that comes after the line is back does nothing
door: two who knock at each other end in one match
door: a place where they are already changes nothing
door: no sign goes up while a `dial` is under way
door: the same person at a second machine gets the chair, and the first one is told
door: a machine that wakes up does not throw its own player out at the other one
door: a copied start speaks for nobody, also when its owner was away
door: whoever left and came back at once has a new life
door: a stranger's words change nothing
host: a guest who is the host sends somebody out, and a crash of the holder does not lose the order
host: the say passes on
host: nobody else's order counts
list: somebody who sat down when the holder crashed knocks again
home: a page that is hidden gives the room away, and one beside a program after five seconds
house: a program without a player begins again
house: a player who was away for half a minute is back in a seat
search: a found match is tried at once, and a refusal lets the search go on
status: each line of 2.1 at its moment
trouble: a world that is too large, and pads that are too large
numbers: a match that has used them all goes on
room: any number of calls a second sends 60 packets a second
memory: a thousand matches need no more than two hundred
```

Two more are there already: "list: whoever missed somebody's coming learns it from them when they hold the room", "list: a new one comes only from whoever the others mean". They fill one half of the hole that 3.3 speaks of. The other half is the test "sleep: a guest finds back to a room held by somebody who came while they slept".

Those with `(seed: u64)` get 300 seeds in a release build once they pass. After a change in `net/core.blood` or `net/agree.blood` also: "still: a crash of the holder stops nobody's picture", "still: a goodbye of the holder stops nobody's picture", "again: the room crashes again and again and the match goes on until two are left", "hostile: no packet ends a machine, and the match is whole afterwards".

**Bugs:** each row of `room.md` 11.4 whose test is in the two lists above, in `room_bugs()`.

**Leave alone:** `agree/` (3.2), `net/lab/storm`, `referee`, `main` (3.3), `net/ways`, `below`, `lines`, `keys`, `shelf`. **Lines** 1 and 3.

### 3.2 `model`

**Begin** with the branch `room-core`: it has the rule for an heir that has left too. The clone and the branch are called `agree`, because `W/build/model` holds an older trial. **Build** the three points of `room.md` 11.5, "It has to be brought to the text". **Tests:**

```
agree: every case of a small match
agree: a thousand stories, in many of which the match moves
agree: whoever names itself is still bound by an older yes
agree: the word of somebody whose heir has left too is for one alone
```

Then once the program: `./b build --release agree.main -o out/agree.exe`, then `bash W/lead/room-for.sh 6 && hearth run -- out/agree.exe`. It needs about 350 bytes for each case *(measured)*, so nothing else that is large may run beside it. Before the change: "never two matches" in 10,748,227 cases with three players, 1,776,478 with four, and 10,000,000 stories *(measured, core)*. If the walk with point 3 needs more than 13 million cases, that point stays in the stories alone. The new numbers go into `room.md` 11.5, by the lead; the words in `tools/accept/agree.blood` stay "and in 10000000 random stories".

**Bugs:** those in `tools/accept/agree.blood`, and one for each of the three points: `.Take` looks into another machine; a word is never forgotten; `.Begin` reads what the voter has now.

**Leave alone:** `net/`. If a case breaks a rule, the story goes to the second hands and to the lead at once. **Line** 3.

### 3.3 `room-storm`

**Begin** with the branch `room-core`. **Build** `room.md` 11.3 and 11.7: `net/lab/storm.blood`, `net/lab/referee.blood`, the words `match`, `cut`, `tale`, `still` and `time` in `net/lab/main.blood` (`known` is there), and the three checks of 11.8 in `room_checks()`. It starts from M `lab.blood` 255 to 417 and `F/room-breaker/rollback/storm.blood`.

**In this order:**

1. The referee. Each of its sentences is provoked once by a machine that does the wrong thing, in `net/lab/storm_tests.blood`.
2. The kinds of trouble, each counted. Each strikes in at least 5 of 100 matches.
3. The hunt, one run at a time through the line: `rooms match 0 200`, then 2,000, then 20,000; `rooms cut 0 2000`; `rooms still 1000`; `rooms time`.

A fault in the core is not mended here. It goes to `W/reports/storm-found.md` with its seed, the sentence of the referee and the smallest `tale`. The referee is never made milder so that a match passes. If it is wrong itself, the reason stands in the report. **Test:**

```
storm: a random match goes on when it can, and all worlds are right
```

**Bugs:** a room without a lease, with the test above as its finder: its eight matches find only the coarsest. And for each sentence of the referee one that takes the sentence away, found by the test that provokes it. By hand, and only in the report: "half is enough" and "an old life has a say", which random matches found in the proven code after 24 and 594 seeds (`room.md` 11.4).

**Leave alone:** all of `net/` but these files. **Lines** 1 and 3.

**After 3.1 and 3.3** two reviewers read the whole room beside each other: one the agreement (`room.md` 4, 6, 7), one the door (1, 2, 3, 5, 6.8, 8, 10) and what the random matches are worth. Their fixer ends with `rooms match 0 20000`, `rooms cut 0 5000` and `rooms still 1000` clean.

### 3.4 `web`

**Begin** now, on `main` with the branch `lines` pulled in. Do not wait for its report: since 23f5699 it has every test of its table but one *(compared by name, not run)*. **Read** `ways.md` 0, 1, 4, 6 and 8, its tables in 9, and `F/reports/`: `pages-together.md`, `browser-lines.md`, `webtransport.md`, `webtransport-review.md`.

**Build:**

1. `web/card.blood`, `web/sums.blood`, `web/live.blood`, all of `ways.md` 4 that is not the page's or the sockets'. The interface in `web/pipes.blood` stays as it is: `wires` and `page` are built on it.
2. `pretend/web.blood`, made-up browsers over the real `meeting.Hall`.
3. The meeting server's half of two rules, in `meeting/hall.blood` and `web/words.blood`: `3 DOOR` names those who have a seat, and whoever has none shuts no door and is the first to go when the room is full (`ways.md` 4, "The meeting server's messages", "Its rules"). Six bugs in `tools/accept/meeting.blood` quote lines of `hall.blood`: they have to fit afterwards.

**Starts from** the stubs, `meeting/hall.blood` and `web/words.blood` in `main`. On the branch `scratch` in `W/build/page` lies a throwaway way for peaceful cases, `web/live.blood` and `pretend/web.blood`: to read, not to take. **Tests:** the first three go into `web/card_tests.blood` and `web/sums_tests.blood`, the next two into `meeting/hall_tests.blood`, the others into `ways/web_tests.blood`:

```
a browser's description becomes a card and comes back
cards and descriptions of any bytes are read or refused
this build computes right
whoever has no seat shuts no door and throws nobody out
sixteen strangers at the door keep no friend out
two pages meet by a link
the relayed line carries on when there is no direct one
the relayed line carries on when the direct one dies without a word
a direct line is tried again until it stands, and not too often
a page is back on its way to a server soon after the road is
whoever comes back has one line to a server, not two
a pass is good for three minutes
a server whose link changed is found again
nobody is called any more after a goodbye
a try that comes to nothing leaves nothing behind
the meeting server stops for half a minute and nobody loses their place
the meeting server reads nothing
a ban over the meeting server makes the old link useless
a page that was loaded again is back in its place, also through a shut door
whoever leaves a room says goodbye there first
a page behind another tab says so
a link that is opened while its sender is away leads in when they are back
a door that opens again has its old link, also after the page was loaded anew
whoever waits alone is back in their room 30 s after their line has died without a word
```

After the change in the hall also: "a wrong code costs its sender a second and nobody else anything", "a ticket opens a shut door, and makes a room again that has gone", "any bytes from anybody end nothing", "nothing goes from one room into another".

**Bugs:** those in bold in "The meeting server and pages, made up" and in "Pure" (`ways.md` 9), in `tools/accept/web.blood`; those of the hall in `tools/accept/meeting.blood`.

**Leave alone:** `web/wires`, `web/page`, `meeting/server`. **Lines** 5, 6 and 8.

### 3.5 Parts under way: where their tasks and the texts differ

The texts and `W/BUILDING.md` win over the task that a builder was given. What a fixer has to look at:

| Part | In the task | Now |
|---|---|---|
| `lines` | `net/lines.blood` 599 and 632 (765a855): the address of the present match is left before a `dial` to it, and after one that came to nothing | never (`ways.md` 1). Test: "whoever asks for the address of their match once more does not lose it" |
| `udp` | what its review found | nine rows in `ways.md` 9, "Sockets", from "the port on the command line" on. The fixer is at work on them (979c267). The text of part 5 has the rules: 2.5 s, the start of a server, new lines, the own key, the session inside of the seal |
| `udp`, `house` | "The port 4433 is taken by another program." | "The port 4433 is not free. Try another one." `ways/program_tests.blood` 73 looks for the old words |
| `play`, `pages`, `steam` | what the critics changed | is in the branches, each with its test *(compared by name, not run)*. The fixer looks at chapter 6 |
| `proofs`, `tour` | - | `web` is not begun, and what goes through a page or over the meeting server waits for it: `--prove minutes`, `everybody`, `play` and `webtransport`, and word 6 of the tour, Steam closes |

The branch `scratch` of `page`, with the throwaway way and `ways/zz_scratch_tests.blood`, never comes into `main`.

### 3.6 `proofs` and `tour`

**Begin** on the joined state (chapter 2), each in a clone of its own. **Build** the programs of the acceptance as `game.md` 7.4 has them, with `ways.md` 9, "The tour". Their code is there: `floe/whole/main.blood` lists every word. On the joined state `--prove server` and `--prove steamless` have passed, and one round of the tour brought only lobby and achievements *(measured: second-link)*. `tour` has the words `--tour`, `--prove play` and `--prove steamless`, `proofs` all others. What only waits for another part is written, tried as far as it goes, and named in the report under "Missing" with that part. **Tests**, both of `proofs`:

```
two programs meet by the address that one of them shows
floe-server holds a match in each of its rooms for players who come by address
```

They need `out/whole.exe` and `out/floe-server.exe`. `game.md` 7.1 has the six builds that the proofs need; `whole-dev.exe` and `floe-tools.exe` come on top (`floe_checks()`).

**Then each proof once**, through `hearth run -- bash ./b ...` or `hearth run -- out/whole.exe ...`, its last line into the report. `proofs`: `--prove known`, `--prove minutes`, `--prove everybody`, `--prove server`, `--prove webtransport`, `b run accept.thousand.main`. `tour`: `--tour`, `--prove play`, `--prove steamless`. Before a match of ten minutes the same one runs for one: the seconds stand in `floe/whole/long.blood`. Before the whole tour one round of it, `--tour 1`.

- **Each check was seen to fail once**: one world changed by one bit, one way that carries nothing, one player who does nothing, a match that never ends. A proof that passes then proves nothing.
- **Worlds are compared at the same tick**, by what each program wrote down itself (`floe/witness.blood`). Two sides never vouch for each other in one process.
- Each proof has its own ports and its own folder, and leaves no process behind. The ten-minute matches run beside each other.
- The memory of `floe-server` is read from outside (`accept.memory_of`), after 200 players and after 1,000.

**Bugs:** in `floe_bugs()`, one for each proof, with one of the two tests as its finder where it can be, else tried by hand and named in the report: no proof is a finder, it would take ten minutes. **Leave alone:** the game itself. What does not work there goes to whoever built it; a small and clear mend is a commit of its own, named in the report. **Lines** 2 and 5 to 8 (`proofs`), 4 and 9 (`tour`).

### 3.7 `guide`

**Begin** now, on the joint workspace of chapter 4: its README, guides, games and `tools/accept/guide.blood` are what this part starts from, not the older draft `F/spec/game-final/for-repo/README.md`. The end waits for the parts whose sentences the texts quote. **Tests:** those of `game.md` 8.5:

```
two players meet, and both see the same
rules: a tick takes nothing but its world and the presses
rules: no world and no press ends a tick
whoever holds the button runs twice as fast
the tenth star is heard and begins a new round for all
a click that is held down counts once
a match that was kept goes on
the sound of a star is a tenth of a second, ends in silence and is never too loud
the code in the guide is the code that is built
the changes that the guide proposes stand in a game that is tested
every link in the README and in the guides leads to a file
```

and "the small game of the guide meets itself in two pages of Chrome" once `out/stars` is built. **Then** the builder goes by the texts as `game.md` 8.5 says: a new folder, a fresh clone, another small game, nothing but the texts. Each place where they had to guess is mended, and they begin anew, until there is none.

**Bugs:** `guide_bugs()` in `tools/accept/guide.blood`. **Leave alone:** `net/`, `screen/`, `house/`. A sentence that is only true if the code changes goes to the lead. **Line** 10.

## 4 The order, and what the lead joins

| Row | What goes on side by side | What it waits for |
|---|---|---|
| the room | `room-core` second hands, `room-storm`, `model`; then the two reviewers; then the fixer | nothing: all three go on now |
| browsers | `web`; then the end of `page`, `pages`, `proofs` and `tour` | nothing any more: `lines` as it stands is enough to begin. It is the only open part that others wait for |
| Steam | `steam`; then the end of `tour` | nothing |
| the rest of the ways | `lines`, the fixer of `udp`, `house` | `house` for `lines` |
| the game | `rules`, `look`, `play`, `pages` | the end of each for the one before it |
| proofs and guide | `proofs`, `tour`, `guide` | nothing to begin, on the joined state. Their ends for everything above |
| the end | the five steps below | everything above |

**The joint workspace of this specification** lies in `F/spec/all`: the joined state 33e8555, and on top of it, not committed, the comments, the games, the guides and the bugs that follow from the settled findings, 19 files. `F/spec/all.patch` is the same as a patch. `./b check` passes on it, and each of the 371 planted bugs fits its file and its test *(read by a script)*. To take over:

| Files | Into |
|---|---|
| `net/ways.blood`, `net/world.blood` (comments) | `main` |
| `net/room.blood` (`play_on`, no `asks`, comments) | the branch `room-core`, at once: its second hands are at work |
| `README.md`, `docs/first-game.md`, `docs/going-on.md`, `games/`, `tools/accept/guide.blood`, and its line in `bugs.blood` | the branch `guide`, at its beginning. The bug of `games/stars` leaves `tools/accept/floe.blood` for it |
| `floe/house/main.blood`, `floe/page/exports.blood` (`SEATS` stands once) | `proofs`, and `pages` |

**When a branch is joined:**

- Its file in `tools/accept` uses `.Ends("words")`, `page(line, name, args)` without pieces, and `.Ends(BUILT)` for a build.
- `docs/spec` takes the side of `main`: a branch may still have the text from before the findings.
- Compare it with its rows in chapter 6. What is missing is mended before the join.
- Afterwards: `./b check`; "every bug can be planted, and the test that should find it is there"; `./b lint --dead accept`; `./b run accept.clean.main`.
- Conflicts: `workspace.blood` takes every member of both sides. `bugs.blood` and `checks.blood` take the lines of both sides, and then nobody may stand there twice. The bugs of `rules`, `look`, `window` and `play` stand in files of their own by now, not in `tools/accept/floe.blood`. `W/build/joined` and `W/build/accept-fix` remember with `git rerere` how earlier conflicts were settled.

| Branch | Besides |
|---|---|
| `room-core` | `net/picture.blood` takes the side of `main`; then the one test of `room-base-with-core` |
| `lines` | `net/keys.blood` and `net/shelf.blood` take the side of `main` |
| `house`, `page` | two names that both use in the package `ways` give way: in the joined state it is `Running` for the server in `ways/program_tests.blood`, and `MILLIS` in `ways/browser_tests.blood` |
| `house` | `ffi: Ffi { windows: Link { libs: ["libvcruntime"] } }` stays in `floe/house/package.blood` |
| `page` | nothing of the branch `scratch` |
| all | once at the end: all tests that begin with "standin: " |

**The end, in this order:**

1. All parts in `main`. Each proof of 3.6 once from the joined state.
2. **First look** by fresh agents, one for each area: the room; ways, keys and strangers; Steam and its stand-in; game, window and page; whoever sends harm; the acceptance run, README, guides, licences and `NEEDS-STEPHEN.md`. Each serious finding is tried by somebody else. Then one fixer for each area.
3. README and guides final. **The stranger** (`game.md` 8.6): a fresh clone in a folder of its own, one agent, that text and nothing else. If `README.md` or `docs/first-game.md` changes because of their notes, somebody new goes by them again.
4. **Second look** on that commit by two or more fresh agents. `docs/REVIEW.md` in the form that `reviewed()` in `tools/accept/clean.blood` reads: each section has the full commit, and nothing serious open.
5. `docs/REVIEW.md`, the state in `PLAN.md` and `NEEDS-STEPHEN.md` as the last commit. Push. A fresh clone. `hearth run -- bash ./b run accept.main`.

## 5 What proves which piece of the plan

`tools/accept/promises.blood` cuts the eleven lines into 19 pieces in the plan's own words. Each needs one check that proves the whole of it alone. This is all of them:

| Line | Piece | Check | Its last line begins or ends with | Part |
|---|---|---|---|---|
| 1 | random matches, 0 differing worlds | `rooms match 0 100000` | "100000 matches, " | `room-storm` |
| 1 | at least 12 planted bugs | `accept.bugs.main` | " planted bugs found, " | every part |
| 2 | the known match in four builds | `accept.known.main` | "release build 14074086621384593480, dev build 14074086621384593480, Chrome 14074086621384593480, Edge 14074086621384593480" | `room-base` |
| 2 | the same, with Floe | `whole --prove known` | "ten minutes of the known match are the same in the release build, the dev build, Chrome and Edge: " | `proofs` |
| 3 | on after a crash and a goodbye | `rooms still 1000` | "2000 crashes and 2000 goodbyes with 3 and 4 players, and every time the match went on" | `room-storm` |
| 3 | never two matches | `rooms cut 0 20000`, and beside it `agree` | "20000 matches cut in two", "and in 10000000 random stories" | `room-storm`, `model` |
| 4 | all that Steam does | `whole --tour` | `game.md` 7.4 | `tour` |
| 4 | Valve's records | `records.main` | "agree with Valve's SDK 1.61, on Windows, Linux and macOS; 185 calls of 65 kinds went in and came back as its headers want them" | `standin` |
| 5 | ten minutes in browsers | `whole --prove minutes` | `game.md` 7.4 | `proofs` |
| 6 | ten minutes with everybody | `whole --prove everybody` | `game.md` 7.4 | `proofs` |
| 7 | a room as a program | `whole --prove server` | `game.md` 7.4 | `proofs` |
| 7 | its memory | `accept.thousand.main` | "the memory did not grow over 1,000 matches: " | `proofs` |
| 8 | over WebTransport | `trial-direct`, and `whole --prove webtransport` | "heard each other for a minute over WebTransport alone: "; `game.md` 7.4 | `page`, `proofs` |
| 9 | window, browser, keys, gamepad, touch | `whole --prove play` | `game.md` 7.4 | `tour` |
| 9 | with and without Steam | `whole --prove steamless` | `game.md` 7.4 | `tour` |
| 10 | from the README to a game | `accept.stranger.main` | "made with this README and this guide; the game builds; two players meet in it: " | `guide` |
| 11 | all tests | `b test` without a filter | at least 100 passed, none failed, skipped or refused | every part |
| 11 | the linter | `b lint` | only copied code may be warned of | every part |
| 11 | licences and notices; the last review | `accept.clean.main` | "licences, notices and the last review are in order" | the lead |

These stand beside them and prove no piece: `accept.refused.main` ("33 of 33 mistakes are refused, word for word"), `b test --engine vm --tag rules`, `b lint --dead accept` ("total: 0 dead (0 lines), 0 only tests use it"), `floe-tools rounds 10000`, and `accept.bare.main` ("6 programs ask for nothing that a bare Windows does not have").

**Rules for whoever writes one:**

- One check proves one whole piece alone. Eleven checks that each prove one word do not add up to the sentence. So its program goes through everything that the piece names.
- It counts what it claims, and fails if one of the numbers is too small. A run in which nothing went wrong because nothing happened is a FAIL.
- Two sides never vouch for each other in one process. Where a line speaks of programs or browsers, each is a program of its own.
- Ten minutes are ten minutes by the clock.
- Every program that it starts is built in the same run, in the turn `Build`. A build proves nothing.
- The last line of its program is part of its interface: this text, `tools/accept/*.blood` and the program say the same words.

## 6 What has changed since the builders began

The first builders began before three critics had read the texts. What the critics and the builders have found since then stands in the texts. This is the list of it. A fixer brings the part to it, a reviewer reads against it. "Before" is what a branch may still have. Searched for in the branches at 11:55 PM, not tried: what is not the business of an open part is there, but for the last three rows of `udp` and `lines` and what 3.5 names. `standin`, `window`, `wires`, `meeting` and `webtransport` are in `main` completely; for the others "In `main`" says which rows are.

### The room

`room-core`, unless another part is named. Places are those of `room.md`.

| Place | Before | Now | Why |
|---|---|---|---|
| 1.6, 2.3, 6.8 | `leave` while stuck took along whoever was stuck too | `leave` is always out and alone. New: `Room.play_on`, "Play on without them", only while `Retrying` | whoever wants out drags nobody along |
| 1.3, 1.6 | `Setup.asks`, `Room.wish`, `Why.about` | gone. What `Net.wish()` gives is joined at once | nobody used them |
| 3.4, 5.1 line 2 | the shape held world and pad | and the number of seats | with another number of seats the matches split later |
| 1.6, 5.8 | every `admit` changed the list | a call that changes nothing adds nothing and puts up no sign | 60 calls a second, and nobody had the newest list |
| 2.1 | `Open` when the door was open | only if a way in is open too, asked once a second | "Others can come in." without any way in |
| 8.4 | told cues stayed on the way into another match | the list is emptied | sounds of the new match were missing |
| 4.2, point 3 | `Hidden(false)` was ordinary mail | counts like a sleep | not every clock runs on while a machine sleeps |
| 6.6, point 4 | whoever left without the word was seen by `state` alone | whoever left out of a newer number had it | a word was used twice: two matches |
| 3.3 | whoever was cut off while somebody came could not learn the new list | when the others mean somebody whom my list does not know, I take a list from that one alone. In the code of the second hands, 113afd4 | the newcomer holds the room by now |
| 3.2, 3.3, 5.4 | somebody stuck listened only to those on its list; `STRANGER` counted only from the holder of its term | whoever has a line and speaks with the match's number shows where it is; `STRANGER` for whatever number | whoever slept did not find back to a newcomer's room, nor a player to a server |
| 3.1, 5.1 lines 4, 5 | a chair belonged to a `start` | to the peer with that `start` that has proven one of the chair's ids | a copied `start` spoke for its owner |
| 3.5, 5.8 | words counted before the right list was there; the first life was 1 | nobody counts before it is; a first life is `1 + mixed(start, visit) % 127` | lives of two histories were taken for one |
| 6.6, point 1 | a guest gave its word to its last yes at once | if that one is silent it waits for the next holder, 90 steps at most | the word went to a dead machine |
| 3.5, 5.6 | whoever differed, or lacked the newest list, said `fit` 0 | keeps its `fit`. After the second time 1 at most | after a fault of the holder nobody could be named |
| 5.1 | no knock at somebody with a chair here; `NoAnswer` always shown; two who joined each other both waited | a knock at everybody of another match; in the first 60 steps `NoAnswer` is not shown; the join of the one who answers ends without a word | the old link did nothing after a match had split |
| 5.1 line 7 | `house` got place 8 | `NO` `Closed` | anybody could say so and get the room |
| 6.8 | four conditions for a new match | a fifth: nobody is missing | the old match could still go on |
| 3.7 | a list older by its count was dropped | only the holder's own mark counts | after 255 changes, or with a new holder, no list came |
| 4.6 | the shift of the patience had no end | it has | the program ended after 65 attempts |
| 4.7 | more than one tick a step only after a change of the room | also after its lease had stopped it | presses came ten seconds long too early |
| 5.3, 5.4 | a machine that woke up heard `STRANGER` | `NO` `Elsewhere` if its player sits here at another machine | it threw its own player out |
| 5.2, 5.8, 3.8, 3.4 | - | the heir gets the list too; a free chair forgets after 1,200 steps; `NO` ends when they sit down again; four numbers in "came out of" | small holes beside the above |
| 6.3, 6.4, 6.5, 6.6 | - | the heir takes the ticks that it lacks before its yes; whoever may not take them names the one who has them; nobody who is silent for 8 steps is waited for; whoever said yes to somebody who left is adrift at once; the heir's heir | the first hands found them: 56 of 1,200 matches stood still *(measured, core)*. All in their code |
| 11.3 | `room-storm`: the referee called a right core wrong, and never saw a lost word | two sentences more exact, one new; one match of eight begins with high numbers; three more kinds | a referee that is wrong, or looks away, proves nothing |
| 11.5 | `model`: `.Take` looked into other machines | it may not, and it forgets | it could not have seen the first of these faults |
| 9.6 | `room-base`: `i32` in a cue, arrays and tuples in a world gave Blood's own errors | refused in our words: 33 of 33. In `main` | the author has to read what to write instead |
| 7.2 | `room-base`: a number that left was remembered only if it had not come yet | the last 64; two that are handed out together have one order. In `main` | tidings came in another order than they happened |

### The ways

Places are those of `ways.md`.

| Part | Place | Before | Now | Why |
|---|---|---|---|---|
| `lines` | 1, "What is kept on a machine" | entries `key`, `ticket`, `last`, `secret` | `net-key`, `net-ticket`, `net-last`, `net-secret`. In `main` | a game may keep things of its own |
| `lines` | 1, "Keys" | a second program made a key for each way; the seal held both public halves | one key for all its ways; both whole badges. In `main` | one player looked like two; somebody between two could sign in their own name |
| `lines` | 1, 8 | each line had its own share | all strangers together have 120 packets a second | sixteen strangers pushed out the players' packets |
| `lines` | 1 | a `dial` to where the way is already waited 36 s; `leave_all` kept the address | the address is compared like the places, and left like them | "Nobody answered." to somebody who is in |
| `web` | 4 | `NoSuchRoom` ended it | asked again every 5 s for 10 minutes; an old ticket makes the room again | the sender of a link looks into the chat while it is opened |
| `web` | 4 | whoever was alone never noticed a dead line | PASS to one's own number every 10 s, after 15 s without anything the socket anew | the same |
| `web` | 4 | after NO `Elsewhere` it called again | it does not. OUT goes also to somebody who has just gone. Without an answer to ENTER the socket is called anew after 5 s | two tabs threw each other out for ever |
| `web` | 4, 2 | whoever was there the longest could shut the door, and a full room was full | the keeper is somebody with a seat; whoever has none goes first | one person with sixteen connections closed a link |
| `wires` | 4 | the addresses of a name as the system lists them; a failure in TLS ended the call; four roots; what is sealed went to the newest line of an address | IPv6 and IPv4 take turns; after a failure in TLS or WebSocket the next address; eight roots; every line that knows the address may try it. All in 4947fda | an IPv6 that leads nowhere; tunnels with other makers of certificates; one card could end the line of two others |
| `webtransport` | 6 | 1,500 bytes waited for a page | and `send` says `false` after 40 ms of silence with 800 bytes under way. In `main` | after a break old packets came first |
| `udp` | 5, 9 | `asked_port()` counted from 1; `renew` used the time of the turn before | from 0; the time of now, and 2.5 s | `--port` as the first word was not seen; 8 s of silence after each change of network |
| `udp` | 5, 8 | a goodbye to an older start of a server counted; the own key counted as one of a player; new lines cost a known start nothing; the session in OK stood beside the seal | none of that | a guest was not called any more; strangers kept out a player; one person made everybody's picture stutter *(measured: review-udp)* |
| `lines` | 1 | a second `dial` to the address of the match left it first | never left while in the match | the way forgot a server without a player *(measured: review-udp)* |
| `standin` | 3 | - | what waited without a network comes in one queue; `kicked`, `slow`, `dice`; a server needs no running Steam | its review |
| `steam` | 2 | only `status` for friends | and `steam_display`. After 512 the lobby is joined again. An owner without a seat for 30 s is left for a new lobby | friends saw no text; a lobby without its game kept the door |
| `house` | 7 | `keep(plan)`; children without their streams | `keep(plan, 480)` sets `SteamAppId` and `SteamGameId`; `stdout` and `stderr` inherited, `own_group: true`; `play` in a function of its own | a server over Steam never opened; Ctrl+C did not reach the rooms |
| `meeting` | 4 | - | `notices.txt`; lists and `*` in `If-None-Match`; a queue at the door. In `main` | its review |
| `page` | 4 | every tab was a player | with fingers the newest tab is, the older one hears `elsewhere`; Chrome's question before a page reaches this PC; the first WebRTC line is made for nothing while the game loads | on a phone the same person took two seats |

### The game and the guide

Places are those of `game.md`.

| Part | Place | Before | Now | Why |
|---|---|---|---|---|
| `rules`, `play` | 1.1, 1.6 | the lowest seat was first at the table | whoever opened the match, by `host` in the pad (29 bits) | the menu and the rules named two people |
| `rules`, `play` | 1.1, 6.1 | everybody held their own `goal` and `bots` | only whoever is first, and only just after a change | when the first one left, the settings jumped |
| `look` | 6.7 | the stick for thumbs belonged to Floe | `screen/touch.blood`; `Mixer.send()`, `cut(text, wide)` | every game for phones needs it |
| `look` | 9.1 | a page had no notices | `notices.txt` beside it | the licences ask for it |
| `window` | 5.2 | F11 as high as the screen; `WM_ENDSESSION` ignored; `VCRUNTIME140.dll` asked for | 2 px higher; a goodbye within 2 s; `libvcruntime` in the package | drivers took over the screen; the host vanished at shutdown; no start on a bare Windows |
| `play` | 6.2, 6.3 | after "Anybody" the door stayed open | back to `admit(.Friends)` as soon as somebody has come | the next stranger came at once |
| `play` | 6.2 | one push of a gamepad's stick moved four rows | one row; and after a row has moved away half a second without a choice | a press meant for one friend sent out another |
| `pages` | 5.3 | Back left the match; the screen went dark; "Copied." without a copy; an empty page; no sound with a gamepad | Back opens the menu; `wakeLock`; the phone's own window or a field of its own; a sentence; `wake()` at each button | trials with phones and browsers *(read)* |
| `pages` | 5.3 | the mouse was told in every picture; one gamepad; a touch left of the picture was column 0 | only when it moves; all count as one; `page.blood` rounds down | the builder of the window found them there first |
| `guide` | 8 | numbers of seats in several places; no word on presses that happen once, on saving, on `Empty` | `SEATS` and `RULES` stand once; "A press that happens once"; `save` and `load`; 14 messages; which browsers, gamepads and certificates | a newcomer followed the text and got stuck there |

## 7 The tools

**One command for everything**: `.\b` in PowerShell (`b.cmd`), `./b` in Git Bash. It reads the version from the line `toolchain: "0.0.26"` of `workspace.blood`, and takes the toolchain from `.tools` or from the folder that `BLOOD_NET_TOOLS` names.

- If `env-0.0.26.cmd` or `env-0.0.26.sh` is missing in `.tools`, it calls `tools/setup.ps1`. That fetches two zips, compares their SHA-256 and unpacks them: Blood 0.0.26 from github.com/anomalyco/blood (`99ce754484151e748bb0a02d67c5e2889c25ba56f1b1a805a28bc4d96d3f3cbb`) and Zig 0.17.0 from ziglang.org (`b5663f69581dcf391293fbf16c06cb80d81d806545ce618b4d0bab7f0eb8c428`). It installs nothing, changes no setting, and writes nothing outside of the repository but Blood's own cache. With `BLOOD_NET_TOOLS` set and nothing there it is an error.
- Zig stands in for clang and for the linkers: three small programs in `.tools/shim`, made from `tools/forward.c`. Git and Microsoft's C++ build tools have to be there; if they are missing, the message names the `winget` command.
- `steam/session/vendor/steam_api64.lib` is made from our own list of names, `tools/steam/steam_api64.def`, with `zig dlltool`, and made again when that list has changed. No file of Valve's is needed to build. `tools/setup.ps1 -SteamOnly` makes only this one. Only the check `records.main` fetches Valve's headers, into `valve-1.61` beside the toolchain, and compares the checksum of each.
- For `--target wasm32` it sets `BLOOD_CPU=-mno-simd128`. Without that some loops over small whole numbers compute wrongly *(measured; issue 4424 of Blood)*.

**The acceptance run**: `.\b run accept.main`, in a fresh clone: without `out`, without changes, with the commit 65f582c in its history. It compares the eleven lines of `PLAN.md` with that commit and with `promises.blood`. Then it goes through three turns, `Build` (3 at once), `Think` (3) and `Play` (16), with 30 minutes for each check. If a build fails, nothing else runs. It writes one PASS or FAIL for each line and ends with 0 only after "ALL 11 LINES PASS". `-- 3 5` runs only the lines 3 and 5; that never counts as accepted.

**Planted bugs**: `.\b run accept.bugs.main`. Ten copies of what git knows lie under `out/bugs`. First all finders run once without a bug and have to pass. Then each bug alone: its text has to stand exactly once in its file, and its one test has to run and fail, within 900 s. The last line is "N of M planted bugs found, K of them in the room". It ends with 0 only if none was missed, K is at least 12, and no folder was named behind `--`.

**A page in a real browser, without a window**: the package `tools/browser`. It starts the Chrome or Edge of this PC with `--headless=new`, muted, with a new folder for its data and its debugging door on a port of 127.0.0.1, and ends it with its layer.

The pattern is `visit()` in `tools/browser/browser_tests.blood`. A test with a browser carries the tag `browser`.

- The layer: `browser.Browser.Live(.Chrome)`, `(.Edge)`, and on the branch `page` `(.ChromeSoon(port))`: Chrome with the question that it will ask before a page may reach this PC.
- `browser.open(address, first)` gives a `Page`. `first` is a script that runs before the page's own. `page.run(script)` gives what the script gives, or fails with what went wrong. `page.until(script, ms)` waits for a condition. `page.size(wide, high, touch)`, `key(code, key, down)`, `fingers(.Start, points)`, then `.Move` and `.End`. A finger that moves less than 15 px counts as resting. `hide()` puts another tab in front, `show()` takes it away, `picture()` gives a PNG, `close()` ends it.
- `browser.Browser.complaints()` gives what the page has complained about since the last call: errors, refused requests, a crash. At the end of a test it is empty.
- The page comes from a server of ours on 127.0.0.1, never from `data:` or a file: else it may not open a WebSocket or WebTransport to this PC *(measured)*. The browser stands in the test itself, the server is a child or another program: a `fork` can hold neither.

**The tests of the tools themselves**, each by its name: "every bug can be planted, and the test that should find it is there", "a bug whose line has changed, whose test is gone or that stands there twice is named", "a planted bug counts as found only if the test ran and failed", "the promises are the lines of the plan, word for word and whole, and checks name nothing else", "a program holds if it ends with 0, and its last line says what was to be proved", "a notice, a licence or the home of a package that gets lost is missed", "a file that no member of the workspace covers is found", "a review counts only with its full commit and nothing serious open, and there are two", "Chrome opens a page and does what it is told", "Edge opens a page and does what it is told", "nothing that goes wrong in a page is hidden from a test". Whoever changes something in `tools` runs those of the file beside it.
