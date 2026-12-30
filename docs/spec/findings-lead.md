# What the lead found by running the drafts

29 December 2026, about 4:20 PM. For the critics and the editor: settle these like the other findings, then delete this file. Everything here was run, on a copy of `S/work/spec/game` as it was at 4:10 PM. Pictures: `S/reports/pictures/draft-page.png` and `draft-window.png`.

What works, so nobody has to doubt it again:

- `window` as drafted: a window that is never shown gets its OpenGL 1.1 picture on the game's thread; all 4,665,600 pixels of a 2880 by 1620 window are right when read back (`glReadPixels` before the swap); 60 pictures a second, the swap waits for the screen also while the window is hidden; keys that the program posts to its own window arrive; while the window's thread stands still for two seconds the pictures go on, slowest 17.7 ms; it ends cleanly; the window in front stays in front. Window and picture are there after 0.3 s. Not tried: sound, clipboard, filling the screen, a real gamepad.
- `floe` as drafted plays a whole match against bots, 3,000 pictures without a fault, native and as a page in Chrome 159 (1.7 ms a picture, worst 3.4 ms once it runs, full pace, 640 by 360).
- `provide { window.Windows }` works in a `main`. In a test of the package `window` itself the bundle is refused (`unsupported construct: provide`): name its services one by one there.

What is wrong:

1. **The page does not start.** `std.sys.Clock.Live` makes the module import `env.__wasi_clock_time_get`, which `page.js` does not offer: "LinkError: Import #10". Cure, tried: `__wasi_clock_time_get(kind, _exact, at) { new DataView(e.memory.buffer).setBigUint64(at >>> 0, BigInt(Math.round((kind === 0 ? Date.now() : performance.now()) * 1e6)), true); return 0 }`. A test has to compare the list of imports of the finished module with what the two scripts offer.
2. The big numbers and words ("3", "Go!", "Seal wins!") are white on white ice with a thin dark edge, and lie on the names and the animals. They are the hardest thing to read in the picture. Fill them with a strong colour, and give them a place where no animal starts.
3. "Go on" reads as "Goon": the space of the small letters is too narrow. Widen it, and prefer "Continue".
4. The browser asks for `/favicon.ico` and complains. Put `<link rel="icon" href="data:,">` or a real icon into the page.
5. The native program does not link: `floe.ico` is named and missing. Say who makes it and how, by code like everything else.
6. A phone held upright leaves the lower third empty except for the thumbs. Move the floe down a little when no finger is on the screen, or make it larger.

What the ways have to know (measured, `S/reports/local-network.md`, `hidden-page.md`, `browser-lines.md`):

7. A page may open a WebSocket or WebTransport to this PC or the home network only if it came from there. So a page always talks to the server that handed it out, tests hand out their pages from our own server on 127.0.0.1, and the way over the meeting server must be able to take over from WebRTC in the middle of a match, also between two people in one home.
8. A page behind another tab gets no frames and a timer once a second, after five minutes once a minute. A worker keeps its beat. A page that holds the room has to be tested behind another tab (`Page.hide()` in `tools/browser`).
9. In Blood a `fork` can hold neither the `http` server nor the layer `browser.Browser.Live`. A test with a server and a browser is therefore two programs, or one program that runs the server in front and the rest as a child process. Say which for each test.
10. An HTTP server that hands out the page must give `.wasm` the type `application/wasm` and must not let a browser keep an old build next to a new page.
11. **A native game to the meeting server over TLS** (measured, `S/reports/native-tls.md`): `http.WsConn` cannot be asked without waiting; build the line from `tls.io.Handshake`, `tls.io.Stream` and `http.WsClient`, which never wait. Look names up on another thread, try every address, and bring a few roots along, because Windows lists only those that its own programs have needed so far.
12. **Sound in the window** (measured with silence on this PC, code in `W/from/window-trial/speaker.blood`): the draft's way through `waveOut` works, but its stock of 50 ms runs dry on 29 to 45 of 120 to 180 looks, which would crackle. 75 ms never ran dry, with 33 ms left at the least; 100 ms left 66 ms. So begin with 75 ms, and each time it ran dry take 25 ms more, up to 200. One call takes 1 to 2 ms with 75 to 150 ms in stock, and up to 4 ms with 200 to 250, so not more often than once a picture.
13. **Sound in the page** needs no change: played for 9 seconds in front, muted, it had 0 gaps in Chrome and in Edge and never less than 38 ms in stock; behind another tab 2 to 4 short gaps in 3 seconds.
14. **Page to page over WebRTC works** (measured, `S/reports/pages-together.md`, code in `W/from/pages-together`): Chrome with Edge and Chrome with Chrome, 937 of 937 packets both ways. So the room can move to a page. Between two homes a page needs a server that tells it its outer address, or it stays on the relay: say which of the two it is.

New in `main` since 4:55 PM, to build on:

15. **Valve's declarations are done and checked.** `steam/valve/{functions,structs,consts}.blood` (475 functions, 114 records, 680 numbers of SDK 1.61) are written by `tools/steam/gen.ts`, and `b run records.main` compares every one of them with Valve's own headers on five systems. It found seven of seven mistakes planted in them. They are those of the draft of the ways, with three changes: records may be copied where they can; two functions are left out that pass a record by value (`GetPublicIP`, `GetBeaconLocationData`); and **every callback record knows its own number**, `steam.valve.LobbyEnter.NUMBER`, which also works as a pattern in `match`. In the draft `steam/real.blood` types these numbers and some sizes by hand (`333 if n == 16`, `1014 =>`). A stand-in written from the same idea would confirm a wrong one, so no number and no size of Valve's is typed by hand: `steam.valve.GameLobbyJoinRequested.NUMBER if n == steam.valve.GameLobbyJoinRequested.size(p) => ..`. The same holds for the stand-in.
16. **A line of the plan passes only if a check stands behind every part of its sentence.** `tools/accept/promises.blood` cuts each sentence into whole pieces, in the plan's own words, with no condition left out (19 pieces for the 11 lines). **One check proves one whole piece alone:** eleven checks that each prove one word of a sentence do not add up to the sentence. So where a piece names several things (four browser matches, twelve things that Steam does, five kinds of trouble) its check is one program that goes through all of them, may start other programs, counts each, and names the counts in its last line. `parts.md` has to say for each of the 19 pieces which part of the work brings its check, or it will be missing at the end.
17. **Nothing below the room loses memory** (measured, `S/reports/churn.md`, code in `W/from/churn`): 4,000 WebSocket visitors and 500 WebRTC players came and went, and the programs stood at 3.3 and 4.1 MB, where they had been after the first hundreds. So line 7 stands or falls with our own code. Chrome allows one page only 500 `RTCPeerConnection` in its life, and a page may send only after its own channel's `onopen`, a moment later than `Host.open` says so.
18. **WebTransport works** (measured, `S/reports/webtransport.md`; code for the durable place in `W/from/webtransport`): a page in Chrome and in Edge joins a server in Blood over it. Take `Host` and `line.js` as they are, do not design them again; somebody is trying to break them now, and what they find goes in as well. For the text: on one shared UDP socket the first byte decides, below 64 WebRTC, 64 to 127 and 192 to 255 QUIC, so **plain UDP has to begin with 128 to 191**; `webtransport` names `tls` itself, so the grant `http` to `tls` in `workspace.blood` goes; at 20 % loss each way the line chokes, so WebTransport never stands alone either: the other lines of a pair go on beside it.

## 19. How each line of the plan is proved

A proposal for `parts.md`. A better proof is welcome, a weaker one is not. The words are those of `tools/accept/promises.blood`; every piece there needs a part that brings its one check. Rows below with the same line number belong to one check where `promises.blood` has them in one piece. Four rules for all of them:

- **A check counts what it claims.** It prints how much really happened (matches played, worlds compared, how often each kind of trouble struck, packets that came over each way) and fails if one of these numbers is too small. A run in which nothing went wrong because nothing happened is a FAIL.
- **Two sides never vouch for each other in one process.** Where a line speaks of programs or browsers, each is a program of its own, and the check compares what each of them wrote down: the witness, sums of the settled world at the same ticks.
- **Ten minutes are ten minutes** on the clock, all ten-minute matches side by side.
- **Every program that a check starts is built by the same run** in its turn `Build`. Nothing lies in the repository ready-made.

| Line | Words | Proof |
|---|---|---|
| 1 | 100,000 random matches; loss, delay, duplicates, ..; 0 differing worlds | one release program on made-up time, all processors, seeds 0 to 99,999. It prints matches, worlds compared, differing worlds, and for each kind of trouble in how many matches it struck. It demands exactly 100,000, 0 differing, and every kind in at least 5,000 matches; and that matches come to an end: nobody whose lines are up stands still for good |
| 1 | at least 12 bugs planted | `tools/accept/bugs.blood`: every part leaves its bugs there |
| 2 | release build, dev build, Chrome, Edge | the known match of the trial, 14074086621384593480, and Floe's own known match, each computed by all four; the four numbers stand in the output |
| 3 | a freeze of at most 0.25 s after a crash and none after a goodbye (one check); never two matches (another) | on made-up time with 120 ms there and back, three players and four, at least 1,000 matches each: the longest time in which the picture of a remaining player stands still, middle value and worst. Next to it, for honesty, how long the room's own word was missing. Two matches: in all runs of line 1, and by the model checker |
| 4 | the whole first sentence | tests by name on `pretend.Steam` through the real `steam.Live` and `steam.Serve`, one or more for each word, for whoever changes something. For the acceptance run one program, a tour: it goes through all twelve on the stand-in with the whole game above them, and says for each how often it happened |
| 5 | the whole sentence, one check | the meeting server as a program; one player opens the room, real Chrome and real Edge get in by the link that the game shows, nothing else. Four matches side by side, each browser twice: everything as usual, and with `RTCPeerConnection` taken away before the page starts. Each side says how many packets came over which way. Halfway through, one page goes behind another tab for 20 seconds and comes back |
| 6 | the whole sentence, one check | four seats: two over the Steam stand-in in one program, one real page over the meeting server, one program over plain UDP. All four play ten minutes with their hands on the keys, and all four witnesses agree |
| 7 | a program of its own; 1,000 matches | `floe.house` started like a customer would, several rooms at once if it can. A second program sends players who come, play and leave, 1,000 matches in all. Memory from outside with `accept.memory_of` after 100, 200, .. 1,000: the last is at most 256 KB above that after 200 |
| 8 | a page in Chrome joins over it | the server program lets a page in over WebTransport while its other ways are switched off, and the page plays for a minute with the same worlds. Edge too, since it works |
| 9 | (one check for this row and the next four) in a window; keyboard | the real window, never shown, with keys posted to it: from the start of the program into a match, walk, dash |
| 9 | gamepad | in the page with a made-up `navigator.getGamepads`; in the window through the smallest seam above XInput |
| 9 | in a browser; touch | real Chrome through its own debugging door: keys, then fingers |
| 9 | alone against bots; with friends | a whole match against bots to its end; two programs of the game that meet by the link, a window and a page |
| 9 | the same code runs with and without Steam (another check) | the same `floe.play` with `steam.Live` on the stand-in and without any Steam, both to the end of a match with the same world |
| 10 | from the README to its own game | at the very end a fresh agent gets the README and the published way to install, nothing else. Its game, its notes and the checksum of the README it read are kept in `games/`. The check builds that game, lets two players meet in it, and fails if the README has changed since |
| 11 | all tests; the linter; licences and the last review | as it stands. "All tests" is `blood test` without any filter, so a test that needs a browser or plays for long carries a tag only to be run alone, never to be left out |

Traps that this has to avoid: two browsers and four programs with full pictures on one PC (paint in the small size); a program that Windows Defender takes away (say so by name instead of "not found"); ports that two checks share (take 0 and tell the number); and the network pages of Windows (127.0.0.1 only).

## 20. From reading the drafts at 5:20 PM

- **A stranger can lock the meeting server's door for everybody** (ways, part 4, its rules): after 50 wrong codes within a second, right ones hear `Busy` too. Ten connections a second are enough to keep all friends of all rooms out for as long as somebody likes. Nobody who has a right code may be turned away because of others. Let a wrong code cost only the one who sent it: the `NO` comes after a second, and the connection ends after five. Then say how long guessing takes with the letters and the length of the code; if that is too short, make the code in the link longer, not the door narrower.
- **The meeting server asks every socket every 2 ms**, up to 4,096 of them: two million calls a second. For a handful that is nothing, for a few hundred it is a whole processor. Ask those that spoke lately every 2 ms and the quiet ones seldom, or all of them with one call (`std.sys.Poll` with no wait: try whether it is quick), and let a test count the calls for 1,000 quiet visitors.
- What I read of the seam, Steam, the stand-in, browsers and UDP holds together, and I found no place where two of them contradict each other. Keep the tables; they are what builders need.

## 21. Linking a Steam game without any file of Valve's works

Tried at 5:25 PM, code in `W/from/link-trial`: `zig dlltool -m i386:x86-64 -d steam_api64.def -l steam_api64.lib` (Zig 0.17.0, already in `.tools`) makes the import library out of a list of names, 480 at the first try. A Blood program linked against it with `/DELAYLOAD:steam_api64.dll` starts without the library and finds that out with `LoadLibraryExA(.., 0x200)`; with a library of our own beside it, both calls arrived. So the "assumed" in part 2 of the ways can go. `steam_api64.def` begins with `LIBRARY "steam_api64.dll"` and `EXPORTS`, then one name in a line.

## 22. From the room's breaker, 5:07 to 5:22 PM, and what the draft makes of it

- *One far player and the numbers.* In the trial a match with one player 333 to 400 ms away changed its room again and again after one goodbye, without anybody seeing it, until all 8,000 numbers were used up (after 54 to 60 minutes). After that no crash could be got over: 0 of 5. The draft counts to 2,097,000 and doubles its patience up to 192 steps. That is probably enough, but nobody has tried it. The room needs a test with these very numbers: 6 players, one at 333 ms, 4 players, one at 400 ms, one goodbye, two minutes: the changes stop, at most a handful of them.
- *Everybody who is missing starts their game again.* In the trial a match that stood still never went on when the missing players came back as new starts of their program: 0 of 60 with two, three and four players. If only the lines had been cut it went on 60 of 60 times. In the draft such a player has a new life and no say, and `GIVE_UP` lets those who hear each other go on after 600 steps. That has to be a test of its own: the host of two starts again within 5 s and is back in the same match, with the same seat, in at most 12 s.
- *A wrong byte in a piece of a world* ended the program in the trial (a sum that overflowed, 1 of 395 matches), because the world ran before its sum was looked at. The draft looks at the sum first. Keep the order, and plant it as a bug.
- *A dishonest host* can still send a world with a right sum and values with which the rules overflow, and then the guest's program ends. Floe has the answer already: its tick begins by bringing every number into its bounds. Say in the part about strangers that this is the rule for every game, put it into the guide and into the small example, and test it for Floe with random worlds.

## 23. A decision: no program splits a match by itself

I read the room's text (parts 0 to 10) at 5:30 PM. It holds together, and I would build it as it stands, with one change, in part 6.8 and wherever it is mentioned (2.3, 4.9, 6.7, `GIVE_UP`, `TURN`).

**What it says now:** machines that hear each other and have been stuck for 600 steps open a new match by themselves. **Why that is wrong:** they cannot know whether the others play on. Two people share a home, two others are elsewhere, and the first home's router restarts for 30 seconds. The half with the holder goes on. The other half opens a second match after 10 seconds, and when the router is back they can never be put together again. Without that rule they would have been back in their seats, in the same match, a second later. And line 3 of the plan says: "There are never two matches." Decision 10 in `docs/DECISIONS.md` says it too, since 5:32 PM in so many words.

**What it shall say:**
1. By itself a machine opens a new match only when it is certain that nobody can go on with the old one: the second case of 6.8, words that are lost for good. And a program without a player begins anew when it hears nobody for 600 steps, as now.
2. In every other case the player decides. After 60 steps the state is `Retrying`; the game says so and offers "Play on without them". That is `leave`.
3. `leave` while stuck does what 6.8 describes under "What" and "Who follows": a new match with the same world and the same chairs, and whoever is stuck too and hears it comes along. So one press is enough for all who are left. `leave` in a match that runs stays what it is: this player alone.
4. `GIVE_UP` stays for the program without a player. `TURN` goes, or stays only where two machines could open one in the same step.

**Tests:** four players, the lines between two and two are cut for 40 s: one half goes on, the other stands still and says `Retrying`, nobody opens a match, and 5 s after the lines are back all four are in the same match with the same world. Four players, a guest crashes and the holder 30 steps later: one press of one of the two who are left, and both play on together within a second. And the count of matches that came out of one is what the check for "never two matches" looks at.

Floe needs the words and the place for it: while the state is `Retrying`, the menu says what is the matter and offers "Play on without them" beside leaving.

## 24. The goodbye is proven, and what the model has to keep

Room, 6.6 and 6.3. Done at 5:45 PM; the code is `W/from/model` (package `agree`, the first model with four acts more: a machine names another one that does not know it yet; its newest packet arrives again later; it leaves and gives its word to somebody; that one takes the word). Old words of its own holder count for a guest also after its yes to the holder's newer number (6.3, rule 8).

- Walked completely: 3 players, 2 numbers, 1 tick, two who leave: 7,722,360 states, nothing goes wrong. With one number and 2 ticks as well, and 4 players, one number, one who leaves.
- 112,000,000 random stories through the same rules, 3 and 4 players, 3 numbers, 3 ticks, one and two who leave: none went wrong.
- Every condition of 6.6 is needed. Each of these planted mistakes makes two halves go on after 5 to 7 acts: the heir takes the word although it knows less; although it has said yes to less; it counts its ticks for the one who left also while `num` is not `state`; whoever left goes on acting.
- The heir's ticks may count for the one who left everywhere, also in `had` of rule 5: the model allows it and holds. If that makes the code simpler, do it.
- What the new room hears from an heir is the heir's packet alone. It does not know what the one who left had. That is why "knows at least as much" stands at the taking and not at the beginning.
- Random stories are worth having beside the walk: 28,000 a second for each program, no memory, and they found all nine planted mistakes, the rarest one once in 100,000 stories. Both belong into the repository next to `net`: the small walk and the stories with every planted mistake as tests, the large ones for the acceptance run (at most 13,000,000 states, 4.5 GB; two large walks at once pushed everybody else out of this PC's memory today).

## 25. WebTransport: what its review changes

A fresh reviewer confirmed that pages in Chrome and Edge join, and found what may not go into the library as it is (`S/reports/webtransport-review.md`, also `W/from/reports/`). **The part `webtransport` is being built already**, on its own branch, because nothing else touches its files: the package `webtransport` (the pure `Host`) and `webtransport/visits` (its tests with real browsers on a real socket). So `parts.md` names it as there and gives it to nobody. `line.js` and `smallest` do not come along: `web.js` is the page's only side. This is its interface; `ways.md`, part 6, has to say the same:

```blood
pub enum Mail {
    /// A page is in. `pass` is what its link had after the `?`.
    Came { who: u64, pass: str }
    Packet { who: u64, data: Vec<u8> }
    /// Their line is gone: they left, or were silent for 8 to 10 s. Everybody who came leaves once, but nothing more is told of whom you dropped.
    Left { who: u64 }
}
pub fn Host.new(entropy: [u8; 32], wall: std.time.Timestamp, word: str, most: u64) -> Host fails { BadHost }
pub fn Host.link(h: Host, place: str) -> str
pub fn is_ours(packet: [u8]) -> bool
pub fn Host.take(mut h: Host, now: std.time.Instant, from: std.sys.SocketAddr, packet: [u8])
pub fn Host.open(h: Host, who: u64) -> bool
pub fn Host.count(h: Host) -> u64
pub fn Host.send(mut h: Host, who: u64, data: [u8]) -> bool
pub fn Host.drop(mut h: Host, who: u64)
pub fn Host.flush(mut h: Host, now: std.time.Instant, mut out: Vec<Packet>)
pub fn Host.wipe(move h: Host)
```

No words travel at the end of a line any more: the room says why. What this asks of `web.wires`, `web.Live` and `web.js`:

1. **`most` is a limit against floods, not the number of players.** Chrome gives up a broken line a second before the server does. So whoever comes back is there while their old line still counts; in a full match they were turned away for good. `web.wires` takes `most: 32`. Only the room says that a match is full.
2. **A pass names a member, and a new line ends the old one.** When a page comes in with a pass of a member whose older WebTransport line still stands, `web.Live` drops the older one at once.
3. **A pass is good for 3 minutes, not 30 s.** After failed tries Chrome itself holds back the next one, by up to 90 s, and nobody is told. So `web.js` lets a try live for 100 s before it gives it up, and REACH goes out when the relayed line opens and then again only 100 s after the last one, while no such line stands. The schedule with 1, 2, 4 .. seconds is for WebRTC only. In between the other lines carry the match.
4. **The certificate runs out while the server runs.** After 12 days nobody got in or back. `web.wires` makes a new `Host` after 10 days as soon as nobody is in over it, and after 11 days in any case: whoever loses the line has the others, and gets REACH with the new link at once. One test with a clock of its own.
5. **At most 1,500 bytes wait for a page**, then `send` says `false`. With 8 KB, 86 old packets went out before the first fresh one after a break of 3 s.
6. `web_reach` takes only a link with 64 hex digits behind the `#`; anything else is a line that is gone. A page that leaves while a try waits does not come in afterwards: `drop` on a line that is not open yet has to end the try. A page that does not look for a while keeps at most the newest of its list (one test each; the reviewer's are in `W/from/webtransport-review`).
7. The page's `Origin` is not looked at: the pass in the link is the key, and it came over the sealed line. Draft 02 wants the server to check it, so say this in the text.

## 26. Everything of Valve's in `steam` is checked against Valve's headers

`run records.main` used to read only `steam/valve/functions.blood`. The functions that open a session stand elsewhere, and no test on the stand-in can see a mistake in them: only a person who starts the game with the real Steam would. The check now reads every `.blood` file under `steam`:

- each `fn .. = "Steam.."`, on one line that begins with four spaces: what it takes and gives back, by the C++ compiler; and its names. The function is called as Valve's symbol ends, each parameter as Valve's name for it ends. So in `steam/session/session.blood`: `init_flat(@ptr mut err_msg)`, `shutdown`, `game_server_init_v2(ip, game_port, query_port, server_mode, version_string, @ptr interface_versions, @ptr mut err_msg)` and `steam_game_server_shutdown`;
- each text that begins with `SteamAPI_`, `SteamGameServer_` or `SteamInternal_`, or is an interface with its version of three digits (`SteamUtils010`): it has to be declared here or stand in Valve's headers. So `NAMES` in `real.blood` and `interfaces()` in `session.blood` cannot be mistyped.

`ways.md` should show these names in its stubs.

## 27. The proof model is done: the package `agree`

It is on the branch `agree` and will be in `main` before the parts are cut. So nobody builds it, and `room.md` 11.5, 11.8 and part D of 12.4 shrink to a pointer:

- `agree/`: `agree.blood` (the rules, without switches for bugs), `walk.blood`, `story.blood`, `fold.blood`, `main.blood`, `agree_tests.blood`.
- `agree.main` takes no arguments. It walks every case of 3, 2, 1, 2 and of 4, 1, 1, 1 and tells ten million stories of 4, 3, 3, 2. Run on 29 December at 6:36 PM, 3 minutes 20 seconds: "never two matches in all 7722360 cases with three players, in all 1776478 with four, and in 10000000 random stories: the match moved in 4050754, with the word of somebody who had left in 1491588".
- Tests: "agree: every case of a small match", "agree: a thousand stories, in many of which the match moves", "agree: whoever names itself is still bound by an older yes".
- `tools/accept/agree.blood` has its checks and nine planted bugs. So `room_checks()` holds nothing about the model, and `room_bugs()` none of its bugs.

## 28. The room and the ways lie in the repository and are being built

On 29 December the lead put the writers' stubs into `main`: at 6:42 PM `net` for the room, at 6:56 PM everything for the ways (packages `steam`, `steam.session`, `steam.first`, `web`, `web.page`, `web.wires`, `udp`, `meeting`, `meeting.server`, `house`, `trial`, `trial.page`, `trial.program`, `pretend`, and `ways` for tests over more than one way). `docs/spec/room.md` and `docs/spec/ways.md` are in `main` as their writers left them. `game.md` follows.

These parts are being built from them now, each by a builder, a reviewer and a fixer: `room-base` and `room-core` with the random matches (parts A, B, C and E of 12.4 in `room.md`), `webtransport`, `lines` (net.Lines, keys, shelf, the made-up town), `meeting`, `web`, `udp`, `standin` (the made-up Steam) and `steam`. Later come `wires`, `page` with `trial`, `house`, and the game. Each fixer reads what has changed in `docs/spec` since its builder began and brings the code to it.

What that means for the critics and the editor:

- The files in `main` are the truth for the code. The joint workspace takes them from there as they are when the editor begins, and carries no older copies back. Whatever of the game is new comes from its writer's stubs.
- A change that a critic asks for goes into the text, in its place, and into `parts.md` as one line under "changed since the builders began": which part of which text, what was there, what is there now, and why. Not into the code.
- The rules of part 6 in `room.md` were proven and played. Whoever wants to change one of them needs a story that breaks it, not a taste.
- The interfaces that several parts share (`net/ways.blood`, `net/why.blood`, `net/below.blood`, `web/pipes.blood`, `steam/client.blood`, `udp/socket.blood`, `webtransport/host.blood`, and what `room.md` calls the public interface) are what everybody builds on from now on. A change there costs every part. It needs a reason that a player would feel.
- `parts.md` cuts only what is left: `wires`, `page` with `trial`, `house`, the game with its programs, the tour, the matches with real browsers, the server's thousand matches, the mixed match, the guide. For each: files, exact names of the tests, the piece of the plan that it proves, and what it has to wait for.

29. **What a check has to say, it says word for word.** A second reviewer got `PASS` for "does not grow over 1,000 matches" out of a program that had played ten, and `PASS` for a page that had only been built. Since then (`tools/accept` in `main`):
- `.Ends` carries words that the last line has to hold, for example `.Ends("20000 matches cut in two")`. They are words that the program writes only when all of it is done, with the number that the plan asks for. Without them the check fails, whatever it ended with. So the last line of each program of an acceptance check is part of its interface: the text of the specification, the words in `tools/accept/*.blood` and the program say the same.
- A build proves nothing: `page(line, name, args)` has no pieces any more, and a check whose turn is `.Build` counts for none.
- `accept.clean.main` names every file of Blood's that belongs to no member of the workspace. `tools/refused` is such a folder on purpose; it gets its exception when it comes.
- `lint --dead accept` is a check: a file of checks or of planted bugs that is in no list is named.
- `records.main` names every number and every record of Valve's outside of the generated files. Who needs another one adds it to the lists in `tools/steam/gen.ts`.
- The three code blocks of the specification that show such files (`room.md` 11.8, `game.md` 7.7, and what `ways.md` says in part 9) take the new form.

30. **What the game's writer asks of the others.** Two of these are settled in `room.md` already (the statuses of a player who is alone on a server without a player, 2.1; `accept.known.main` has only the room's own known match, 11.8). The rest is for the editor to compare, text against text, and to bring into line where they differ:
- Room: `leave` while the line is down begins a new match with the same world and seats, and others who hear it come along; in a running match it concerns this player alone. A join that fails leaves the present match as it is. Players and status change at once with an order. `Player.host`, `admit`, `Out(why)`, each cue once, smooth numbers, `sure()`, a goodbye that hands the room over, a covered page that gives the room away, and an empty server that begins again with a new world. The page test with 1,000 things belongs to `net/lab/page.blood`.
- Ways: the last line of the tour is the one in `game.md` 7.4; `ways.md`, "The tour", still describes one line for each of the twelve words. `udp.Live(4433, "127.0.0.1")` listens on this PC only and shows its link soon after it opens; a second program that finds the port taken can still join others. The doors are called "Steam", "Link" and "Address", each with a sentence in `state`. `steam.session.leave()` opens no session unless Steam started the program or a person said yes to `--steam`. The meeting server hands out index.html, page.js, web.js and the .wasm, knows `--port 0` and `--keep`, and prints its address first; exactly one part builds `out/meeting.exe`, the one that has `meeting`. `web.js` has `lines({ memory, soon })`, a page says goodbye on `pagehide`, and a page takes clock, chance and shelf from `web.page.Browser`.
- Stand-ins: `Habits { window: pretend.NEVER }` and `valve.windows`, `trial.Counted` and `trial.counted`, and `house`, as in `main`.
- The guide's test of two players uses real UDP on 127.0.0.1 and real time, because that is what a newcomer's program does. That is right.

31. **What the first two finished parts found** (reports in `W/reports`, W = `C:/Users/Stephen/AppData/Local/blood-net`; read them, they are short). In the texts already: `room.md` 3.1, 3.4, 3.7, 6.3 (point 0), 6.6, 7.2 ("Two hands, one order"), 8.1, 8.3, 8.4, 9.6, six tests at the end of the table in 11.2, 11.3, 11.6, 11.7, 11.8, 12.1; `ways.md`: handshakes at once, and what `who` says about a number that is gone. Left for the editor:
- `ways.md`, part 6, "What was measured" is from the trial. `build-webtransport.md`, "Measured" and "What differs from the specification", has the numbers of the finished host: take those.
- The 40 tests and 24 planted bugs that the builder of the ground added stand in the files (`net/*_tests.blood`, `tools/accept/room.blood`). `room.md` 11.2 and 11.4 need one sentence that says so, not the lists.
- `room.md` 11.10, "`blood build` takes what `blood check` takes": seen here. Eight tests passed the check and could not be built.
- A program without a player is the best home only if it may not be stopped at any moment (6.5, point 3): the code had it wrong, the text has it right.

32. **What `findings-author.md` and `findings-reality.md` found is accepted, every point as it stands there.** The lead has read both files completely. Nothing of it has to be weighed again; what is left is to write it down where it belongs, and to look whether the rest still agrees with it.
- In the texts already: for `room.md` findings 1, 2 (the paragraph behind `Player`), 4, 5, 7 (1.9), 9, 11 to 16 and 18 to 24 of the author's critic, and 11, 15, 18 and 20 of the other one; for `ways.md` findings 10, 11, 19 of the author's critic, and 1 to 4, 6, 8, 14, 16, 18, 19 and 21 of the other one, with their tests, the six roots and the new questions in part 11.
- `Room.leave` always means out and alone. `Room.play_on` is new and is "Play on without them". `Setup.asks`, `Room.wish` and `Why.about` are gone. `house.keep` has a second argument, `app: u32 = 0`.
- Left for the editor: everything in `game.md`, `DECISIONS.md` and the guide. That is findings 1 (`goes`, its test and its planted bug go; the menu's two rows call `leave` and `play_on`; the guide takes Enter), 2 (`host` in the pad, 29 bits, "first at the table"), 3, 5 to 8, 13, 15 (the guide's table), 16 and 17 (`screen/touch.blood`, written by the critic: `S/work/spec/critic-author/blood-net/screen/touch.blood`), 22 to 24 of the author's critic with parts 4 and 5 of that file, and 4, 5, 7 to 13, 17, 22 and 23 of the other one. The known match of Floe gets another number by `host`; its builder computes it.
- The table "What could not be checked, and how a person finds out" of `findings-reality.md` goes into the open questions of `ways.md` (part 11) and `game.md` (10.2), as far as it is not there yet. After that both files can go.
