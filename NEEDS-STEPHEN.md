# What needs Stephen

Everything that could be built and tried without you is done. `.\b run accept.main`, in a fresh clone, shows it; it takes about an hour and a half, and the PC is busy all that time. What is left needs your eyes, a second person, your accounts or your money. The order is the one in which each step makes the next one cheaper. None of it holds up another part of the work.

Never tried by anybody so far: a real session with Steam, a match over Valve's servers, two homes with a real network between them, a phone, Firefox and Safari, versions of Chrome and Edge older than today's, Windows 10, any other PC than this one, a gamepad in a hand, the sound in an ear. All of it passes its tests on stand-ins and in Chrome and Edge on this PC, and that is all that is known. For a Mac and for Linux there is only the page, and nobody has opened it there. Every single thing that a person can look at stands in [the game](docs/spec/game.md#10-open-questions) and [the ways](docs/spec/ways.md#11-open-questions); below are the ones that matter first.

## 1 Play Floe on this PC. No account, no money

```
.\b build floe.pc.main -o out\floe.exe
start out\floe.exe
```

Play one match against bots, then look at these. Each is one short look, and none could be tried by an agent.

| Look at | What you should see |
|---|---|
| Drag the window for ten seconds, make it larger, F11, back, minimise it, Alt+Tab | the game and the music go on, the dots stay sharp and square, nothing turns dark or white. Only while it is minimised a match against bots waits for you, and the music goes on |
| The sound, on speakers, a Bluetooth headset, a TV | nothing crackles, nothing hurts. Is the waltz still pleasant after ten minutes? |
| A gamepad, plugged in while the game runs | press something on it: within two seconds the signs change to the gamepad's. It walks, dashes and goes through the menu |
| The link. First the four commands of the README below "The same game as a page". Then in the game Escape, Invite, Copy link, paste it into a chat, copy it there and open it in a browser on this PC. Then the other way round: Invite, Copy link in the browser, over the chat, and Ctrl+V in the game | the link, whole. Both times two of you stand on one floe |
| The three strengths of the bots | easy ones can be beaten at the first try, hard ones hardly ever |
| Windows' firewall | asks nothing, neither when the game starts nor when the page joins. If it asks, tell me when: the README gets a sentence |
| `out\floe.exe` alone, copied to another PC, best one with Windows 10, and started there | the game opens and asks for no missing file |

If something is wrong: what you did and what you saw is enough.

## 2 Open Floe on a phone. No account, no money

Open [Floe on this device](https://claude.ai/artifact/BAzmXo1xMTHn6kjf6QKcPv) on a phone; you are signed in to Claude there with the same account, and nobody else can see the page. First it plays ten known minutes of the game, which takes a few seconds at most. **"This device computes the same match" has to stand there.** Press "Copy result" and send me that: it also says how fast the phone is. If it says "a different match", matches between phones and PCs cannot work this way, and that has to be known before anything else is built on it.

Then press Play. From in there you can only play alone against bots; friends come with step 5.

| Do | You should see |
|---|---|
| Play upright, then on its side, ring switch on | the stick lies under the left thumb, the right half is the button, and both work at once. Nothing lies under the notch or a bar. There is sound |
| Lock the phone for half a minute and unlock it | no sound came out of the pocket, and the round is where it was |
| Play for a quarter of an hour | it does not stutter, and the phone stays cool |

## 3 The first real session with Steam. Your account, no money

What for: our code has only ever talked to a stand-in for Steam. This shows in two minutes whether Steam does what we take for granted.

1. Sign in at partner.steamgames.com and download the SDK **1.61**. It is not the newest one, so take it from the list of older versions. **You accept Valve's terms for it there; nobody has done that for you.** With another version step 5 says `NOT PASSED: The file steam_api64.dll beside the game is of another version.`
2. Copy `redistributable_bin\win64\steam_api64.dll` out of it into the folder `out` of this repository.
3. Start Steam and sign in. Your own account is enough. While this runs your friends see that you play "Spacewar": that is Valve's example game, which lends us its number 480.
4. In a terminal in this repository:

   ```
   tools\steam\first.cmd
   ```

   It builds a small program, starts it, and asks before it does anything with Steam:

   ```
   This opens a real session with Steam, under the account that is signed in. Its friends see that it plays.
   Type yes and Enter to go on. Anything else goes on without Steam.
   ```

   Type `yes` and Enter. It makes twenty lobbies one after the other, leaves each of them, and ends by itself.
5. The last line has to be this one. Then do step 4 once more.

   ```
   PASSED. Twice in a row counts: please start it once more, a minute from now.
   ```

   If it begins with `NOT PASSED:`, the rest of it says what Steam did instead.
6. Let Steam start the same program, once. It opens no session then, it only looks whether Steam says to a game that it has started it. In Steam's library: "Add a Game", "Add a Non-Steam Game", "Browse", and then `out\steam-first.exe`. Start it there. A window opens, and its first line begins with `Names around it`. Enter closes it.
7. Give me all that stood in the terminal, both times, and that first line. There is no name in it, and of Steam's numbers only the last four digits.

## 4 The first match over Steam. A second account, a second PC

What for: whether two people really get into one match through Valve's servers, by an invitation and by "Join Game", and whether the match outlives a cable that is out.

1. A second Steam account that is a friend of yours. One person may have two accounts, but both have to run at the same time, so it takes two PCs. A new account can add nobody before 5 USD have been spent on it. Until then a quick invite works: yours makes one under "Add a Friend", and the new account opens it.
2. The second PC in another network, for instance on a phone's hotspot. Else the two find each other at home, and Valve's relay stays untried.
3. On your PC, with the file of point 3 in `out`:

   ```
   .\b build floe.pc.main -o out\floe.exe
   tools\steam\first.cmd floe.exe
   ```

   It asks as in point 3. After your `yes` the game opens. Leave the terminal open: what Steam says to the game comes there, line by line, such as `Steam 0.4 s  session: open`.
4. The second PC needs nothing else of this repository than three files. Copy `out\steam-first.exe`, `out\floe.exe` and `out\steam_api64.dll` into one folder there. In a terminal in that folder:

   ```
   .\steam-first.exe --steam --start floe.exe
   ```

   It asks as well.
5. On one PC press Escape and take Invite, Steam friends, and the other one's name. On the other PC accept in Steam. Play for ten minutes. Then take Leave on both, and the other way round: on the other PC press Escape and take Invite, nothing more, and on the first one take "Join Game" on that name in Steam's list of friends.
6. In mid-match take the second PC off its network for half a minute. The player who came into the other one's match stands still and reads "The line is down. Trying to get back in ...", and a menu comes by itself. Press nothing. When the network is back, the match has to go on within half a minute, and the menu goes.
7. In mid-match end `floe.exe` with the task manager on the PC that opened the match. With two players the other one stands still and is offered "Play on without them". With three the match goes on.
8. A match on a server. On your PC:

   ```
   .\b build floe.house.main -o out\floe-server.exe
   out\floe-server.exe --rooms 1 --steam --folder out\server
   ```

   It asks as well, in its own words:

   ```
   This server opens a real session with Steam, without an account, now and at every later start with --steam.
   Type yes and Enter to go on. Anything else goes on without Steam.
   ```

   Your `yes` stays in `out\server\steam-yes`, and as long as that file is there it does not ask again. After some seconds a line comes such as

   ```
   room 1  Steam: steam:90071992547409921/ABCDEFGHJK
   ```

   Send the part from `steam:` on to the second PC, start the game there as in step 4, copy it there, and press Ctrl+V in the game.
9. Now take the server's PC off its network for half a minute, and press nothing on the second one. Two things to look at: whether the server writes the line with `steam:` once more when the network is back, and with another number in it, and whether the player is back in the match. Ctrl+C ends the server.
10. Give me what stood in the terminals, on both PCs, and what you saw.

## 5 Friends in browsers. A public address

What for: a link that anybody can open. The meeting server hands out the page, introduces people to each other, and carries the packets of those whom nothing else connects.

It needs a machine that is always on and reachable by a name with https. A PC of yours that is always on, behind a tunnel, would do, or any small rented server. [Going on](docs/going-on.md#friends-elsewhere) says what the server needs. **Making it public is your decision, so nothing is set up yet.** Once it stands, its address has to be in every copy of the game: write it at `MEETING` in `floe/pc/main.blood` and build again. Otherwise a friend on a phone and one who comes over Steam do not get into the same match. Then open its address on an iPhone and on an Android phone, and then in Firefox and in Safari on a Mac. What to look at on a phone, besides what step 2 has:

| Do | You should see |
|---|---|
| Invite, Send link | the phone's own window. The friend who taps the link is in the match |
| Copy link in the browser inside a chat app | the link is there, or the game shows the code and does not say "Copied." |
| In a match with a friend: lock the phone for half a minute and unlock it | the friend plays on. Back on the phone, the match has gone on, and the music is there without a tap |
| Open the link of the match in a second tab, then tap into the first one | the first one says that the game goes on in another tab. The tap takes it back |
| Play for an hour | it does not stutter, and the battery is not empty |

## 6 Only if you want to give a game away

| What | What for | What it costs |
|---|---|---|
| An app number of your own from Valve | "Join Game" while the game is closed, without Steam's question; achievements of your own; a page in the shop | 100 USD for each game |
| A certificate for signing programs, or giving the game away only through Steam | Windows warns of a program that nobody has signed, and Windows Defender has already taken freshly built programs for malware on this PC, wrongly | a certificate costs money every year, and each seller has its own price; Steam needs none |

## 7 One question of taste

Four people who talk to each other while they play Floe. Do they laugh, and does somebody ask for another match? No test can say that.
