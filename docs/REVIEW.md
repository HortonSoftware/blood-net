# The last review

Eight reviewers who had never seen this repository. Two looked at one area each in full, at the commit `0734917`, each in a clone of their own. What they found was mended or written down. Then two others, with those reports at hand and clones of their own, looked at everything that had changed from there to `0bfd629`. They found nothing serious, and some sentences that were not quite true. The next commit, `e049f16`, was to put those right. Two more checked each of its lines against the code, without running anything, and found that it broke a test and that some of the new sentences still said too much. The commit that stands below mends that. None of these changes touches a rule of the match or of a way to other players. The last two checked it in the same manner and said whether the verdict still holds. After that the lead ran the tests that these last two commits touch, and they pass. They call these four rounds the fifth to the eighth look, because there had been others before. The reports and clones that they name lie outside of this repository. What they all found is written down here as they left it. A finding is serious if a player is hurt by it: a match ends or splits, worlds differ, somebody gets in or is kept out who should not be, a program ends, memory grows, something private gets out, or a line of `PLAN.md` is not true.

Then the repository moved to Blood 0.0.30, and its programs for Windows got the TLS of AWS-LC. Two more reviewers, each in a clone of their own, looked at everything that has changed since `565410a`, one at each area: first up to `e0ae811`, then at what was mended after that, up to the commit that stands below. They found nothing serious. Their reports stand first under each heading, and below them what was found up to `565410a`. Three people who had never seen the library made a game from the README and the guide meanwhile, one after the other. What the first two had to guess was mended; the game of the third, who had the texts as they are now, lies in `games/stranger`.

After a whole acceptance run on `0fd03cd`, in which three checks failed because one line of the check of the stranger's game no longer built, two more reviewers looked at the repair, one for each area. They found nothing serious. The three checks were run again and hold; the rest of the run was not repeated.

Beside these looks, long runs of random matches and drawn evenings with other numbers than those of the acceptance run have shown this. None of it is serious by the measure above, and it is left as it is:

- 60,000 random matches from number 2,500,000 on: 448,420,478 worlds compared, and none differs. Three stories were judged wrong, and go the same way at `0734917`. In 2508244 somebody who was sent out and has asked to come back reads "removed" a second time instead of "Nobody answered.": a friend whose lines were dead answers an old packet of theirs, and closes the line with that reason two seconds later (`net/desk.blood`, `Core.forget`). In 2538012 the referee of the lab is wrong by one tick: it takes a press for used up that still waits for the next tick, as part 7.2 of `docs/spec/room.md` says. 2547858 is known: whoever is sent out by a server that begins again and crashes before they hear of it stands still until they press.
- 30,000 random matches with a server in each: 263,981,448 worlds compared, and none differs. Two stories were judged wrong: 26419 goes on only after ten quiet seconds more, and 20364 is an error of the referee.
- Calm evenings in which an address leads to one machine only, and at least half of four to six players lose their game at once and come back at different doors: 12 of 180 were not whole again by themselves. In seven one person reads "Nobody answered." and is in after one more press on Join. In four the match stands still, because it waits for somebody who was given their chair again and never came for it (`net/stuck.blood`, `Core.renew`): "Play on without them" brings all of them into one new match. In one, one person stays behind in the old match, and is with the others after Leave and Join.

Nobody has looked to the end at what a player could do to others with a changed copy of the game. A reviewer who had begun with it was stopped by the safety filter of the model that does these reviews, and it was not tried again.

## The room: who holds the match, who is in it, and what everybody agrees on

Commit: b637bbc80877e2098315eafc7c5e01b9a15f80d6
Serious findings open: 0

From the side of the room this can go to players. Since `565410a` no rule of the match has changed, and neither has what a packet holds. What did change is the TLS between a program for Windows and the meeting server. It still checks the certificate, the name and the same eight roots. For this area the commits after `e0ae811` bring only texts, tests, planted bugs and one more look by the referee. What is left is small, and it is written down where it belongs: a few milliseconds, a guess about a root, and a package that only a comment keeps away from the machine.

**From `57818da` to `b637bbc`: read and tried.** Another reviewer, in this area. Apart from this text, one line has changed, in `tools/accept/stranger.blood`: Blood 0.0.30 refused it, so three checks of the acceptance run failed on `0fd03cd`. It now keeps a copy of a file's name instead of a borrowed one, and computes the same. Nothing of the library, a game or a packet has changed. `.\b check` passes for all 18 packages with a program in them. Small, and left: `tools/steam/gen/main.blood` is the one program that no check builds. It is needed only when Valve brings out a new SDK, and it builds today.

**From `565410a` to `e0ae811`: read**

- The whole difference in `net`, `udp`, `web`, `webtransport`, `meeting`, `house`, `steam`, `vendor/p256`, `vendor/rtc`, `trial/program`, `package.lock`, `workspace.blood` and every `package.blood`. In `steam`, `vendor/rtc`, `ways` and `agree` nothing has changed.
- Whole: `web/wires/road.blood`, `web/wires/wires.blood`, `web/wires/ask.blood`, `meeting/server/sockets.blood`, `trial/program/tls_tests.blood`.
- In part: `floe/whole/main.blood`, `web/wires/wires_tests.blood`, `vendor/p256/ecdsa.blood`, `docs/spec/ways.md`, `THIRD_PARTY.md`, `tools/accept/wires.blood`.
- In Blood 0.0.30:
  - whole: `tls.io` (`stream.blood`)
  - in part: `tls.awslc` (its package, README, the client's side of `live.blood`, and the parts of `tls_shim.c` that set up a call and add roots), how `tls` reads roots and certificates, and `DetachedConn` in `http`
  - only the changed lines: the handshake of `tls` between 0.0.26 and 0.0.30
- The difference between the tags `v0.4.0` and `v0.4.1` of `bquic`.

**From `565410a` to `e0ae811`: tried**

- Every run was one named test, on `e0ae811`. My own tests stood in a second copy, which is gone again.
- **Certificates and names:** they are still checked. "a game and a server speak TLS by AWS-LC, and only with a certificate for that name from a root that the game trusts, on 127.0.0.1" passes: a strange root gives `UnknownIssuer`, a wrong name `NameMismatch`. AWS-LC is told to demand a certificate and a matching name, at the date of the PC, and it reads no list of roots of its own.
- **The eight roots:** the texts in `ask.blood` have not changed. "the roots are those of their makers" passes.
- **AWS-LC refuses a call altogether if it cannot read one single root.** So I gave it the roots one by one: all that Blood takes from this PC, and the 117 that it takes from Mozilla's list. It took each of them, and the 117 together.
- **Who has which TLS:**
  - `floe.pc`, `floe.house`, `stars_friends` and `trial.program` bring AWS-LC.
  - `tls.Unaudited` stands only in tests and in `floe.whole`, the program that tests.
  - `tls.Disabled` stands only in `tools/browser/inside.blood`, for the line to a browser on the same PC.
  - Nothing falls back to either by itself. A program that names no TLS does not build.
- **A handshake that cannot begin:** `client_manual` closes the socket itself. `rest.next` takes one address off the list each time, so it cannot loop. My own test with `tls.Disabled`: the game is told "down" once, the server reads not one word and sees the socket end.
- "an address that takes the call and then fails is like one that says nothing on 127.0.0.1" and "a certificate that nobody vouches for is refused on 127.0.0.1" pass. The planted mistake in `tools/accept/wires.blood` still fits one place only, the older of the two equal lines.
- **`vendor/p256/ecdsa.blood`, by reading:** the changed line computes the same and only hides more from the optimizer. The secret is wiped on every way out: after a bad key of the other side in `p256_shared_into` and again in `p256_shared`, and the bytes in between after a good one. The comparison of `ecdsa.blood` with `tls` of 0.0.30 shows only what was left out and the names.
- **`bquic` 0.4.1:** "the same code" is true. All three content hashes in `package.lock` are those of 0.4.0, and under `pkg/bquic` nothing differs between the tags. But it now runs on the `tls` of Blood 0.0.30, whose handshake did change. By its own words and the changed lines, it offers other ends the same as before.
- **`@sealed`:** it only keeps other packages from making these values themselves. No field has changed.
- **`Fd.virtual`:** it stands only in tests.
- **`into_fd` (`meeting/server/sockets.blood:68`):** it fails only for a connection without a socket of its own. The meeting server makes none. Such a one would be closed before the hall knows of it.
- **Worlds and packets:** in `net` only the four marks and no other line changed, and in `floe` and `stars` no rule. The number of the known match is the old one.

**From `565410a` to `e0ae811`: not read, or could not be tried**

- Not run: the full suite, the builds, the known match, the long matches and the acceptance run. That Blood 0.0.30 computes the same worlds from the same rules, only those can show.
- The code of AWS-LC itself, the server's side of `tls.awslc`, and the ready-made archive: I did not compare it with its source.
- No call to a real meeting server, over the internet or behind a tunnel, and no root of a company or a virus scanner.
- The sentence in `docs/spec/ways.md:1348` that fifteen tests of `web.wires` pass with AWS-LC at both ends: not repeated, and no test in the repository does it.
- The pages over WebTransport and the lines over WebRTC were not run.
- The evenings, the other texts, the licences word for word and the tools belong to the other area.

**From `565410a` to `e0ae811`: found**

- `web/wires/road.blood:45` (small): no test reached the new line for a handshake that cannot begin. With `.None` in its place the other addresses of the name are no longer tried, and no test noticed. *Mended in `d20e208`: a test with two addresses, and a planted bug that it finds.*
- `web/wires/road.blood:43` (small): AWS-LC reads every root anew for each call, in the turn of the game. With 117 roots one beginning took 5 ms in a test build, and the copying in my test is part of that. A frame has 16.7 ms. With a long list of roots a picture may come late when the game calls the meeting server. I saw no such late picture; that is a guess. *Left as it is; since `044b7a5` it stands in `docs/spec/ways.md`.*
- `web/wires/road.blood:45` together with `tls.awslc` (small, a guess): if a PC trusts one root that Blood reads and AWS-LC does not, no call to the meeting server begins there. The player only sees that the server cannot be reached. Before, each root counted for itself. I found no such root: Blood is strict about what it takes, and every root that I tried went through. *Left as it is; since `044b7a5` it stands in `docs/spec/ways.md`.*
- `THIRD_PARTY.md:14` (small): it says that Blood fetches AWS-LC from `https://github.com/anomalyco/awslc`. The package of `tls.awslc` names `https://anoma.ly/release/awslc/files/...` and compares the SHA-256. Somebody whose network lets only GitHub through follows the sentence, and their first build fails. *Mended in `9676f52`.*
- `screen/package.blood:2` (small): `caps: []` is gone. Inside this workspace, leaving it out means that everything is allowed. The comment above still says "No machine in here", and until now the compiler held that. Whoever adds a file or a clock to `screen` now hears nothing of it. Today nothing there does so. The commit says why it was taken out: a game from the guide was refused otherwise. *Left as it is; since `044b7a5` the comment says that Blood does not hold the package to it, and why.*

**From `e0ae811` to `191ad21`: read**

- The whole difference, 8 files. In `docs/blood.md` and `docs/spec/checks.md` I only read the new sentences; they belong to the other area.
- `docs/spec/room.md` 5.6, the end of rule 4 in 6.3, and the new paragraphs in 11.3 and 11.4.
- `net/desk.blood`, `net/core.blood` and `net/agree.blood` where a world is compared, taken over or forgotten.
- The messages of the commits to which the new paragraphs refer.

**From `e0ae811` to `191ad21`: tried**

- "referee: a world that differs once although nobody has spoiled it" passes. Without the new line of the referee it fails, as the planted bug says.
- "where TLS cannot begin, every address is tried and let go, and then the call is down, on 127.0.0.1" passes. With `.None` in place of `rest.next(now)` it fails: the second address is not tried.
- The new row in 11.3 is true. At the first difference the guest takes the room's world and `trouble()` stays empty (`net/desk.blood:734` to `:744`). The referee looks after each step at the two fields in which the guest notes it. In a match in which a world was spoiled on purpose it does not judge this, as with `trouble()`.
- "as in 6.3, rule 4" is true: the second lock that is kept on purpose stands there.
- The five wrong matches among 100,000 and the one among 60,000 new ones stand in the message of `fdaa73d`.
- The 25 of 2,708 stand in the message of `ee2c831`, with both reasons.
- The 21 stand in the message of `17912fa`.

**From `e0ae811` to `191ad21`: not read, or could not be tried**

- I found no record in the repository of the four holes that were found an hour after 100,000 clean matches, of the evenings that opened every shut door again, of the number 1,549, or of the shorter condition that mended "Leave" only. Nothing that I read contradicts them.
- The 12,000 matches and the 3,000 cut in two, which the message of `da441a1` names, were not played again.

**From `e0ae811` to `191ad21`: found**

- `docs/spec/room.md`, 11.4, "So it was with eight of those 21" (small): the message of `17912fa`, which mended these 21, says ten: "ten by another test that already did, the others by sharper or new scenes". One of the two numbers is wrong. Nobody builds anything on it. *Mended in `9676f52`: ten.*

**From `191ad21` to `044b7a5`: read**

- The whole difference, 8 files, all of it texts and comments. No line of code has changed.
- Checked: `THIRD_PARTY.md`, `docs/spec/ways.md`, `docs/spec/room.md` and `screen/package.blood`. The other four belong to the other area; I only saw them go by.

**From `191ad21` to `044b7a5`: tried**

- No test was run, because no code has changed.
- `THIRD_PARTY.md:9` is true. Against the commit that it names, `ecdsa.blood` differs only in the line with `black_box` and its comment.
- The new point about AWS-LC and the roots in `docs/spec/ways.md` says what I read and measured.
- "32 of 32" in `docs/spec/room.md` fits `tools/refused/messages.txt`, which holds 32 such lines.

**From `191ad21` to `044b7a5`: not read, or could not be tried**

- The reason in the comment of `screen/package.blood`, that `caps: []` or `.Clock` would stand in the way of other projects: I did not try either.

**From `191ad21` to `044b7a5`: found**

- Nothing.

**From `044b7a5` to `57818da`: read**

- That nothing changed in `net`, `web`, `udp`, `webtransport`, `meeting`, `house`, `steam`, `vendor`, `trial`, `package.lock`, `workspace.blood` and every `package.blood`.
- The new sentences in `docs/first-game.md` and `docs/going-on.md` about `host`, `smooth`, the empty seat and fractions, and beside them `docs/spec/room.md` (the calls of a room, 5.8, 8.2, 8.3, 9.3), `net/desk.blood` where the next host is chosen, and `net/world.blood` where a number goes part of its way.

**From `044b7a5` to `57818da`: tried**

- By reading only; no test was run.
- `host`: true. When whoever opened the match has left, the lowest seat that is here gets it. The guide does not say that the same happens after a minute with their line down; 5.8 does.
- `smooth`: true. N itself is still a movement and anything longer a jump, in the number's own unit. Ten to fifteen times the way of one tick is the advice of 8.2, and 40 for a runner that goes at most 4 keeps to it.
- Fractions: the twelve million results and the six functions are those of 9.3.

**From `044b7a5` to `57818da`: not read, or could not be tried**

- The new game in `games/stranger`, its notes, the tools and the other new sentences belong to the other area.

**From `044b7a5` to `57818da`: found**

- Nothing.

### Up to `565410a`

The verdict of the sixth look, which the seventh took over, still holds at this commit: from the side of the room this can go to players, and nothing serious is known to be open. This commit changes only comments and texts there, no rule; what is left costs a press or some seconds and stands in the lists of what is known, and two new sentences still say slightly too much about coming back by link. The runs behind this are those of the sixth look: this time everything was only read.

**The last commit, since `e049f16`: read**

- the whole difference from e049f16 to 565410a, 5 files
- reports look7-room.md, look7-evenings.md and look6-room.md
- net/list.blood
- net/desk.blood, in part: knocked to plays_elsewhere, the way to another match (lines 785 to 880), does, send_out, empties
- udp/live.blood, in part: dial, take_show, refusal, knows_well, belongs
- web/live.blood, in part: dial, keeps_room, keeps, ticket, told, refused, speaks
- meeting/hall.blood, in part: enter, goes_for, keeper
- steam/live.blood, lines 500 to 620, and docs/spec/ways.md from 575 to 640
- docs/spec/room.md 5.1 and 5.3 and docs/spec/ways.md around lines 1166 and 1428, for what stands beside the changed sentences

**The last commit, since `e049f16`: tried**

- Each changed sentence of the part held against the code by reading: all true but for the two small findings
- A chair that somebody else has by now: List.sit writes over who had it, chair_of finds nothing, a shut door gives Closed, as the new comment says
- A plain address: Desk.refusal lets in only who is in the sign or at a place that this player dialled, and Desk.dial asks nobody while the old line still lives, as 5.3 says
- Steam: a shut door makes the lobby private and leaves it joinable, and the room decides, so a seat is found again there
- "3 of 8" compared with the report of the sixth look: the same number
- The comments of admit and kick in net/room.blood compared with their copies in docs/spec/room.md: the same, word for word
- Searched all files for the old words: no test and no planted mistake in tools/accept relies on them
- Searched guides, README, DECISIONS and the specification for sentences that say the opposite: only room.md:1326 against ways.md:1166, which is the first finding
- The changed lines in net/ are comments only, so no rule can have broken

**The last commit, since `e049f16`: not read, or could not be tried**

- Nothing was built, run or tested: the PC was being measured
- The rest of net/desk.blood, udp/live.blood, web/live.blood, meeting/hall.blood, steam/live.blood, room.md and ways.md
- net/agree.blood, net/stuck.blood and net/lines.blood, and the tests, were only searched
- The changes in docs/spec/ways.md, the second one in DECISIONS.md and the number 153 in pretend/steam_tests.blood are the other area: seen, not checked
- Whether one round of single presses always brings four friends together: the text does not say so, and I did not check it

**The last commit, since `e049f16`: found, not serious, and left as it is**

- `docs/spec/room.md:1326` (small): "Whoever still has it gets it over any way" is not true by link after another match. The meeting server goes by the ticket alone (meeting/hall.blood, goes_for), and a program keeps only the last one (web/live.blood:448). docs/spec/ways.md:1166, to which the sentence points, says it right. Ben plays by link and the door is shut. His phone throws the page away without a goodbye, so his seat waits for him. He opens Cy's link, plays there, and opens the first link again. He reads "This match lets nobody in.", although the seat is still his, until the host opens the door.
- `net/room.blood:161 (the same in docs/spec/room.md:529, and docs/spec/room.md:1326)` (small): "A page remembers only the last match that it was in" holds just as well for a game on a PC that came by link: it runs the same code (web/live.blood:1). Somebody who builds a game only for the PC takes this for a matter of browsers. Their player leaves a match that they had joined by link, looks into another one, and finds the first one shut. The comment does say not to build on coming back, so little is lost.

**The commit before it, `e049f16`: the verdict**

From the side of the room this can go to players: what the sixth look found still holds at this commit, and nothing serious is open. No rule of the room has changed since then, only comments and texts, and they are true now but for two small gaps, one about who a shut door keeps out and one about how long to wait between presses. What is left costs a player one more press or some seconds.

**The commit before it: read**

- The whole difference from 0bfd629 to e049f16, 6 files
- The reports look6-room.md and look6-evenings.md
- net/stuck.blood
- Around every changed line: net/room.blood 150 to 206, docs/spec/room.md (1.6, the table of states, 5.1, 5.7, 6.2, 6.8 "What it costs"), docs/DECISIONS.md "Known, and left as it is"
- In part: net/agree.blood, lines 85 to 225 and 318 to 640 (last words, who has left, inherit, begin)
- In part: net/desk.blood (knocking, holds_back, travel, hopes_for, leaving, hand_over, is_asked, sign) and the fields past and parted in net/core.blood
- In part: Desk.open, dial and refusal in udp/live.blood; keeps and ticket in web/live.blood; enter and goes_for in meeting/hall.blood

**The commit before it: tried**

- Nothing was run: everything is by reading and searching. The numbers in the new sentences are those of the sixth look.
- Code: in net/ only comments have changed. The one line of code in the commit is in steam/look.blood, which is not my part.
- Planted mistakes and tests: none in tools/accept has the old words of the changed comments, and none of the tests does.
- admit and kick: Desk.refusal gives Closed at Nobody to whoever is not on the sign, so the plain address is an exception, but not the only one (finding 1). The comment of admit and its copy in room.md are the same.
- A press on the own link (room.md:1257): true. is_asked asks for no way at all, and such a way lasts 120 steps. The same way at the holder keeps the room from moving too; part 6.5, to which the sentence points, says that the holder's own way does so.
- Why that way ends (room.md:1257, desk.blood:804): all three cases are true. holds_back lets in at once whoever names this match, a guest's list sets `seated`, and begin sets it for everybody, but only when a machine becomes the room.
- Four or more who press at once (room.md:1277, DECISIONS.md:64): true. Guests never answer a knock, and hopes_for counts them for 30 knocks. What is missing is how long to wait (finding 2).
- One packet of last words (room.md:1930): true. has_left and leavers want two packets, words_left takes any, so the word is neither inherited nor free.
- The table of states and the table of fields (room.md:705, :1479, :1481): true by has_ended, Ended, Past.parted and the two places that set `parted`. "Nothing" is how it is when the program starts.

**The commit before it: not read, or could not be tried**

- The rest of docs/spec/room.md, net/core.blood, net/lines.blood, net/desk.blood, udp/live.blood, web/live.blood and meeting/hall.blood
- net/agree.blood lines 1 to 84 and 226 to 317
- The tests in net/lab were only searched, and PLAN.md and docs/first-game.md only searched for a few words
- No test, build, planted mistake or evening was run, so what the sixth look measured was not measured again
- How long the line of somebody who was removed stands at a plain address: I did not find out
- The texts for the evenings area (docs/spec/ways.md, steam/look.blood, the two other new lines of DECISIONS.md) were read but not checked against the code

**The commit before it: found, and what became of it**

- `net/room.blood:161 (the same words in docs/spec/room.md:529; also docs/spec/room.md:565 and :1362)` (small): The new sentence names one exception at a shut door, the plain address. There is a second one: in a page, whoever has been in another match since is kept out too, because a page keeps only one ticket. docs/spec/ways.md:1166 says so, and now these texts say the opposite. And at a plain address whoever was removed is not kept out at once. A game shuts its door when the match begins. A friend in a page leaves, looks into somebody else's match and opens the first link again: "This match lets nobody in." The author has read that this happens at plain addresses only. Or the host removes somebody who came by address: five seconds later they press Join and are back (in two evenings that the last reviewer played, out/eve-3.txt and out/eve-7.txt in build/look6-evenings), although the text says that the shut door keeps them out. `ban` does hold. *Mended: the comment says now that nobody should build a game on it, and names all three cases. The specification says it where the rule stands (docs/spec/room.md, 5.3).*
- `docs/DECISIONS.md:64 (and docs/spec/room.md:1277)` (small): "Then one after the other has to press, not all at once again" does not say how long to wait. The report from which it comes measured that presses one to three seconds apart still left one of four friends alone in 3 of 8. It worked when the others did nothing for three seconds. Four friends in a call press one after the other, a second apart. They have done what the list says, and one of them can still end alone and read "Nobody answered.", because whoever is still on the way makes the others wait (`holds_back` and `hopes_for`, net/desk.blood:242 and 869). *Mended: both places say now that each has to wait until the one before is in.*

**What had changed from `0734917` to `0bfd629`: the verdict**

From the side of the room this can go to players. The serious point of the fifth look is mended and shown with whole programs (whoever left while their network was away is in again 3.5 seconds after the first press), every mend of a rule has a test that fails without it, and I found nothing serious that the changes broke. What is left costs a press or some seconds; the one thing worth putting right before is the sentence about friends who all press Join at once, because with four of them nobody gets to anybody until they press one after the other.

**These changes: read**

- The whole difference 073491765fada6af25605426df2cfd8a27ac0256..30816171b46836f5514ba3dba7f1478ed8525ce5 for net, ways, docs/spec/room.md, docs/DECISIONS.md and tools/accept
- The whole difference 30816171b46836f5514ba3dba7f1478ed8525ce5..0bfd6290aa77c64e76b1e17ba505f00b21659872 (one more case in net/lab/match_tests.blood, tools/accept/judge.blood, judge_tests.blood, bugs.blood, tools.blood, docs/spec/checks.md): it changes no rule of the room, nothing to object to
- BUILDING.md, PLAN.md, docs/DECISIONS.md, NEEDS-STEPHEN.md, lead/TODO.md, docs/going-on.md, reports/look5-room.md
- docs/spec/room.md
- net/core.blood, desk.blood, stuck.blood, agree.blood, pick.blood, term.blood, list.blood, packet.blood, busy.blood, numbers.blood, room.blood
- agree/alone.blood (the model of who may open a new match), net/lab/lab.blood, ways/evening_tests.blood
- The scenes and mends that the previous reviewer left

**These changes: tried**

- All runs were on 30816171b46836f5514ba3dba7f1478ed8525ce5, single named tests and scenes of my own; I did not run the full suite
- Finding 1 of the fifth look (serious), mended. Its mend taken out in four parts, each noticed: "home: the room comes to the door of whoever left while nothing got through" (two parts), "home: the room comes only to the door to which somebody wants who has a line to everybody", "home: whoever has a chair and still knocks is asked for too"
- The same with whole programs over the real UDP lines in made-up time: in again 3.5 s after the first press, with Leave or Play on, with a line to B or without one, and at each of 8 moments
- Finding 2, mended. Taken out, noticed by "again: whoever left while nothing got through comes back, and nobody has to press anything"
- Finding 3, mended. Two parts taken out, both noticed by "away: whoever presses on the link of their own match keeps nobody out"
- Finding 4 (evenings that no test played), mended by the drawn evenings, half of the cut-off ones with plain addresses: read, nothing to take out
- Finding 5, mended. Taken out, noticed by "door: the holder's player gets their chair at a second machine also while somebody else is leaving"
- Finding 6 (shut door), mended in net/room.blood, the specification and a test, but for the old comments named in my last finding
- A reason that stays on the screen: taken out, noticed by "door: a reason stays on the screen for as long as its program runs, and not while it sleeps"
- Rule 1 (Core.renew): two planted mistakes, noticed by "again: whoever went on in a newer room and is back says who else may go on there" and "again: whoever stood in a newer number may know of somebody who plays on"; read against the model, which had it that way before: safe as far as I can see
- Rule 2 (Core.travel): two planted mistakes, both noticed by "away: whoever asks for the place where they are already lets newcomers in"; harmless but for one more press
- Rule 3 (Knock.there, Core.is_asked): right; a machine that comes by itself counts as wanted there too; what is left is my third finding
- 172 drawn evenings of my own in the lab and 158 over the real lines (games closed properly, all pressing at once, other links than A's, bans, hidden pages, two homes with only the server between them, pairs that never get a line): worlds never differed and in the end all were in one match, but for the evening with the same dice. 24 in the lab took longer than my limit; I looked into 16 of them, one is my second finding
- Four friends meet over the real lines with each set of pairs that have no direct line, 256 meetings: all in
- A match that came apart, and everybody presses on the link, real lines: two friends 20 of 20 together, three friends 20 of 20, four friends 5 of 20
- A page is closed and 0, 1, 2 or 3 of its last words get through: only exactly 1, and only from the one who holds the match, leaves the two apart; the same with the mend that I tried and took out again: together each time
- Somebody presses on their own link while a friend stands at a guest's plain address, at seven paces: in, but not when they press every two seconds or faster
- Somebody taps the link once more on their phone: 7 variants, all together

**These changes: not read, or could not be tried**

- Nothing was run on 0bfd6290aa77c64e76b1e17ba505f00b21659872 itself, because the PC was paused: its new test case is only read. Its rules are byte for byte those of 30816171b46836f5514ba3dba7f1478ed8525ce5, on which everything was run
- The link tapped once more on a phone, when the old tab says goodbye late or never: about 230 variants not played, the pause ended that run. By reading I expect no trouble. In my clone: bash ./b test --exact -k "look6: somebody taps the link once more on their phone" --seeds 2:238
- Eight lab evenings that took longer than my limit (56, 98, 103, 141, 143, 149, 159, 168) I did not look into one by one; they ended well
- The mend that I tried for the second finding was not tried with long random matches or the model, the other mends not at all
- That four friends who press all at once again fail again is read, not run
- Evenings over Steam's lines
- Not read whole: net/lab/storm.blood, referee.blood, tale.blood, match_tests.blood, udp/live.blood, and net/lines.blood and net/ways.blood, which are not of my area
- Of the model only agree/alone.blood was read, and the model checker was not run
- tools/accept/stuck.blood and tools/accept/desk.blood, which the task names, do not exist
- No full suite, no acceptance run, no long random runs: the lead's

**These changes: found, and what became of it**

- `docs/DECISIONS.md:64` (worth fixing): The list of known things says that three friends who press Join on each other can end in two matches. With four or five it is much worse than that sounds: whoever is on the way waits for everybody at that link who may still let them in, also for guests, who never answer, so all wait for all until the knocks are used up. The same sentence stands in docs/spec/room.md:1276; the rule is holds_back, net/desk.blood:242. Four play, the network of two of them is away, everybody presses "Play on without them", and the network is back: three matches at one link (A with B, C, D). If all press Join within 0.75 s nobody gets to anybody, 12 of 12 with the real lines (one set of friends, other moments); C and D read "Nobody answered." after about 10 s. When the two halves pressed one to three seconds apart, one of the four stayed alone in 3 of 8. In the lab, four or five friends in two matches at one link: 6 of 6 not together when they press in the same step, 3 of 6 within a second, 2 of 6 within 3.3 s. With the real lines two and three friends got together each time (20 of 20 each, three after up to 15 s). If C and D press first and A and B do nothing for three seconds, all four are together by then. By reading, the rule for friends who stand at one link is the one from before these changes. *Mended: both places say now that with four or more one after the other has to press. The rule is as it was.*
- `net/stuck.blood:381` (small): One packet of somebody's last words is not believed, two are (has_left, net/agree.blood:330). But words_left counts the word as given away after one. So whoever stays neither has the word nor may open a new match. Two friends. The one who holds the match closes the game; of its three last packets exactly one arrives, and the line's own goodbye does not. The friend reads "The line is down. Trying to get back in ..." and stays there. The other one comes back, presses Join and reads "Nobody answered.", until the friend presses "Play on without them". If none arrives they are together 105 steps after the return, with two or more after 5 to 27. On one line that loses 5 of 100 packets I reckon one such end in about 3,000. It was there before these changes, and the list "What it costs" (docs/spec/room.md:1921) does not have it. *Left: it costs one press on "Play on without them", and a better count of last words would be a new rule. It stands in the list of what costs a press (docs/spec/room.md, 6.8) now.*
- `net/desk.blood:1266` (small): docs/spec/room.md:1256 says of a press on the link of the own match that nobody has to wait for it. But is_asked, and hand_over in line 1246, still ask for no way at all, so such a press still keeps somebody out at a guest's plain address. C comes to the plain address of B, and the room is at A. Without a press C is in after 3.4 s. If B opens the own link every three seconds it takes 5.4 s. If B does it every two seconds or more often, C reads "Nobody answered." Every four seconds or slower does no harm. *Left: it takes somebody who presses on the link of their own match every two seconds while a friend waits at their plain address. The specification says so now.*
- `ways/evening_tests.blood:68` (small): In the drawn evenings each friend draws one of 1,000 numbers for their dice, so two of them can be the same person: the same key and the same start. With four people and seed 92 A and D draw the same number (also seeds 793, 825 and 903 below 1,000). D never gets in, and a long run of these evenings fails for no reason. The 16 evenings of the suite are not hit. No player is touched by it. *Left: none of the evenings that the suite plays is hit, and no player.*
- `docs/spec/room.md:1256` (small): The reason given for why the way to the own place ends when somebody sits down is not always true, here and in the comment at net/desk.blood:804: "They had to wait those 60 steps, so whoever else is there has had time to let this player in." Nobody waits if the one who pressed is a guest, because the holder answers at once, or if the newcomer names this match. And when this machine becomes the room meanwhile, begin (net/agree.blood:572) sets seated for everybody, so the way ends although nobody sat down. Somebody presses Join on their own link to get to the other match at that place, and in that second a third friend sits down here or this machine becomes the room: the press ends without a word, and they have to press again. *Mended: the specification and the comment say now when nobody has waited, and that a new room ends such a way as well.*
- `docs/spec/room.md:529` (small): Four places of the specification still say it the old way. The comments of admit (529) and kick (553) lack what net/room.blood:160 and 199 say now: whoever was here comes back through a shut door too, and only ban keeps them out. Lines 704 and 1478 know only people who started the game again, not those who left while nothing got through, and parted is missing in 1479. Whoever builds a game by the specification believes that kick and a shut door keep somebody out, and the one who was sent out is back after one press. *Mended: both comments and the three tables are as in the code again.*

**The full look at `0734917`: the verdict**

In 824 drawn evenings no match split unless people on both sides pressed 'Play on without them', and nobody stood still for good. One thing should be mended before friends who join each other by plain address get this: whoever presses Leave or 'Play on without them' while their network is away can be shut out for the rest of the evening with 'Nobody answered.', until they start the game again; the change is small and worked when I tried it. The rest costs some seconds or one press, but the referee of the random matches cannot see any of these evenings and should learn to.

**The full look: read**

- BUILDING.md, PLAN.md, docs/DECISIONS.md, NEEDS-STEPHEN.md
- docs/spec/room.md from the first line to the last
- net: numbers, bits, term, list, package, parcel, pick, cue, why, packet, ways, agree, core, stuck, desk, busy, shelf, room, below, picture, pad, world; also lines, which is not my area but on which my rules lean
- net/lab: lab, scene, toy, storm, referee
- The whole difference 35f88ca..0734917 for net, net/lab, agree/alone.blood, who_may in agree/agree.blood and the documents
- The difference 17912fa..0734917 for net/agree, net/core, net/stuck and the beginning of net/desk; the other files as they stand now
- reports/look4-room.md

**The full look: tried**

- Finding 1 with whole programs (real room, real lines, real UDP way, made-up network), C pressing Leave or Play on, B able to call C or not: four of four variants, every press 'Nobody answered.'; one long evening: 19 presses between second 70 and 430, all in vain; two lab scenes the same
- What still helps in finding 1: a new start of the game (in after 3.5 s), the address of whoever holds the room (0.16 s), the others coming over to C (1 s each)
- Finding 1 with mend_K.diff: in at the first press everywhere (3.2 to 3.5 s), five named door tests pass
- Finding 2 with the real lines and the meeting server: two friends, either one's network away, either one leaves: only the one who opened the match stays out, for the full two minutes; the same in the lab; of six things to press only those of the other one, or a new invitation, help
- Finding 2 with mend_L.diff: together 2 to 4 s after the press, ten named tests pass, drawn evenings 9 and 258 heal, 4 and 13 (three people) do not
- Finding 3 in the lab and with the real lines, as a page, as a PC and moment by moment: 11 to 48 s instead of 2.3 s; with the mend 2.3 s, three named tests pass
- 640 drawn evenings in the lab (seeds 0-199, 1000-1199, 5000-5119, 5200-5319, the last with an early form of the first mend): 5 ended apart, all after 'Play on without them' on both sides, which is known; in 131 somebody pressed
- 184 drawn evenings of the real room over the real lines and the real meeting server (seeds 1-24, 100-259): none apart, nobody standing still at the end, 4 with a press that should not have been needed (finding 2)
- Whoever has a seat comes by a guest's address over bad lines: with up to 15 % loss 20 of 20 in within 265 steps, with 30 % 19 of 20
- A game that falls over and comes back by a guest's address, with whole programs, at eight different moments: always in after 3.5 s
- I did not run the full suite, a whole test file, a full build, the long random matches, the planted mistakes, the model or the acceptance run

**The full look: not read, or could not be tried**

- The difference since 17912fa for the rest of desk and for busy, list, packet, room, shelf and lab as a difference (I read these files as they stand now)
- net/lab/tale, main, known and measure, and most of the existing tests
- The model in agree apart from its newest change; docs/spec/ways.md only where I searched in it
- Findings 2 and 3 over Steam, not even over its stand-in; nothing on real networks or on several PCs
- Mend 2 against the model, and none of the mends against the long random matches; why the two drawn evenings with three people still need a press with mend 2
- State of my clone build/look5-room: two helper functions at the end of net/room.blood and one line in net/lab/lab.blood are changed for my scenes; all other files of the repository are as they were, nothing is committed

**The full look: found, and what became of it**

- `net/desk.blood:1253 (is_asked); the same words in docs/spec/room.md:1275` (serious): A guest at whom somebody knocks fetches the room only for somebody who has no chair in this match. Whoever left while their network was away was heard by nobody, so their chair is still on everybody's list, and for just them the room never comes to a guest's door. Three friends play by A's plain address. A's PC once stood still for a second, so B holds the room by now. C's network is away for 20 seconds; C presses 'Leave' or 'Play on without them', both of which the menu offers there. The network is back and C presses Join on A's address, the only one that C knows: 'Nobody answered.' 19 presses between second 70 and second 430 all ended like that, while A and B played on and kept C's seat. What still helps: C starts the game again (in after 3.5 s), C gets the address of whoever holds the room by now (nothing on the screen says who that is), or A and B give up their match and come over to C. It breaks 5.3 (room.md:1321), net/room.blood:160 and DECISIONS.md:62. Not hit: two players, Steam, the meeting server, a program without a player. It was so at 35f88ca already. *Mended: the room comes to the door of everybody who has had their chair for three seconds and still knocks. Two friends of whom one has left unheard are in one match again after one press on Join.*
- `net/stuck.blood:306 (renew), with net/desk.blood:264 (comes_back) and net/stuck.blood:206 (knock)` (worth fixing): A match that stands still opens anew without a press only when somebody who is out of it for certain has started the game again. A program that has left and runs on is out just as certainly and has noted it, but never hands that note on, so somebody has to press. Partly written down as a price (room.md:1755, DECISIONS.md:67 and 68: 'Where nobody can know that'), but here somebody does know it. Two friends play. The network of either one is away for 20 seconds, and in that time the one who opened the match presses 'Leave'. The network is back, they press Join on the link: 'Nobody answered.', eight times in two minutes, while the other one sits before 'The line is down' with a whole line. Nothing that the one who came back presses helps; it ends when the other one presses 'Play on without them'. Had they started the game again instead, the two would be together after 2 to 4 s. In 184 drawn evenings with the real lines it came four times, twice with three people. *Mended: a program keeps the note that it wrote with its last words as long as it runs and says it with every knock, so a match that stands still opens anew by itself when they are back. So it does now when the one who is back had gone on under a newer number before their game fell over.*
- `net/stuck.blood:291 (renew), with net/desk.blood:161 (unreached)` (worth fixing): Nobody opens a new match while they are on a way, and that also holds for the way that begins with Join on the link of one's own match and ends with nothing. net/room.blood:177 promises: 'For the match they are already in, nothing happens.' Two friends play. Kim opened the match, her game falls over, she starts it again and presses Join. Sam reads 'The line is down' and has opened the link of that same match once more. Without his press she is in after 2.3 s. With one press of his in the last 0.8 s before her first knock she reads 'Nobody answered.' after 11 s and is in after 17.8 s; if he presses every second it takes 48 s. In the lab, over ways that do not notice the end of a program, a press every two to ten seconds kept her out, and she played alone. In Floe it takes a link that is opened or pasted, because its menu shows no Join while the line is down. *Mended: a way to the place of this very match keeps nobody waiting any more, does not hinder a new match, and is over as soon as somebody comes in.*
- `net/lab/referee.blood:353 (lets_in, above all line 360) and 1111 (finish); net/lab/storm.blood:556-563` (worth fixing): The referee cannot see any of these three evenings. `lets_in` passes over everybody who still has a chair in the match and looks only at the room's own door, `finish` never asks whether friends with whole lines are in one match again, and a press on 'Play on' counts as ordinary, needed or not. In the random matches no pair is without a line for longer than 120 steps, nobody joins by a guest's address with a line to that guest alone, and nobody presses the link of their own match. Any number of random matches can pass while C is kept out, B presses for nothing and Kim reads 'Nobody answered.' Drawn evenings with the real room, the real lines and the real meeting server met the second and the third finding within the first 24. *Mended: evenings like these are drawn by chance now, in two tests of their own, ways/evening_tests.blood with the real lines and the real meeting server, and net/lab/stuck_tests.blood on the made-up network. The random matches themselves are as they were.*
- `net/desk.blood:255 (comes_back)` (small): When the player of the machine with the room comes from a second PC, the room notes that it has moved for that knock, also when it only asks everybody again under its own name because somebody has just gone. The next knock of the same visit is then refused for nothing. Within a second after somebody has left (15 of 60 moments tried) or was sent out (25 of 60) that player presses Join at their second PC, reads 'You joined from another place.' and stays out. In a calm match 0 of 60. Another press on Join works. *Mended: the room notes that it has moved only when somebody else has really taken it.*
- `net/desk.blood:210 (knocked) with 270 (chair_of)` (small): `chair_of` also finds a chair that is free by now, so whoever has left or was sent out comes in again through a shut door. net/room.blood:160 promises that only to those who have a seat, and room.md:564 says 'Whoever shuts their door has it shut.' The host sends somebody out and shuts the door. That one presses Join once, half a second, seven seconds or a minute later, and is in again. Only a ban keeps them out, and the comments of `kick` and `admit` do not say so. Floe never shuts its door, other games may. *Mended: the comments and the specification now say that only a ban keeps out whoever has been in the match before.*

## Whole evenings over all ways, and the texts for people

Commit: b637bbc80877e2098315eafc7c5e01b9a15f80d6
Serious findings open: 0

The verdict: from this side it can go to players and to people who build with the library. Somebody who follows both guides word for word gets a game that builds with Blood 0.0.30. That holds inside this repository and in one of their own, with AWS-LC and all ways in it. No test that was compared lost what it proved. The notice of AWS-LC is complete for what a game passes on. The sentences that were no longer true are mended. The stranger's game is made with exactly these two texts, and its test fails when the two do not meet or see different things.

The guides were followed, and the small packages tried, at `e0ae811`. The five commits up to `191ad21` change texts, tests, the referee of the random matches and two planted bugs, and nothing that goes into a game. The two after that, up to `044b7a5`, change texts and one comment. The three up to `99cc983` change the first guide, the tests of the small game and the check of the stranger's notes. `97d0c79` changes sentences in the two guides. `57818da` brings the new game of a stranger, and nothing else. All were read, and the verdict holds.

**From `57818da` to `b637bbc`: read and tried.** Another reviewer, in this area. The check of the stranger's game builds again and says yes to the game that is here. In copies it said no to a changed README, to a wrong digit in a checksum, to a game in which the second player never joins, and to the guide's game under another name. Small, and left: `tools/accept/stranger.blood:18` also counts the lines of the test, and a repeated line each time, so the guide's game with 31 more lines in its test passes as somebody's own. The game that is here has 103 lines of its own without its test. Two sentences in this text were mended.

**Read**

- The difference from 565410a to e0ae811 for `floe`, `games`, `screen`, `house`, `trial/program`, `tools`, `b`, `b.cmd`, `workspace.blood`, `README.md`, `THIRD_PARTY.md`, `PLAN.md`, `NEEDS-STEPHEN.md` and everything in `docs`
- The whole difference from e0ae811 to 191ad21, eight files, and the messages of the older commits that the new sentences tell of
- The difference from 191ad21 to 044b7a5 for all but the new paragraph on roots in `docs/spec/ways.md`, which is the other area
- The whole difference from 044b7a5 to 99cc983, and `docs/first-game.md` once more from beginning to end
- The difference from 99cc983 to 97d0c79, seven places in the two guides. By reading, all of it is true: the runner goes 2 or 4 a tick, `docs/spec/room.md` 8.2 and 2102 say the same about `smooth` and fractions, and the new link leads to its heading
- In full: `docs/blood.md`, `docs/going-on.md`, `tools/setup.ps1`, `b`, `b.cmd`, `tools/accept/clean.blood` and its tests, `tools/accept/stranger.blood`, `tools/refused/rules.blood`
- The difference from 97d0c79 to 57818da: the stranger's game, its tests, its program and its notes, all in full
- In part: `docs/spec/checks.md`, `docs/spec/game.md`, `docs/spec/room.md` and `docs/spec/ways.md`, where they speak of Blood, TLS, notices or what is refused
- Blood 0.0.30: the package `tls.awslc`, the description of `std.test.wait_until`, parts of its texts for users, the headings of its notices
- AWS-LC 5.19.0: its licence file, its `NOTICE`, the licences of three parts in it, and the description of the ready-made libraries that Blood fetches

**Tried**

- The first guide, its code taken out of the text by a program, in a repository of its own with the `workspace.blood` that the guide shows. Both packages pass `check`, "two players meet, and both see the same" passes, `mine.exe` builds.
- The second guide in another such repository, with the members, the grant and the `package.lock` as it says. The program with all ways and the server made by the table both build, with the `tls.awslc` lines. The page was only checked with `check`, and passes.
- The two programs name no DLL of Microsoft's C++ runtime, which a bare Windows lacks.
- About 50 tiny packages for doubtful entries of `docs/blood.md`: steps in layers, threads, `fork`, `?` and `defer`, `try`, `??`, lists that carry a mark, closures, C functions that are not named, and the table of what is not there. All entries tried hold but for one, below.
- "one refused mistake is gone": `any` over things with a mark is taken now, and nothing is lost by it, because it only looks. `messages.txt` has 32 messages.
- `Nobody` holds the same five layers that each test named before, in the same place. "a friend who accepts the invitation is in the match" passes.
- `std.test.wait_until` looks once more after its last sleep. It stops after ten seconds by the clock. The old loop counted 1,000 looks, which on a busy PC was longer. The comment says ten seconds, so this is right. "two players meet, and both see the same" of `games/stars` passes.
- `clean.blood`: the two tests of the notices and of the website pass. By reading, each of the three new planted mistakes breaks the test that is named for it. Files that must not be given away are still looked for in `website/`. `docs/spec/checks.md` says plainly that authors, members and later changes are not looked at there, and that nobody reads its list of licences.
- The text of AWS-LC in `THIRD_PARTY.md`, compared line by line with the file at v5.19.0. Nothing is changed. What is missing are the parts for its own tests, the Apache and MIT texts, and the text of MIT-0, which asks for no notice. `NOTICE` has only a name and a line that stand here too.
- What somebody passes on with a game: the list under "Giving it away" in `docs/going-on.md` covers it. The ready-made package also holds Argon2, but it is not linked in.
- The checksum of Blood 0.0.30 is the one that its release names.
- The old `.tools` folder, by reading: the new version has another name for its `env` file, so the set-up runs, fetches Blood, keeps Zig and the three stand-ins, and adds `tar.exe`.
- `docs/spec/checks.md`, the tests of another package: true. Players in `ways/web_tests` give up after ten seconds. The test that knocked for longer was mended 13 commits after that came in. The fifth key in the first look at Steam changed 135 messages to 153 in `pretend/steam_tests`.
- `docs/spec/checks.md`, the words in `MARKS`: true. The tables of planted bugs are read like every other file, and the row says `MARKS[2]`.
- `docs/spec/room.md` 11.3, the new row of the referee: true. The code notes every world that differed, also the first one, of which the player hears nothing (5.6).
- `docs/spec/room.md` 11.3 and 11.4: the five wrong matches and the one more, the 21 bugs and the 25 of 2,708 stand in the messages of older commits. The second lock stands in 6.3, rule 4.
- `docs/blood.md`, a file called `tests.blood`: Blood's own guide to packages names it as a test file. That a build leaves it out was not tried again.
- Three tests pass at 191ad21: "referee: a world that differs once although nobody has spoiled it", "storm: a random match goes on when it can, and all worlds are right" with its eight matches, and "where TLS cannot begin, every address is tried and let go, and then the call is down, on 127.0.0.1".
- By reading: the two planted bugs that are new since e0ae811 each fit one place only, and each breaks the test that is named for it.

- The changes up to `044b7a5`, with Blood 0.0.30 and small packages. A `World` of a number and a plain list without a mark is refused, with the line it passes, and with the line beside runners that have one it passes too. `.\b check games/mine` says ok in under four seconds, also when another game beside it has a mistake. "When Blood says no" has fourteen rows.
- Who gets which seat, by reading: the lowest free one for somebody new, and whoever leaves keeps the number of theirs. That agrees with `docs/spec/room.md`, 1298 and 517.
- The address in `README.md` answers, and the page has what the sentence says: four copies in one match, a crash of the host, a worse network.

- The changes up to `99cc983`, with small packages. A function of one's own that pushes cues, the test that compares them, `!(seats[i] is .Empty)`, `.Bomb { size: _ }` and `sqrt`, `sin`, `cos`, `atan2` of `std.f32` all work as the guide writes them.
- "rules: no world and no press ends a tick" passes in `games/stars`. In a copy whose rules go below zero for an `.Away` seat it fails, and so it does in a copy that does not put the places into their bounds. So it still finds what it found, and a broken line as well, also in a game for two.
- "the notes of a stranger name the texts that the game was made with, and no others" passes. By reading, each of the three new planted mistakes breaks it. Whoever puts the new checksums in and says nothing about it still passes: no program can see that.

- The stranger's game, "Lantern". The two checksums in its notes are those of `README.md` and `docs/first-game.md` at this commit. "two players meet, and both see the same" passes. It fails in a copy in which the second player never joins, and in a copy in which one of the two paints the discs one dot further right. The light in the blue bar comes only from the second player's walk to the lantern, not from a clock.
- The rules of that game, by reading: every number goes into its bounds first. Whoever comes or goes begins a new round, and that stands above each early `return`, so nobody inherits anything. "who leaves takes the round along, and who is away stops it" and "rules: no world and no press ends a tick" pass.
- Its notes, as far as the code and the texts can show it: true. What its author saw while working was not seen again.

**Not read, or could not be tried**

- The set-up itself was not run, neither afresh nor over an old `.tools` folder
- No full suite, no whole package of tests, no acceptance run, no planted mistakes, no `accept.refused.main`: the lead's
- No window, no page in a browser, no meeting server, no Steam, no other PC. The programs from the guides were built, not started
- The page of the second guide was not built for the browser, and its first line, `floe.tools.main -- page`, was not run
- The pieces of code in part 7 of the first guide were not tried again, nor most rows of "When Blood says no"
- In `docs/blood.md` not tried again: most of the parts about tests, pages and Windows, the bits of a NaN, issue 4424, and `net.play` inside `house.hold`
- The other tests of `floe/whole` were compared, not run. `tools/browser` was only read
- "1.7 MB larger" and "an hour and a half" for the acceptance run were not measured
- No long random matches were played with the new line of the referee
- Not found in the history, so neither confirmed nor denied: the four holes an hour after 100,000 clean matches, the 1,549 bugs of the room, the evenings that opened every shut door before the end, and the shorter condition that missed "Play on without them"
- The ways, the meeting server and the code in `vendor` are the other area

**Found**

- `docs/first-game.md:111` (small, new in `9676f52`): "who opened the match is the one with `host`" does not hold for the whole evening. Once the opener has left, or was away for a minute, the lowest seat that is here has it (`net/desk.blood:576`, `Core.next_host`). Kim opens a match and leaves, and Robin, who joined, has `host` from then on. A game that shows "opened by" shows the wrong name; one that asks who may decide is right. *Mended in `8bd4b2d`.*
- `docs/first-game.md:108` (small, new in `df47422`): "40 is the longest way in one tick" reads as if one should write how far a thing goes in a tick. But the same number is also the limit up to which a wrong guess is put right smoothly, and `docs/spec/room.md`, 8.2, asks for ten to fifteen times the way of one tick. Whoever writes `smooth: 3` for a thing that goes 3 a tick sees it jump with every larger correction. *Mended in `97d0c79`.*
- `docs/first-game.md:429` (small, new in `df47422`): the functions for fractions stand between "a fraction has a dot" and "Everything else is turned by hand", which now seems to speak of them. Nothing here says that rules may use them, or that `std.num.clamp` lets a number through that is none. `docs/going-on.md:130` says both. *Mended in `97d0c79`.*
- `docs/first-game.md`, part 7, "An end" and "A press that happens once" (small, older): `tick` is to do nothing else during a pause, and to return at once while somebody is `.Away`. But a seat may be `.Empty` for one tick only. If one player goes and another comes meanwhile, the rules never see it, and the new one gets what the last one left. Found by reading, not played. *Mended in `97d0c79`.*
- `docs/first-game.md:297` (small): The table "When Blood says no" still has `w.runners.any({ r => r.points > 3 })` with the message "a cell view argument that is not a place cannot be expanded yet". Blood 0.0.30 takes that line: put into the `tick` of the guide's game, it passes `check`. `docs/blood.md:76` says so too, so the two texts contradict each other. Whoever reads the guide writes a loop that they do not need. `docs/spec/game.md:1033` counts the rows, "Fifteen", and has to follow. *Mended in `9676f52`.*
- `docs/spec/room.md:2133` (small): The same message stands in the table of 9.6 as one that an author reads. It is no longer in `tools/refused/messages.txt`. *Mended in `9676f52`.*
- `docs/spec/room.md:2569` (small): "33 of 33". It is 32 of 32 now, as `docs/spec/checks.md` and `tools/accept/room.blood` say. Line 2066 has the old number as well. *Mended in `9676f52`.*
- `docs/spec/room.md`, 11.4, "So it was with eight of those 21" (small): the message of the commit that mended them, `17912fa`, says that ten were found by another test that already did so. One of the two numbers is wrong. Nobody builds on it. *Mended in `9676f52`.*
- `docs/spec/game.md:543` (small): "In a test of the package `window` itself Blood refuses the bundle, 'unsupported construct: provide' *(measured)*". With 0.0.30 a test in `window` that provides `Windows` compiles and passes. The text at the top says that it is written for 0.0.30. *Mended in `9676f52`.*
- `docs/blood.md:77` (small): "The same for a slice that is walked through: `let rest = line[at..].clone()`". A slice of numbers and one of texts can both be walked through without it. The copy does no harm. *Mended in `9676f52`.*
- `THIRD_PARTY.md:14` (small): AWS-LC is said to be fetched from github.com/anomalyco/awslc. The package of Blood names another address, `https://anoma.ly/release/awslc/files/`. The SHA-256 is that of the file in the release on GitHub, so it is the same file. Somebody whose network lets only GitHub through does not find out from this why the first build fails. *Mended in `9676f52`.*
- `THIRD_PARTY.md:259` (small): The list of what is left out does not name the text of MIT-0. No licence is broken by that. *Mended in `9676f52`.*
- `docs/spec/game.md:1107` (small): The list of others' work in `floe.exe` and the other programs lacks AWS-LC. `THIRD_PARTY.md` has it, so what goes out with a game is right. *Mended in `9676f52`.*
- `games/stranger/NOTES.md:5` (small for players, but it stops the acceptance run): `README.md` and `docs/first-game.md` have changed, and the checksums in the notes are those of the old texts. `accept.stranger.main` ends with "is not the one that games/stranger was made with". Once these two texts stand still, somebody new has to go by them. *Settled in `57818da`, with a new game by somebody new. The check itself did not build with Blood 0.0.30 until `b637bbc`.*
- `docs/first-game.md`, the first test and part 5 (small, older, left as it is): "both see the same" can pass while somebody still moves, because any picture that both have shown counts. The stranger's notes tell of it: the test had passed, and the two last pictures that `keep` wrote differed by one dot. The worlds were not different. The guide does not say that this can be. The stranger's own test also waits until both show the same, without the light at the top, in twenty looks in a row.
- `docs/first-game.md`, "Blood in short" (small, older, left as it is): a number takes the type that is wanted where it stands, but not that of the other branch of an `if`. The stranger's notes tell of it. The table in part 6 has the message and the way out.

### Up to `565410a`

From this side Floe can go to players: nothing that hurts them is known, and one small sentence in the specification is open. This commit changes only texts, comments and one number in a test, so what the sixth look found by playing whole evenings still holds; I have not played them again. The test that the commit before had broken has the right number now by my own count, but it has not been run yet, and until it has passed, "all tests pass" in PLAN.md is not proven for this commit.

**The last commit, since `e049f16`: read**

- the whole difference e049f16..565410a, 5 files
- reports look7-room.md, look7-evenings.md, look6-evenings.md
- steam/look.blood
- meeting/hall.blood
- the three tests "standin: the first look at Steam .." in pretend/steam_tests.blood, with their helpers

**The last commit, since `e049f16`: tried**

- Counted the messages of the first look by hand from the stand-in: 4 at the start, 59 for the 20 lobbies, 5 for each of the first 18 lobbies, together 153. With four keys the same count gives the old 135. So the new number is right by reading; the test was not run
- The other lines of that test and the other two tests of the first look do not depend on the number of keys
- ways.md:915 has the same 153, and no other file has the old 135
- ways.md:1172: true of Hall.ticket, Hall.enter, Hall.throw_out, Desk.told and Desk.may_stay. The test "whoever was banned meets nobody of that match at the old link" does not contradict it, because there the others open the new link
- DECISIONS.md:72: true. It names only whoever was banned; a friend who was away at the ban can be there too, which ways.md says
- DECISIONS.md:64: agrees with what the sixth look at the room measured; the rule in the code was not checked
- The comments of admit and kick in net/room.blood: the reasons about the page's ticket and the plain address are true of the code, and that a chair goes to the next one is taken over from the last report. The copies in room.md are the same, letter for letter
- Searched for sentences that say the opposite: none found about the ways but the one finding. One test name in net/lab/door_tests.blood says "only a ban", and it speaks of the room alone, where it is true
- Planted mistakes: none in tools/accept has the old words or touches a changed line; the five for steam/look.blood stand on unchanged lines

**The last commit, since `e049f16`: not read, or could not be tried**

- Nothing was built, run or played: no test, no evening, no browser, no Steam. The number 153 and the finding are read, not run
- Read in part only: pretend/steam.blood (not the part on lines), web/live.blood (to line 930 of 961), udp/live.blood (lines 120 to 470), net/lines.blood, steam/live.blood, ways.md, room.md, DECISIONS.md, going-on.md, PLAN.md, and single tests in ways/web_tests.blood, meeting/hall_tests.blood and net/lab/door_tests.blood
- The sentences in room.md about the room itself were read, but not checked against net/desk.blood and net/list.blood
- Everything else in the repository. What the verdict says of whole evenings is taken over from the sixth look, which played them on 3081617

**The last commit, since `e049f16`: found, not serious, and left as it is**

- `docs/spec/room.md:1326` (small): "Whoever still has it gets it over any way" is not true at a shut door if the match knows that person only from another way. At `Nobody` the address way lets in only whose key stands in the list of the match (udp/live.blood:371, `Desk.refusal`), and of somebody who came over Steam alone the match knows only the number of Steam's. That the seat is found over any way stood there before; this commit makes a sentence of its own out of it. A game without a meeting server shuts its door for the match. Kim plays over Steam, her game falls over, and Steam is gone with it. She starts the game without Steam and types the host's address. She reads "This match lets nobody in." while her seat is kept for her. Floe never shuts its door, so only authors of other games and their players meet this. The comment of `admit`, by which people build, is right here: "as a rule, but do not build on that".

**The commit before it, `e049f16`: the verdict**

Not finished at this commit: by reading, the fifth key in the first look at Steam breaks one test, so "All tests pass" in PLAN.md is not true until its expected number is changed from 135 to 153 and that test has been run. No rule of the game or of a way to other players has changed since the sixth look, so its result still holds for players: Floe can go to them from this side, and nothing that hurts them is known. That result is taken over from its evenings, which were not played again; what is left besides the test are three sentences that promise too much, one of them to people who build their own game.

**The commit before it: read**

- the whole difference from 0bfd629 to e049f16, 6 files
- the two reports look6-evenings.md and look6-room.md
- PLAN.md and docs/DECISIONS.md
- meeting/hall.blood
- udp/live.blood
- steam/look.blood, and the three tests "standin: the first look at Steam .." in pretend/steam_tests.blood

**The commit before it: tried**

- Nothing was run: the PC was being measured, so everything here comes from reading and searching.
- Messages of the first look counted by hand from the stand-in: 135 with four keys, as the test says, and 153 with five. The test at this commit still says 135.
- History of that count: the first version of the test said 63, which is the same sum without the messages for the keys.
- Five keys of a lobby: steam/live.blood:539 writes these five, ways.md:821 says five too, and the search reads `seek` at line 1086. True.
- A new plain address after a match with an old ban (DECISIONS.md:71, ways.md:1430), against Desk.open in udp/live.blood: true.
- `Nobody` also refuses whoever had a seat and has left (ways.md:1428), against Desk.refusal and Desk.knows_well: true.
- The old link in the very page that plays (ways.md:1166), against Desk.ticket, Hall.enter and the test in ways/web_tests.blood: true.
- An older code is not at home in the room (ways.md:1172), against Desk.may_stay and Desk.told: true. The sentence on tickets before it is not true for everybody (fourth finding).
- The comments of `admit` and `kick`, against Core.knocked, List.chair_of and List.sit: there are more exceptions than the one named (second finding).
- The comments of `admit` and `kick` in net/room.blood and their copies in room.md: the same words.
- Planted mistakes in tools/accept: none relies on a line that has changed. The five for steam/look.blood name other lines, and the two tests that find them do not count messages.

**The commit before it: not read, or could not be tried**

- No test, no evening, no browser and no Steam was run. That the test fails is worked out by reading.
- Read only in part: web/live.blood (to line 760 of 961), steam/live.blood (lobby, door, search), pretend/steam.blood, net/desk.blood, net/list.blood, net/lines.blood, and ways.md and room.md around the changed places.
- The changes in room.md on the room itself and the comment in net/desk.blood are read, but not checked against the code. That is the other area.
- The sentence on four friends who press Join at once (DECISIONS.md:64) was compared only with room.md and the report on the room, not with the rule in the code.
- How long the line stays after a `kick` comes from room.md and the run in the sixth look, not from the code.
- The evenings of the sixth look were not played again. What the verdict says of them is taken over from that report.

**The commit before it: found, and what became of it**

- `steam/look.blood:95` (serious): The fifth key breaks the test "standin: the first look at Steam passes here, and leaves nothing behind" (pretend/steam_tests.blood:2094). It compares the whole output with "135 messages". The stand-in sends one message for every key that is written, and the test was not changed. Whoever runs the tests or `b run accept.main` on this commit gets a failure, so "All tests pass" (PLAN.md, line 11 of "Done means") is not true. By reading, the count is 4 at the start, 59 for the 20 lobbies, and the keys of the first 18 lobbies. With four keys that is 4 + 59 + 72 = 135, exactly what stands there. With five it is 4 + 59 + 90 = 153. No player notices anything, and the program for the real Steam itself is right. *Mended: the test and the example in docs/spec/ways.md say 153.*
- `net/room.blood:161` (worth fixing): "Whoever has or had a seat always finds back to it, also through a shut door ... One exception: at a plain address" is not true: there are two more exceptions. On every way, somebody else may have sat down in that chair since. By link, whoever was in somebody else's match meanwhile has only the ticket of that one (ways.md:1166 says so). The same words stand in docs/spec/room.md:529 and, in substance, :565. Bob leaves in the lobby, Cy comes in and gets Bob's chair, because a newcomer gets the lowest free one and a chair keeps only its last owner (net/list.blood:66). Then the game shuts its door for the match. Bob presses Join and reads "This match lets nobody in.", also with other seats free, until the host opens the door. Whoever builds a game by this comment tells players that they can always come back. *Mended: the comment says now that nobody should build a game on it, and names all three cases.*
- `docs/spec/room.md:1362` (small): At a plain address whoever was removed does come back at first. Here, in room.md:529 and :565 and in net/room.blood:161 it says that `Nobody` keeps them out there. But the line stays for up to 16 seconds after a `kick`, and a `dial` to an address with a line on which something still comes asks nobody (udp/live.blood:178). The sixth look had run that: back after five seconds. The door is shut, and the host removes somebody who came by address. They press Join at once and are back in the match. Only after the old line has ended are they refused. *Mended: docs/spec/room.md, 5.3, says now that this holds once their line has ended.*
- `docs/spec/ways.md:1172` (small): "Once everybody has gone the tickets are good only with the room's last code" is not true for everybody. A ticket is good with the code that the room had when it was given. Whoever was not there at the ban, and whoever was banned, still has one for the old code, and it makes a room anew under the old link (meeting/hall.blood:155 and :158). docs/DECISIONS.md:72 has the same gap. Everybody has closed the page after a ban. The one who was banned loads theirs anew and opens the old link first, and three seconds later waits there with an open door. A friend who then taps the old link in the chat does not sit alone, as the text says, but lands in the match of the one who was banned. It is a new match in which nobody is banned, and the code was like that before. *Mended: docs/spec/ways.md and the list of known limits say now whom one may meet there.*

**What had changed from `0734917` to `0bfd629`: the verdict**

What the last report said still holds: Floe can go to players from this side, and nothing serious is open. Seven of its eight findings are mended, and wherever the mend is code, its test fails without it; one small one was forgotten. New is one promise to the authors of other games that is not true by plain address, which half a sentence or one line of code puts right; all of this was seen on stand-ins, not with the real Steam, a real browser or a phone.

**These changes: read**

- BUILDING.md, PLAN.md, README.md, NEEDS-STEPHEN.md, docs/DECISIONS.md, docs/going-on.md
- reports/look5-evenings.md and reports/look5-room.md
- The whole difference 0734917..3081617 and 3081617..0bfd629, 39 files, with its tests and tools
- net/lines.blood, net/desk.blood, net/stuck.blood, net/core.blood, net/room.blood, net/packet.blood
- web/live.blood, meeting/hall.blood, steam/live.blood
- The stage of the last reviewer (floe/whole/look5_night_tests.blood, look5_tests.blood) and its scripts

**These changes: tried**

- The three tests of the last reviewer that failed on 0734917 pass on 3081617: the old link after a ban, removed while the phone slept, a search and a match that is opened later
- Former finding 1 taken out in four places: "a ticket is good with every code that its room has or had" failed for the two in meeting/hall.blood, "whoever has a seat gets back to it also by the link from before a ban" for the two in web/live.blood
- Former finding 2 taken out in net/core.blood: "door: a reason stays on the screen for as long as its program runs, and not while it sleeps" failed
- Former finding 3 taken out in three places of steam/live.blood: "quick match finds a match that somebody opens to everybody later" failed twice, "quick match brings two lonely players together" once
- Former finding 7 taken out in three places of net/lines.blood: "whoever has a seat gets back to it also by the link from before a ban" failed twice, "somebody of another match who stands at the door does not disturb a second `dial`" once
- Former findings 4 and 6 (texts) played: the new sentences in DECISIONS.md and going-on.md are true; 8 (text) read, right now; 5 is forgotten
- 95 evenings with two to five players on 3081617 over pages, Steam, plain address, servers and mixed, 24 more with a trace in the room's code, 4 on 0734917 to compare: no match became two that run without a press, nobody who was banned got back in while the match lasted
- Worlds of two players in one match compared 29 times in 21 of these evenings: always the same
- The stage called nine evenings not good: five times my script was wrong or counted somebody who was banned, twice it was a host whose phone sleeps, twice a PC that alone linked two others; the last two kinds are written down in the texts
- A standing still after a program had closed was a false alarm: the stage ends a program without the repeated goodbye of net.play; played with it, all went on at once with two, three and four players
- On 0bfd629: "a test that did not run or ran out of time is asked once more about its bug, and any other only once" passes
- A small script over the list of planted bugs on 0bfd629: each line stands once and each finder exists; for 22 of 2,561 rows it could not work out the file

**These changes: not read, or could not be tried**

- Read only in part: udp/live.blood (the door and the words), net/busy, net/agree, net/term, steam/look, pretend/steam, pretend/web, pretend/town, web/page/web.js, floe/game.blood, tools/accept/judge and bugs, and docs/spec/ways.md, room.md, game.md and checks.md (all changes and what stands around them)
- Not read, and not changed since the last look: webtransport/, vendor/, house/, page/, floe/ but for game.blood, meeting/server, the other files of web/, udp/ and steam/, docs/first-game.md (only searched for changed sentences)
- Not tried: the real Steam, a real browser, a phone, a line between two homes, a real clock; everything ran on the stand-ins and on made-up time
- All evenings were played on 3081617, not on 0bfd629; between them only a test scene, the judge of the acceptance run and one line of checks.md differ
- The new scene in net/lab/match_tests.blood was read, not run
- The mend proposed for the second finding could not be tried, because the PC was paused
- Which build lies behind the new link in NEEDS-STEPHEN.md
- I did not run the full suite, no whole test file, no full build, no long random runs, none of the planted bugs and not the acceptance run

**These changes: found, and what became of it**

- `net/room.blood:160 and :199, docs/spec/room.md:564 and :1361, against udp/live.blood:376` (worth fixing): The new sentence "Whoever has or had a seat always finds back to it, also through a shut door: only `ban` keeps them out" is true over pages and over Steam, but not by plain address. There `.Nobody` answers `Closed` to everybody who has no seat just now, also to whoever had one a moment ago; docs/spec/ways.md:1427 says it like the code. A game shuts its door when the match begins (`room.admit(.Nobody)`). Three friends play by plain address, one presses Leave by mistake and joins again with the same address: "This match lets nobody in.", and they stay outside until the host opens the door. Over pages they were back after 1.3 s, over Steam after 3.5 s. Floe never shuts its door, so this meets only the authors of other games and their players; that is why it is not serious. *Mended: the two comments and the specification name the exception. The way itself is as it was.*
- `web/live.blood:531 with :611, docs/spec/ways.md:1170` (small): ways.md says that by an old link old friends meet, whoever comes first. For a link from before a ban that is not so when nobody is at home: the way compares the code that was opened with the newer code of the room, and if everybody has gone the tickets are good for the newer code only. After a ban all close their pages; later the host and a friend tap the link in their chat: both read "Nobody is in this match just now, or the code is wrong." and each is alone (24 s watched), while by the newer link they were together after 3 s. Or the host's network is away and two friends load their pages anew: by the newer link they meet after 45 s and the host joins them by himself later; by the old one each sits alone (75 s watched), and when the host is back all three stand still with "Play on without them" on the screen (40 s watched). *Left: by the newest link they meet. The specification and the list of known limits say so now.*
- `udp/live.blood:162` (small): Number 5 of the last report is neither mended nor written down: whoever goes into a match that has an old ban gets a new word for their own address, if they had company before. Kim has an open port and plays with Robin by address, then goes over to Alex, who has banned somebody earlier in the evening. Nobody was banned at Kim's, but the friend to whom she has given her address reads "This match is only for people who were invited." *Left: it stands in the list of known limits now.*
- `web/live.blood:462, against net/room.blood:177` (small): Whoever opens the link from before a ban in the very page that is in this match is told that nobody is there, although `join` promises that nothing happens for the match they are already in. It was so before; the new test in ways/web_tests.blood expects the refusal. The match runs, and somebody in it taps the old link in the chat again in the same page. For 5 s they read "Nobody is in this match just now, or the code is wrong." while everybody plays on; they stay in the match. With the newer link nothing happens, as it should. *Left: the player plays on, and the words are gone after five seconds. The specification says so now.*
- `docs/spec/room.md:528 and :553; docs/spec/ways.md:919 and steam/look.blood:95` (small): Three places still say what was so before. room.md quotes the comments of `admit` and `kick` in their old words. ways.md and the first look at the real Steam know four keys of a lobby, but there are five now (`seek`). Whoever writes a game after room.md reads two different rules in one file. And when somebody makes the first look at the real Steam, it does not try `seek`, on which the quick match relies, so a fault there would only show up with players. *Mended: both comments are the same in both files, and the first look at Steam writes and reads all five keys.*

**The full look at `0734917`: the verdict**

Floe can go to players from this side: in about 200 whole evenings no match became two without a press, no worlds differed in one match, nobody who was banned got back into it, and every mend of the last look that I took out was noticed by its test. No serious finding is open. I would mend three things first, each a few lines that I have tried: after a ban a friend who taps the old link once more loses their place, whoever is removed while their phone sleeps is never told, and, in other games than Floe, a player who searches does not get to a match that is opened to everybody later.

**The full look: read**

- BUILDING.md, PLAN.md, docs/DECISIONS.md, README.md, docs/first-game.md, docs/going-on.md, NEEDS-STEPHEN.md
- the reports look2-promises, look3-promises, look4-room and look4-evenings
- the whole change 35f88ca..0734917, 37 files, with the functions around each change
- net/: desk, core, stuck, lines, list, busy, room, why, numbers, shelf, below, ways
- udp/live.blood, web/live.blood, meeting/hall.blood, steam/live.blood
- floe/game.blood, floe/menu.blood, floe/house/main.blood, house/house.blood
- games/stranger: its notes, the game and its tests
- docs/spec/room.md, parts 5.1 to 5.9, 6.5 to 6.8 and 7.1

**The full look: tried**

- The game of somebody new: yes, its test fails in both cases. Without the second player's Ctrl+V it fails, when the second player leaves right after they have met it fails, and untouched it passes.
- Eleven mends of the last look taken out one by one, each with the one test that should notice it: all eleven failed, and all pass on the untouched commit.
- About 200 whole evenings with two to five players, over pages, Steam, address, servers and mixed, on made-up time: no match became two without a press, and in 48 comparisons between two in one match no world differed.
- The three evenings that worried me most, as tests in floe/whole/look5_tests.blood in my clone (findings 1 to 3): all three fail on this commit and pass with my tried mends.
- Eighteen named tests beside the mended lines, with all three tried mends in place: all pass. The mends are taken back.
- Everybody's lid closed for ten minutes, and a house without network for a minute, over each way and mixed: everybody is back in one match by themselves.
- A ban with the meeting server down or started anew, with the host falling over right after it, in another browser, by a guest's address, by Join Game on a guest: whoever was banned never gets back into that match.
- A shut door: whoever fell over is back over Steam (4.6 s), in a page (1.3 s) and by address (3.1 s), and a stranger reads "This match lets nobody in."
- Two friends who press Join on each other at the same moment: together by link and by address. Over Steam both are turned away when the presses are less than a tenth of a second apart, which ways.md:691 names.
- The pauses between ways to somebody who stands still, measured: 10.8, 20, 40, 60, 60 s.
- The ban line of docs/going-on.md for a server: compiles and does what it says.
- The commands .\b check ., the build of Floe, the two lines that make the page, and the build of the meeting server: all end with 0. None of the programs was started.
- I did not run the full suite, no whole test file, no full build, no acceptance run.

**The full look: not read, or could not be tried**

- Only in part: docs/spec/ways.md, docs/spec/game.md, web/page/web.js, page/page.js, agree/ (its changes), floe/front.blood (all but its last 30 lines), docs/spec/checks.md (its changes)
- Not read: the rest of docs/spec/room.md; net/agree, term, pick and packet, which are the other reviewer's; net/lab beyond the tests that I ran
- Number 4 of look4-room (the referee of the random matches): net/lab/referee.blood, storm.blood and lab.blood have not changed, and it stands nowhere as known. I leave it to the other reviewer.
- Nothing with a real network, a real browser, real Steam, a phone or a window on the screen. Apart from the newcomer's game, which ran over 127.0.0.1, all of it ran on the repository's stand-ins.
- WebTransport by itself, the memory of a server, and matches with six to eight players
- Nothing with --steam, no server with a public address, and not .\b run accept.main

**The full look: found, and what became of it**

- `web/live.blood:459` (worth fixing): After a ban, a friend who has a seat and opens the link from the chat once more is turned away. Every page in the match has swapped its kept ticket for the one of the room's new code, so a page that is opened with the old link has no ticket for it, and the meeting server (meeting/hall.blood:158) says that there is no such room. Against docs/spec/game.md:770 and net/room.blood:160. Not new in this range. Four play in browsers and Kim bans Robin. Later Sam taps the link in the chat again on his phone. That is a new tab, and the old one says goodbye. After 1.5 s he reads "Nobody is in this match just now, or the code is wrong.", five seconds later he is alone in the lobby, and the others play on without him. The same when the phone had thrown the page away. After that tap the page does not find back without a link either. Without the ban he is back in 1.3 s. The new link helps, and so does the old tab if it is still there, but nothing says so. By plain address the same evening goes well. *Mended: whoever has a seat and comes back with the old code is let in, and gets the ticket for the new one.*
- `net/core.blood:281` (worth fixing): Whoever is removed or banned while their program sleeps for more than five seconds is never told. The step after a sleep reads the mail first and moves the clock on afterwards (line 285), so the five seconds in which status() says the reason (net/core.blood:929) are over in the same step. Against net/room.blood:43. Not new in this range. Sam's phone is in his pocket for eight seconds, or his PC sleeps, and Kim removes him because he hangs. When he looks again he stands in the middle of the round, alone, without a word, and Floe does not bring him to the lobby, because floe/game.blood:172 waits for the reason. So in a page, by address, and when a server bans. After a sleep of 2.5 s, and over Steam, he reads "You were removed from this match." and is in the lobby. *Mended: the five seconds in which the reason is shown begin when the program is awake again.*
- `steam/live.blood:1102` (worth fixing): Whoever searches with seek() never gets to a match that somebody opens to everybody later with admit(.Everybody), as long as one person is in it. Of two matches with one person only the one with the larger lobby number moves, and nobody asks whether the other one searches at all. Against docs/first-game.md:403 ("With Steam seek() goes to any open match"). Floe is not hit: its only button for this is a search. Robin searches, and twelve seconds later Kim opens her match to everybody: both wait for each other, watched for 90 s. When both press in the same moment: 60 s for nothing. The other way round they are together after 3.5 s. A third player ends it. *Mended: a match that searches says so in its lobby, and whoever searches goes to a match that is only open, also when one person is in it.*
- `docs/DECISIONS.md:68` (small): "So when several fell over at once they have to be back within nine seconds of each other" is not true by plain address, nor over Steam when nobody is left in the match. One address is noted, and it is tried once, three seconds after the start (net/lines.blood:890-897). Kim hosts by address, and her game and Robin's fall over and are back after three and four seconds: each sits alone in the lobby without a word, and whoever stayed stands still. So with two to five players. Over Steam the same when two of two or three of three fall over. Where a meeting server can be reached all are together again by themselves. A mistake in the rules of a game ends all programs in the same tick, so all at once is the likely case. *Mended: the sentence now says what holds by address and over Steam.*
- `udp/live.blood:162` (small): What is left of number 2 of look4-evenings. Going into a match in which somebody was banned before still gives this player's own address a new word if they had company, or kept a seat for somebody, until then. The mend counts only whoever was alone. Robin, who has an open port and has just played with somebody, goes to Kim, in whose match somebody was banned earlier. Lou has Robin's address and reads "This match is only for people who were invited." Without the ban, or when Robin was alone before, she is in after 3.5 s. *Left: one's own plain address still gets a new word when one goes into a match with an old ban after having had company. Whoever has the old address asks for the new one.*
- `docs/going-on.md:116` (small): "When somebody is banned the room gets new links as well" is not true when they were the only player on the server. The server's program bans its only player. The room is empty and begins again with the links from before and without the ban, and the same link lets them in again at once. A program that asks in every step, like the line in the guide, sends them out again each time. One that bans once does not. *Mended: the sentence now names the case of the only player on a server.*
- `net/lines.blood:705` (small): Number 10 of look4-evenings is not mended and stands nowhere as known: shortly after coming in by an old code a page's line is made anew. The cause is from the last report, I saw only the effect. A page falls over 1.5 s after a ban and is started again. It is back after 4.7 s, and 1.1 s later its player reads "The line is down." for 0.15 s. The others see them away for a second longer. *Mended: the line is not made anew any more.*
- `docs/spec/ways.md:1173` (small): The specification says that the next way to somebody who stands still follows after 20 s, then 40 s, then a minute. The code begins with 10 s (web/live.blood:549). Measured from one start to the next: 10.8, 20, 40, 60 and 60 s. So after the first try, which takes ten seconds, the player reads "Nobody answered." for one second and is on the way again. *Mended: the specification has the numbers of the code, 10 s, 20 s, 40 s and then a minute.*
