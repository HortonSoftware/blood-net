# Floe: the game, the screen and the guide

Everything above the room: the game Floe, the service `Screen` with a window, a page and a stand-in for tests, the menus and their words, the sounds, the tests of the whole, and the guide for newcomers. The room is in [room.md](room.md), the ways to other players are in [ways.md](ways.md), how one works here and what proves what is in [checks.md](checks.md). Written for Blood 0.0.30.

**How to read it.** A claim that carries weight says how it is known: *(measured)*, *(read: where)*, *(computed)* or *(assumed)*. Measured was on one Windows 11 desktop PC and, where it is about pages, in Chrome 159, in December 2026. *(read: Microsoft)* is learn.microsoft.com, *(read: MDN)* is developer.mozilla.org. Everything without a mark is a decision. Numbers and texts in quotes are exact: code and tests use them as they stand here.

**Text and code.** The interfaces are the files that are named at each part: every signature stands there with its comment. The drawings of letters and animals and the notes of the tune stand only there; parts A, B and C say how to read them. Where this text and a file differ in a name, a signature or a comment, in a dot, a colour, a tone or a number of the bots, the file is right. Where they differ in a rule of 1.1 to 1.7, in a word of part 6 or in what a test shows, this text is right.

**Parts.** [0 The whole](#0-the-whole) · [1 The rules](#1-the-rules) · [2 How it feels](#2-how-it-feels) · [3 The picture](#3-the-picture) · [4 Sound](#4-sound) · [5 The service Screen](#5-the-service-screen) · [6 Screens and words](#6-screens-and-words) · [7 Tests](#7-tests) · [8 The guide](#8-the-guide) · [9 Map](#9-map) · [10 Open questions](#10-open-questions) · [A Letters](#a-letters) · [B Animals](#b-animals) · [C The tune](#c-the-tune)

## 0 The whole

One to four round animals stand on a floe of ice that breaks away from the edge. Whoever is pushed into the water is out. The last one on the ice gets a fish. Three fish win the match. One stick, one button. Bots take the empty seats.

- **The stick** walks. The ice is slippery.
- **The button, held,** makes the animal puff itself up: rounder, heavier and slower. **Let go,** it dashes: the longer it was held, the farther.
- **Whoever is in the water** swims round the floe and throws a snowball at those who still stand, with the same button. Nobody ever sits and watches.

Why this game. It fits every bound: one stick, one button, one to four people, a round of at most 62 seconds *(computed)*, everybody sees the whole floe, four animals and four snowballs move, nothing tumbles. The world is 293 bytes *(measured)*. Pushing somebody who pushes back is the hardest thing for a game over the network, and here it is the whole game. Puffing up gives the one button two uses. The snowballs keep a player busy for the up to 50 seconds in which they are out.

| Package | What it is | Needs |
|---|---|---|
| `floe` | the whole game: rules, picture, sounds, menus, one function for each frame. Whole numbers, no C, no clock | `net`, `screen` |
| `floe.pc` | the program for Windows, `out/floe.exe` | `floe`, `window`, `steam`, `steam.session`, `web`, `web.wires`, `udp` |
| `floe.page` | the page, `out/page` | `floe`, `page`, `web`, `web.page` |
| `floe.house` | rooms without a player, `out/floe-server.exe` | `floe.rules`, `house`, the ways |
| `floe.tools` | paints known pictures and the icon, counts rounds between bots, and lays the files of the pages together | `floe`, `screen` |
| `floe.whole` | the tests of the whole game, and `out/whole.exe`: a player without a window, and the proofs of the lines of the plan (7.4) | everything but `floe.pc` and `floe.house` |
| `screen` | the service `Screen`, a list of dots with a few ways to paint on it, letters, a mixer, a stick for thumbs | nothing |
| `window` | `Screen` as a window on Windows | `screen` |
| `page` with `page.js` | `Screen` as a page | `screen` |
| `games/stars` | the game of the tutorial and its tests | `net`, `screen` |
| `games/stars_pc`, `stars_friends`, `stars_page` | the same game as a program for one PC; as a program with every way in; as a page | `stars`, the ways, `window` or `page` |
| `games/stars_more` | the same with every change that the guide proposes | `net`, `screen` |

`screen`, `window` and `page` belong to the library: a newcomer's game draws, sounds and listens through them.

Words: an *animal* has a *seat*, 0 to 3. A *person* sits there, or a *bot*. A *round* ends when at most one animal stands. A *match* is as many rounds as somebody needs for enough fish. The *host* is whoever opened the match (`Player.host`). *First at the table* is whoever is here and says `host`; if nobody does, the person with the lowest seat who is here. Which machine holds the room matters to nothing in this text.

## 1 The rules

All rules are in `floe/rules`: whole numbers only, no service, no fraction. Lengths are in units, 256 to a pixel of the picture. The middle of the floe is 0, 0; right and down count up. Times are ticks, 60 to a second. Directions are 0 to 31: 0 right, 8 down, 16 left, 24 up.

### 1.1 What a player holds down

```blood
/// What a player holds down. The settings are held down as well, so that a late packet cannot lose one: only those of the
/// first person at the table count.
@derive(Copy, Eq, Default, net.Pad)
pub struct Pad {
    pub stick: u8 // 0 nobody pushes it, 1 to 32 all the way in that direction, 33 to 64 halfway, anything else as 0
    pub button: bool
    pub goal: u8 // 0: three fish win, 1: five, 2: seven
    pub bots: u8 // 0: normal, 1: easy, 2: hard, 3: none
    pub start: bool
    pub stop: bool // back to the lobby
    pub pause: bool // counts only for somebody who plays alone
    pub host: bool // this player opened the match, so they are the first at the table
}
```

29 bits. `goal`, `bots`, `start`, `stop` and `pause` are held down like the stick, for as long as the wish stands, so a lost packet loses nothing. They count only from the person who is first at the table. `host` is held down by the player for whom `Player.host` is true: a newcomer gets the lowest free seat, so the lowest seat is not always whoever opened the match.

The game makes the pad out of the hands (`Game.pad`): a stick that leans by more than 20 of 127 counts halfway, by more than 90 all the way, and its angle is rounded to one of the 32 directions.

**Settings do not jump.** Every machine holds down the `goal` and `bots` that the world has. A player's own ones take their place only on the machine of whoever is first at the table, and only from the moment in which they change a setting, or start the game, until `room.sure()` shows it. So nothing changes when the first one leaves or their line is down.

### 1.2 The world

`floe/rules/world.blood` has it, with a line for each number: `Phase` (Lobby, Ready, Play, Over, Won), `By` (Nobody, Bot, Person, Away), `State` (Gone, Stands, Swims), `World`, `Animal` and `Cue`, what can be heard: `Puff`, `Dash`, `Bump`, `Splash`, `Throw`, `Snow`, `Creak`, `Crack`, `Count`, `Fish`, `Draw` and `Won`. A cue says to whom it happened, never where: that is in the world. A correction is hidden (2.3) up to 96 pixels for an animal, `@net.World(smooth: 24_576)` at `x` and `y`, and up to 48 for a ball, `smooth: 12_288` at `ball_x` and `ball_y`; more is a new place. Why 96: whoever turns round and dashes is 75 px off where the others guessed them, when that is heard a third of a second late. With 48 the picture then jumped by up to 51 px *(measured)*.

`World.new(seed)`: phase Lobby, four animals that are `Gone`; the first tick puts them on the ice. `seed` is `net.Net.now()`, so two starts of the game have different ice. `dashed`, `bumped`, `hit`, `hit_from`, `fell` and `threw` of an animal are there for the picture. They are in the world, because then a correction corrects the picture as well.

### 1.3 The ice

`floe/rules/ice.blood`: `piece_at`, `piece_under`, `breaks_at` and `carries`. `stir`, the next number of the world's dice, stands in `world.blood`.

The world holds no pieces. It holds one number, `ground`, and everything about the ice follows from it.

1. 121 cells, 11 by 11, of 16 by 16 pixels, the middle one around 0, 0. Cell `n` is column `n % 11`, row `n / 11`.
2. The middle of a piece lies in its cell: with `h = stir(ground ^ (n + 1))` it is `h % 11 - 5` pixels off to the right and `(h >> 16) % 11 - 5` down.
3. A spot belongs to the piece whose middle is nearest. Only the nine cells around it have to be asked. So the pieces are crooked, and no two floes are alike.
4. A piece whose middle is more than 67 pixels from 0, 0 is water. That leaves about 55 pieces and a floe about 134 pixels wide.
5. A piece breaks away when the ice is `3600 - 45 * D + C` ticks old: `D` is how far out its middle is, in pixels, `C` is by chance -90 to 90. So the first ones go after 8.25 s at the earliest, the last one after 61.5 s at the latest *(computed)*.
6. **How a player sees it coming.** 120 ticks before a piece goes, it cracks: a sound, and white lines that grow from its middle. 60 ticks before, its rim splits and it trembles. 20 ticks before, it sinks and darkens. All of it is painted from `breaks_at`, so it is never late, on no machine.

`stir` is SplitMix64, a public recipe of a few lines. It needs no notice.

### 1.4 Numbers

| What | Number |
|---|---|
| Animal: radius | 9 px, up to 11 px when it is full |
| weight | 256, up to 384 when it is full |
| push of the stick | 16 units a tick more speed; 8 with the stick halfway; 6 while it puffs |
| the ice slows | by 11/256 of the speed in each tick, at least 1 unit |
| so its top speed is | 357 units a tick, 84 px a second; 179 halfway; 134 while it puffs *(computed)* |
| Button: full after | 45 ticks |
| dash | a quarter of the speed it had, and `450 + 700 * puff / 45` units in the direction of the stick, else where it looks |
| so it slides | 43 px after a tap of one tick, 104 px from full, both from rest and with the stick *(computed)* |
| rest after a dash | 24 ticks. A button that is still or again held then puffs at once |
| Fastest anything | 2,048 units a tick in x and in y |
| Collision: bounce | what they close in at, times 486/256, shared by weight |
| whoever is hit by one that dashed at most 20 ticks ago | gets 5/4 of that |
| it can be heard from | 100 units a tick |
| Falls after | more than 6 ticks without ice under its middle |
| Swimmer: ring | 82 px from the middle, reached after 30 ticks |
| speed | 448 units a tick along it: half round takes 2.5 s *(computed)* |
| climbs back | after 60 ticks, only in Lobby and Won |
| Snowball: speed | 563 units a tick, straight across the middle, for 70 ticks |
| radius | 3 px |
| push | 320 units a tick in its direction |
| next one | 90 ticks later |
| Start places | 40 px from the middle, directions 4, 12, 20 and 28, looking inwards |

### 1.5 One tick

`w.turn(seats, cues)`. This order, no other.

1. **Tidy.** Every number of the world is brought into its bounds: places to 200 px, speeds to 2,048, directions to 0 to 31, `puff` and `press` to 45, `rest` to 24, `over` to 7, `wait` to 90, `ball` to 70, `fish` to 99, `goal` to 2, `bots` to 3, `clock` and `age` to 1,000,000, `tick` to what is left of a division by 1,000,000,000, a `plan` above 64 to 0, a `winner` that is no seat to 255. If there are not four animals, the world is made new from its own dice. So no world, however it came about, can end the program with an overflow or an index. A world can come from somebody who wants to do harm: its sum is right, and its numbers are whatever they like. Every game needs this step, also the small one of the tutorial (8.3).
2. **Who plays.** For each seat: `Here` makes the animal a person's, `Away` a bot plays it for them, `Empty` a bot's, or nobody's if bots are off. Bots are off only with `bots` 3 and at least two people. An animal that appears stands at its own corner; in Play and Over, when a round is under way, it begins as a swimmer, on the ring before its own corner. In Ready nobody has moved yet: it stands at the first start place that is free and plays this round. Whenever somebody else takes an animal over, a person, a bot or a bot for somebody whose line is down: it keeps its fish, its button counts as already held, nobody has asked for another match, the plan of a bot is forgotten, and what it had puffed up is gone, so nobody arrives with a dash.
3. **The first at the table.** In the lobby their `goal` and `bots` become the world's. If nobody is here, the settings stay. `stop` outside the lobby: back to it, new ice, no fish. `pause`: if nobody else has a seat and the phase is Play, the tick ends here and nothing moves, not even `tick`. If nobody is here, a pause stays as well: the game of whoever has the menu open may be busy for a moment.
4. `tick` and `clock` go up by one.
5. **The match**, by phase:

| Phase | What happens |
|---|---|
| Lobby | The dice are thrown in every tick, so the moment of the start decides the ice, also in a server that always begins with the same world. `start`: a new match |
| Ready, 120 ticks | Cue `Count` 3 at once, 2 after 40, 1 after 80, 0 after 120: then Play |
| Play | `age` goes up by one. For each piece: cue `Creak` 120 ticks before it goes, `Crack` when it goes |
| Over, 150 ticks | Then: if the winner has enough fish, Won with cue `Won`, and `age` 0, so the ice is whole again. Else the next round |
| Won | See 1.7 |

6. **Pads.** Asked once for all four, before anybody moves. A bot's comes from 1.8.
7. **Each animal by itself**, if it stands. In Ready only `held` is noted. In Over its speed shrinks to 3/4 in each tick. Else: rest, dash or puff, push, slow down, move.
8. **Collisions.** All six pairs are looked at from the same moment, then all changes are made at once. So no seat has an advantage. Two that touch are moved apart, by weight. If they close in on each other, they bounce. Closing in at 100 or more is a hit: `hit` is that speed divided by 12, 1 to 255, and both get cue `Bump`. Of two hits in one tick the harder one stays in `hit`, whatever the seats. Two in the very same spot: the lower seat goes left.
9. **Falling.** No ice under its middle in the 7th tick in a row: it swims, cue `Splash`.
10. **Swimmers** go out to the ring, then along it towards where the stick points, the shorter way round. In Play a new press throws, if no ball of theirs flies and 90 ticks are over.
11. **Snowballs** fly. The first animal within reach is hit: `hit` 30, cue `Snow`, the ball is gone.
12. **The end of the round**, only in Play: at most one stands. The last one gets a fish, cue `Fish`. If nobody is left, it is a draw: cue `Draw`, no fish for anybody, the next round follows. Balls and puffs are gone. Phase Over.

A new round: new ice, one throw of the dice for where everybody starts, everybody on the ice. The start places move on by 0 to 3 seats, so no animal owns one. They carry for at least 14 s *(computed)*.

A round lasts at most 3,696 ticks: after 3,690 no ice is left, and whoever stood on the last piece falls in the 7th tick without it *(computed)*. A match ends, because each round but a draw gives a fish, and with four players at 6 fish each somebody has 7 after at most 25 fish *(computed)*.

### 1.6 People come and go

| What | What happens |
|---|---|
| Somebody joins in the lobby | They take over the bot of their seat where it stands |
| in mid-round | They take over that bot's animal as it is, with its fish, also if it swims. If nobody played there, they begin as a swimmer and are on the ice in the next round. Whoever comes during 3, 2, 1 is on the ice at once |
| Their line is down | A bot plays on for them (`Away`); with bots off their animal stands still. When they are back, it is theirs again |
| They leave | A bot takes the animal over, with its fish. With bots off the animal is gone at once |
| The first at the table leaves | Whoever says `host` then is first, else the lowest seat that is here. The settings stay, also in the lobby |
| Bots are off and only one person is left | Easy bots take the empty seats until there are two people again. In mid-round those that were not there begin as swimmers, during 3, 2, 1 on the ice |
| Everybody is gone from a server | The room begins again with the first world (`room.md`) |

### 1.7 Won, and another match

The ice is whole, everybody plays about, whoever fell climbs back. From tick 151 on a new press of the button asks for another match. When all people who are here have asked, and at least 240 ticks are over, it begins. If only some ask, it begins at tick 720 all the same. As long as nobody asks, the clock stands still at 240 and nothing begins by itself. The first at the table can go back to the lobby at any time.

### 1.8 Bots

Bots are part of the tick. They see only the world and use only its dice, so they are the same on every machine, and nobody sends anything about them. A bot thinks in every 36th, 24th or 12th tick and keeps to its plan (`plan`, `press`) in between. The seats take turns in equal steps, a quarter of that. With unequal steps one seat won 26 of 100 rounds; when all hard ones thought in the same tick they copied each other, and a quarter of their rounds lasted 41 s or more *(measured)*. For 14 ticks after a hit harder than 30, an easy one for 26, it thinks nothing: people need as long to see what happened to them. A snowball is exactly 30, so it does not daze.

The numbers stand in `Skill` in `floe/rules/bots.blood`. They were tuned by counting rounds, and with a model of somebody who plays for the first time: they aim up to 22 degrees beside, see the others 13 ticks late and themselves 7. Alone against three bots this model wins 40 of 100 rounds against easy ones, 26 against normal and 8 against hard ones *(measured in 5,000 rounds each; 25 would be even)*. The game begins with normal ones: a first game that one always loses is the last one.

| | Easy | Normal | Hard |
|---|---|---|---|
| Thinks every | 36 ticks | 24 | 12 |
| Aims | up to 5 of 32 directions off | up to 4 off | up to 1 off |
| Aims at where the other one will be in | 0 ticks | 0 | 7 |
| Whom | the nearest | the nearest | within 22 px whoever has the most fish, else the nearest |
| Begins to puff up, once a push would go outwards | at 1 in 12 thoughts | 1 in 4 | 1 in 5 |
| Holds the button | 10 to 45 ticks, by chance | as long as the way needs | as long as the way needs |
| Looks whether a dash that misses ends on ice | never | every other time | always |
| Saves itself with a dash when it hangs over the water | never | never | always |
| Throws, once it is lined up | 1 in 6 thoughts | 1 in 6 | 1 in 3 |

On the ice, the first that fits:

1. The piece under it goes within 60 ticks, or it slides by itself (15 ticks of its speed) to where there is no ice in 40 ticks: to the middle, until it is within 12 px of it. One that is puffed up lets go and dashes there. A bot looks at this every 6 ticks, however slowly it thinks, or it would walk into the water.
2. Nobody else stands: to the middle.
3. A push from here would not send the other one away from the middle, give or take 26 degrees: go behind them, 20 px from them on the line through the middle, also beyond the middle.
4. Else towards them. Within 70 px, at some of these thoughts, it puffs up: `(gap - 20) * 3 / 4` ticks, 6 to 45, with `gap` in pixels. "Ends on ice": the slide is `(450 + 700 * hold / 45) * 15` units long, and that spot still carries in 90 ticks. Nearer than 26 px it does not ask.

In the water: along the ring until the line across the middle passes within 10 px of the nearest one who stands, then throw.

Without bots (`bots` 3) one person alone gets easy ones, because a round needs two.

### 1.9 Changing a rule

`floe.RULES` is 1. Once the game has been given to somebody, whoever changes anything in `floe/rules` raises it by one. It stands once, in `floe/game.blood`, and beside it `pub const SEATS: u64 = rules.SEATS`. Every program uses both: `net.game("floe", floe.RULES)`, `net.play(.., seats: floe.SEATS)`. Two versions that differ never meet: "Your game is older than theirs. Update it, then join again." (`room.md`). A changed rule also changes the known match, `floe.KNOWN`, and some of the known pictures (3.14). Their tests turn red, and print or name what to write there.

## 2 How it feels

A press is seen in the next picture, always, for every player, whichever machine holds the room. `room.world()` gives the world of now with what this player holds down already in it (`room.md`, part 1.4), so the way from finger to glass is at most one picture, 17 ms, and what the screen itself needs *(computed)*. Nothing in Floe waits for an answer from another machine before it shows something.

### 2.1 What answers a press

| What | In the next picture | Then | Heard |
|---|---|---|---|
| Stick | The animal looks there | It begins to slide. Feet and hops follow the speed, so one sees how fast it is | |
| Button down | | It swells from 9 to 11 px in 45 ticks and sways by a pixel when it is full | breathing in, 260 ms |
| Button up | It is stretched by up to 40/256 in its direction | for 8 ticks; seven balls of snow fly up behind it for 18 | a whoosh |
| Two meet | Both are squeezed along the line between them, the harder the more | for 8 ticks; a star of light and dark lines for 6; squeezed eyes for 14 if `hit` is above 30 | a soft thump, lower the harder |
| The own animal is hit hard (`hit` 40 or more) | The whole scene jumps by 2 px along that line. Not for whoever has asked their device for less motion | for 4 ticks, then 1 px, for 10 ticks together | |
| No ice under it | Wide eyes, feet that run four times as fast, 2 px in the air | for 6 ticks: just long enough to dash back | |
| A snowball hits | It bursts: eight crumbs fly on | for 14 ticks | a soft pat |
| It falls | Foam, two rings and twelve drops | for 32 ticks. Its head comes up after 5 | a slap, a wash, three bubbles |
| A step in a menu | The mark moves | | a click |

During Ready nothing is shown that happened before it: no spray of the last round lies on the new ice.

6 ticks above the water are short, but a held button let go in them saves the animal. That is the best moment of the game, so it stays exactly as long.

### 2.2 What is only in the picture

Squash, shake, hops, blinking, the bobble on the hat, snow, stars, drops, rings, foam, cracks, waves, the arc of a snowball. None of it is remembered anywhere. Each is worked out in every picture from the ticks that stand in the world, for example `tick - dashed`. So a match that is run again, or a player who comes in late, sees the same as everybody, and a correction can never leave a wrong spray behind.

### 2.3 How corrections are hidden

Every machine but the one that holds the room plays ahead of it and guesses what the others hold down. When the room knows better, the ticks are run again. What the player sees of it:

1. **Places slide.** `x`, `y`, `ball_x` and `ball_y` are `smooth`: the difference between the old and the new place fades, a third is left after 6 ticks, a tenth after 15 (`room.md`, part 8.3). Only up to 96 px for an animal and 48 for a ball (1.2). More is a new place, as at the start of a round, and is shown at once.
2. **Everything else is right at once**: who looks where, who is in the water, the ice.
3. **The ice is never corrected.** It follows from one number and the tick, and 120 ticks lie between the draw of a new floe and the first step on it.
4. **Sounds come once.** `room.cues()` gives each cue once, also when its tick is run again. A thump that a correction takes back has been heard; that is less wrong than one that comes twice.
5. **What must not be wrong waits for `room.sure()`**, about 0.1 s old: that a match has begun, that everybody is back in the lobby, that somebody has won, and the achievement.
6. **The own dash is the one thing that must not feel late**, and it does not: the own animal is never moved by a guess about itself, only by what the others did to it.

What is left: at 120 ms there and back such a player knows what the others held down 9 to 12 ticks ago. So they may see somebody fall who has turned round in the last moment and then stands again. The 6 ticks above the water take away most of it. Counted *(measured: four players who press at random, 300 s of play for each line, the falls that three guests saw)*:

| There and back, packets lost | Falls taken back |
|---|---|
| 20 ms, 2 of 100 | 0 of 566 |
| 60 ms, 2 of 100 | 3 of 563 |
| 120 ms, 2 of 100 | 11 of 568 |
| 120 ms, 14 of 100 | 1 of 572 |
| 200 ms, 14 of 100 | 29 of 633 |

The others are off their own speed by more than a pixel in 7 to 12 of 100 pictures and by more than 4 in at most 2.3; the own animal by more than a pixel in 1 of 200, and never by more than 4 *(measured)*. That is little enough, so a fall is shown at once. A game that cannot bear it lets the fall wait for `room.sure()`: then it comes a tenth of a second late for everybody but the holder. The test "of the falls that a guess shows, few are taken back" keeps the number small.

### 2.4 What was left out

No pause for a hit (it would have to stop everybody), no slow motion, no rumble, no camera that moves. Everybody sees the same whole floe, so there is nothing to follow.

## 3 The picture

Painted dot by dot by our own code, in whole numbers: no fraction, no library, no picture file. So a window and a page show the same, to the last dot, and a test can compare a picture by one number.

### 3.1 Its size

`screen/screen.blood`: `fit(wide, high) -> (View, u64)`, and `View { wide, high, touch, calm }`. `touch`: this player has fingers and no keys, so the game paints a stick and a button. `calm`: they have asked their device for less motion.

One dot of the picture fills a square of `times` by `times` dots of the glass. `times` is the largest whole number that leaves at least 320 by 180, or 180 by 320 if the glass is higher than wide. What is left of a division is margin, in the colour of the picture's first dot, the sea.

| Glass | `times` | Picture |
|---|---|---|
| 1366 by 768 | 4 | 341 by 192 |
| 1280 by 800 (a handheld PC) | 4 | 320 by 200 |
| 1920 by 1080 | 6 | 320 by 180 |
| 2560 by 1440 | 8 | 320 by 180 |
| 3840 by 2160 | 12 | 320 by 180 |
| 1170 by 2532, phone upright | 6 | 195 by 422 |
| 1080 by 2400, phone upright | 6 | 180 by 400 |
| 2400 by 1080, on its side | 6 | 400 by 180 |

*(computed)* The picture is painted new for every frame. It is at most 640 by 400 dots, and the game never asks how large the glass is, only `Screen.view()`. On less glass than 320 by 180 it is as large as the glass, down to 1 by 1: a window that is pulled small, or a page in a frame that is opened later. Then what has no room lies outside, and the match goes on.

**What it may cost.** The limit is 4 ms for painting on a phone. A phone is about five times slower than the PC *(assumed)*, so that is 0.8 ms here.

| In Chrome on the PC | *(measured)* |
|---|---|
| painting 320 by 180, 180 by 320, 640 by 400 | 0.52, 0.56, 0.57 ms |
| one tick of the rules | 1.4 to 1.8 µs |
| the longest call of `frame` in ten rounds: the one that works out a new floe (3.7) | 3.1 to 4.7 ms |
| the same with a friend in another page; the middle one | 4.0 to 4.9 ms; 1.7 ms |
| the first picture of a fresh page | 8.4 to 9.5 ms |
| with the processor made six times slower | 12 to 14 ms, and still 60 pictures a second |

So on a phone a new floe takes 15 to 24 ms *(computed)*, and one picture comes late, before a round. If that is ever felt: work it out a few rows per picture in the 120 ticks of Ready, or keep the painted floe.

### 3.2 Painting

`screen/picture.blood`, with a comment above each function: `ink` makes a pixel of 0xRRGGBB, `mix` lays one colour on another. `Picture` has `begin`, `rows`, `dot`, `bar`, `tint`, `frame`, `disc`, `ring`, `line`, `stamp` and `sum`, one number for the whole picture. `screen/letters.blood`: `can_write`, `width`, `cut(text, wide)`, `write` and `write_middle`. A circle does not reach into a row for which `half_width` gives -1, and a ring with a `thick` of 0 or less paints nothing.

What lies outside of the picture is left out everywhere, so nobody has to clip.

### 3.3 Colours

`floe/colours.blood` has all of them.

Cold and bright, with four warm spots: the hats. The ice is almost white, the sea is dark, so the edge of the floe is the strongest line in the picture, and it is what matters. The hats are vermilion, blue, yellow and pink. They differ in brightness as well *(computed: 125, 112, 198 and 139 of 255)*, and the four animals differ in shape and in the colour of their bodies, so nobody needs to see colours to know who is who.

### 3.4 Where things are

`middle(p)`: the middle of the floe is the middle of the picture. Upright it is 14 px higher, halfway between the panel and the thumbs. Lying it is never less than 94 px below the upper edge, so in a picture of 180 rows 4 px below the middle: a swimmer needs 94 px above the middle, because of the hat, 86 below it and 178 across.

```
320 by 180, playing                               180 by 320, playing
+------------------------------------------+      +------------------------+
| (o) fish . .                 (o) . . .   |      |(o)    (o)   (o)   (o)  |  the panel, and
| Kim          .-""""""-.          Robin   |      |2/3    0/3   1/3   0/3 =|  = the menu
|            .'          '.                |      |Kim   Robin        Alex |
|           /   the floe   \               |      |      .-""""""-.        |
|          |                |              |      |    .'          '.      |
|           \              /               |      |   |    floe      |     |
|            '.          .'                |      |    '.          .'      |
| (o) fish     '-......-'      (o) . . .   |      |      '-......-'        |
|                                 Alex     |      |  ( o )           (  )  |
+------------------------------------------+      +--stick---------button--+
```

### 3.5 The order of painting

`Game.paint` paints from what it is given and from nothing else.

1. The sea in `DEEP`, two round shoals, waves.
2. The ice, then the foam of what has just gone.
3. The shadows of all who stand, and the ring under the own animal. Then the sign that shows how to play (3.13), then the names. All of this lies on the ice, so that where animals crowd nothing hides a face.
4. The snow of dashes that is farther back than its animal. The animals, those farther down in the picture later. Then the other snow, spray, stars and drops, then snowballs.
5. In the lobby the name of the game, where no page of the menu lies over it; else the panel.
6. The big words.
7. The one line at the foot.
8. On a touch screen, while no page of the menu is open: the thumbs. In a match the stick and the button rest there as signs, with the three bars of the menu in the corner. In the lobby only the stick is painted, under a thumb that holds it: all rows of the menu stand in the picture anyhow.
9. The menu.

If the own animal has just been hit hard, 1 to 4 are moved by the shake, but not with `View.calm`.

### 3.6 Sea

The picture is filled with `DEEP`. A disc of 132 px around the floe is halfway to `SEA`, one of 120 px is `SEA`. Waves: the picture is cut into fields of 16 by 12; each third one, by `stir`, has a wave that comes and goes in 192 ticks: a line one dot high in `WAVE` that grows from 0 to 6 dots and shrinks again, then as long nothing.

### 3.7 Ice

For each new `ground` the floe is worked out once, for 160 by 160 dots: which piece each dot belongs to, and what is on it.

| On a dot | Which |
|---|---|
| `SEAM_SEEN` | On the border to the piece right of it or below, each third one. Always faintly to be seen, in `SEAM` |
| `SEAM_HIDDEN` | The other border dots. Seen only when the piece splits |
| `VEIN` and more | On one of three crooked cracks that run out from the middle of the piece, 18 px long, with how far along it is |
| `SPECK` | One in 40 others: a grain of snow, `SNOW` |

Each picture then paints the ice from the top row down:

- Pieces have three slightly different whites, `ICE[piece % 3]`.
- The first dot below water or a lower piece is `RIM`, the last one above it `SHADE`.
- **The side**, where the dot below is gone: 2 dots `SIDE[0]`, 2 dots `SIDE[1]`, then 2 dots of dark water with a broken line of foam that moves. So the floe is a slab 4 px thick, seen from the south.
- **A piece that will go.** 120 ticks before: three cracks in `CLEFT` grow from its middle, a dot in 6 ticks. 60 before: its whole border splits, it trembles by 1 px to the left and right, 3 ticks each, and it begins to darken towards `SIDE[0]`. 20 before: it sinks by 1, 2, then 3 px, and darkens quickly towards `SIDE[1]`.
- **Gone**: a patch of foam of 9 px that dissolves grain by grain in 40 ticks, and crumbs of ice that drift outwards for 34. The patch goes on dissolving in the pause after a round, when `age` stands still.

### 3.8 Animals

An animal is a ball, seen from the south and from 45 degrees above, with patches of colour on it and small drawings that sit on it. Everything is given for an animal that looks forwards, in 256ths of its radius: how far forwards, how far to its right, how far up. The code turns it into one of 32 directions. So four animals in 32 directions need no more than 18 small drawings. The numbers and drawings are in [part B](#b-animals).

For each dot of the ball, `nx`, `ny` from -256 to 256 across its picture:

1. `nz = sqrt(65536 - nx*nx - ny*ny)`: how near it is to the viewer.
2. `south = (ny + nz) * 181 / 256`, `up = (nz - ny) * 181 / 256`: the view from 45 degrees taken back.
3. Turned by the direction it looks: `f` forwards, `s` to its right.
4. The colour: the hat above 212, its white rim above 190, both along an axis that is tilted back (`f` -74, `u` 245), else the last patch whose middle is near enough, else the body.
5. The light: `nx * -108 + ny * -141 + nz * 184`, over 256. Above 226 the light tone, below 90 the dark one, else the plain one. Three tones, no more.

First everything once more, ball, ears, tail, feet and bobble, one dot larger and in one dark tone, the body's colour mixed with 190/256 of `NIGHT`: one outline around all of it. Parts whose middle is behind the ball are painted before it, the others after it; parts of the face are hidden from behind. A head smaller than radius 9, as in the panel, has no feet. Eyes sit at `f` 178, `s` 90 to each side, `u` 170, farther apart on a small head, and are painted if they look towards the viewer: in profile one eye. The pupil sits 1 dot towards where the animal looks. On top of the hat a white bobble that lags behind by up to 2 dots.

| Animal | Body | What makes it |
|---|---|---|
| Penguin, seat 0, vermilion hat | dark blue 2B3A4E | white belly and cheeks, orange beak and feet, flippers that lift with each step |
| Fox, seat 1, blue hat | orange E07B39 | white muzzle and belly, pointed ears, a bushy tail with a white tip that wags |
| Walrus, seat 2, yellow hat | brown 8E5F47 | a light muzzle, two tusks, whiskers |
| Seal, seat 3, pink hat | grey A3B6C8 | a light belly, three dark spots, a tail fin |

Without any colour the four still differ: in grey any two of them have at least 130 of 576 dots unlike *(measured)*, and a test asks for 100.

### 3.9 Motion

`wave(t)` runs from -256 to 256 and back in 16 ticks. `lively` is the speed, 256 at 372 units a tick.

| | |
|---|---|
| Walking | feet, flippers and tail swing by `wave * lively`; the body hops up to 2 px with it. Each seat 5 ticks later than the one before |
| Puffed up | radius 9 to 11 px; when it is full it sways by 1 px each other pair of ticks |
| Dash | 8 ticks stretched, from 40/256 down to 5/256, along x or y, whichever is more |
| Hit | 8 ticks squeezed, by `hit / 12 + 2`, at most 7, times 8 down to 1 |
| Blinking | 6 of 190 ticks, each at another time |
| Dropping in | in Ready, one after the other: `(14 + 6 * seat - clock)` squared, over 2, px above the ice; then squashed for 8 ticks |
| Winner | happy eyes, hops of 6 px, and it turns to the viewer as soon as it is slow (64 units a tick) |
| Swimming | radius 7, cut off at the water line, a line of foam, bobs by 1 px in 32 ticks; under water for 5 ticks after the fall |
| Away with bots off | closed eyes |
| Shadow | a flat disc of `DEEP` at 46/256, 9 px to each side and half as high, 3 px to the right. Wider when it is puffed up, smaller while it is in the air, none over water |
| The own animal | a ring of 12 to 13 px under it, in the shade of its hat, while it stands |

### 3.10 Letters

An own set, 7 dots high, 2 more below the line for g, j, p, q, y. Each letter as wide as it needs to be, one dot between two, five for a blank. The next line is 11 dots down. All of ASCII. Accents of the Latin letters from U+00C0 to U+017F are dropped, so José reads Jose. A name with anything else in it, for example in Greek or Japanese letters, is replaced by the name of the animal, because a row of boxes says less. The drawings are in [part A](#a-letters).

### 3.11 Words over the scene

| What | When | Where and how |
|---|---|---|
| "Floe" | lobby | cut out of ice, light above and blue at the foot, bobbing. Four times as large at 8, 8; upright five times and in the middle |
| names | lobby, Ready, and the first 40 ticks of Play | dark with a light edge, 34 px above the animal; from Ready on 17 px below it for those in the lower half. A swimmer's 25 px above or 9 below. On the other side where the picture ends. At most 54 px wide, cut to that; the " ..." of somebody whose line is down stays |
| "3", "2", "1" | Ready, 40 ticks each | on the ice between the four animals, `NIGHT` with 2 px of `SNOW` around it, four times as large. Each falls into its place |
| "Go!" | the first 40 ticks of Play | the same, three times as large. It flies off |
| "Draw" | Over without a winner, from tick 21 on | on a plate above the floe, twice as large |
| "You win!", "Kim wins!" | Won | the same. The name at most 56 px wide |
| the foot | see 6.6 | on a plate 4 px above the lower edge; upright 104 px below the middle of the floe. It lies on nothing else: not on rows of the menu, blocks of the panel or thumbs. A text that needs two lines, at most 220 px each, breaks where a sentence ends, else so that both are about as long |

A plate is `NIGHT` with 240/256 over what is there, without its four corner dots.

### 3.12 The panel

Who plays, how many fish they have, who is out. For each seat a block of 64 px: a head of radius 7 with its hat, beside it the fish in rows of four and the shadow of a fish for each one that is still missing, under it the name of a person. A bot has no name. Whoever is in the water has their head under water and their eyes closed. The winner of the round laughs, hops, and their new fish blinks for 40 ticks.

In the four corners at 6 px from the edge. With thumbs on the glass and the picture lying: two above each other on both sides, from 24 px down, because the lower corners belong to the thumbs. Upright: four beside each other from 4 px down, a quarter of the width less 26 px for the menu, one fish and "2/3" instead of a row. The own name is lighter than the others. A seat with nobody in it has no block.

### 3.13 How to play, shown by what happens

No text explains the game. On the ice beside the own animal, on the outer side if there is room, else on the other, lies a sign until the player has done it once on this machine:

1. **The stick**: four small arrow keys, one after the other pressed down for half a second. With a gamepad or thumbs a stick that leans that way. Gone after 41 ticks of walking.
2. **The button**: a space bar, a round button with an A, or a round button, up and down. Gone with the first dash after that.

All else shows itself: bots push, puff up and dash in the lobby before the player has pressed anything; the ice cracks before it goes; whoever falls swims at once. A swimmer who has never dashed sees the sign of the button from the tick in which they can throw, until they have thrown.

### 3.14 Known pictures

`floe/moments.blood`: `moment_names()`; `paint_moment(n)`; `known_match(ticks)`, one match that every machine has to compute and paint alike; `KNOWN`, what `known_match(36_000)`, ten minutes, comes to; and `paint_icon()`. The presses of the known match come out of dice, people come, go and lose their line, somebody ends the match now and then, wants other settings or says `host`, and the answer is one number, made of every sixtieth world and of a picture every ten seconds, wide and tall in turn.

Fifteen moments: `lobby`, `lobby-phone`, `count`, `early`, `cracks`, `cracks-phone`, `splash`, `fish`, `won`, `invite`, `invite-phone`, `join`, `settings`, `line-down` and `animals`. Each but the last is a picture of a match that begins with the number 7 and in which one person goes in circles, played until the first picture that shows what it is about. That person runs halfway between round the floe and inwards, and dashes. The late ones, `splash`, `fish` and `won`, have no signs that show how to play. `animals` shows all four in eight directions and eight states, 480 by 544.

`.\b run floe.tools.main -- pictures` writes them to `out/pictures/NAME.png`, three times as large, and prints "NAME SUM" for each. The test "the known pictures" compares these sums with a list. When a picture is changed on purpose, whoever changes it looks at the files, copies `cracks.png` to `docs/floe.png`, which the README shows, then writes the new sums into the test. After a change of the rules or of the picture `-- match` prints the new `KNOWN`. Ten minutes of it take a quarter of a second in Chrome and 9 to 14 s in a dev build *(measured)*.

The icon is the penguin's head alone, 16 by 16, painted by the same code. `-- icon` writes `floe/pc/floe.ico` with 16, 32 and 48 dots as plain pictures and 256 as a PNG, and prints the line `<link rel="icon" href="data:image/png;base64,...">` for `index.html`. Both are kept in the repository, and a test compares them with the code.

## 4 Sound

Ten short sounds and one quiet piece of music, all made by code when the game starts. No sound file. 48,000 pairs a second, whole numbers of 16 bits, left and right. What makes each one up stands in `floe/sounds.blood` and `floe/music.blood`.

### 4.1 The ten sounds

Each is one to eight tones and some noise. A tone glides from one pitch to another and fades to a hundredth; it is there within 2 ms and ends in 2 ms, so nothing clicks. Noise is there within 1 ms and is cut off above a pitch that may move.

| | Length | What it is | Heard at (of 256) | |
|---|---|---|---|---|
| puff | 260 ms | breathing in: noise that gets brighter, over a tone that climbs | 90 | |
| dash | 200 ms | a whoosh | 130 | |
| bump | 130 ms | two soft bodies: a low tone and a tap | 70 and half of `hit` | lower the harder: pace 320 less half of `hit`. A middle tone lies in it for the speaker of a phone, which has no low ones |
| splash | 520 ms | a slap, a wash, three bubbles | 220 | |
| snowball | 110 ms | a soft pat | thrown 60, hit 170 | pace 380 and 230 |
| creak | 340 ms | five ticks of ice under strain | 90 | pace 220 to 300, by the piece |
| crack | 260 ms | a snap and a low thud | 130 | the same |
| count | 260 ms | a small wooden bar | 150 | the start an octave higher, a draw at 170 and pace 160 |
| bell | 700 ms | a fish. Three at once, 256, 322 and 383, for the match | 190; three at 130 | |
| click | 35 ms | a step in a menu | 160 | |

- What this player's own animal does or suffers is heard at 256.
- In the lobby everything else is heard at 90/256 of that, because nothing is at stake.
- Where it happens is heard: 90 units of the world move a sound by 1/256 to the side, so the edge of the floe is at about two thirds.
- The three bells of a match are a chord: a third and a fifth above.

### 4.2 Music

A waltz of 16 bars for a music box and a soft bass, 72 beats a minute, so it begins again after 40 seconds. Three voices: a tune, one bass note for each bar, a pair of notes on the second and third beat. It plays all the time, in the lobby and in the match, and never changes. How it is written down: [part C](#c-the-tune).

**What sounds at a moment depends on that moment alone.** `music(at, pairs, loud)` works out any piece of it from nothing, so it does not matter how large the pieces are in which the machine asks, and a test can say so.

### 4.3 Mixing

`screen/mixer.blood`: `Mixer.new(sounds)`; `Mixer.play(sound, loud, side, pace)`; `Mixer.mix(under)` gives the next pairs, as many as `under` has, the music or silence; `Mixer.send()` gives the machine as much sound as it wants, for a game without music. Ask in every picture, also when the machine wants nothing: after 30 times without any, nobody listens, and what was to sound since then is forgotten, not made up for.

At most 12 sounds at once; a thirteenth takes the place of the one nearest to its end. The sum is cut at 32,767. The test "ten sounds never clip" plays all ten at once at 256, with the music, and wants a largest number below 32,767. For that all are made quieter in `Draft.done`, by one factor, 0.66, and some of them upside down, so that the loud places of two do not add up. All ten at once reach 0.86 of the full height, the music at its loudest 0.13 *(measured)*. A pace is 64 to 1024, 256 as made; between two pairs the mixer takes what lies on the line.

**Settings.** Sound 0 to 4, 3 to begin with; Music 0 to 4, 2 to begin with. Four small squares show it. 0 is silence. Both are kept on this machine (6.8).

### 4.4 How it gets out

The game asks once a picture how much the machine wants, `Screen.hungry()`, and gives exactly that much, `Screen.sound(pairs)`.

| | In stock | How |
|---|---|---|
| A window | 75 ms, 25 more each time it ran dry, at most 200 | `waveOut`, 16 blocks that go round. Not fewer than 800 pairs at once, and not more than 1,600, because a call takes 1 to 2 ms *(measured)*. What was just given counts as in stock (`Supply.waiting`), else at 30 pictures a second a healthy device would be given up. It is given up only when something waits and nothing has played for a second, and tried again 2 s later |
| A page | 60 ms | one `AudioBufferSourceNode` after the other, at most 4,800 pairs a call |
| A test | takes 800 pairs each time and throws them away | `screen.Acted` |

75 ms never ran dry with silence, 50 ms did in every fourth look; in Chrome and Edge 60 ms had no gap in 9 seconds *(measured)*.

**A page may only sound after the player has done something there** *(read: MDN, autoplay)*. So `page.js` makes the `AudioContext` in the first key press, lifted finger or button of a gamepad, and until then `hungry` is 0. That press takes 64 to 115 ms, because the browser makes its sound then *(measured)*. The game asks nobody and explains nothing: the first press is needed anyhow. The lobby is silent until then. With the ring switch of an iPhone on silent the page is silent *(read: WebKit bug 237322)*. That is right: the player wanted silence.

**A phone that is put away is silent**: some browsers play on in the pocket *(read: the bug lists of the browsers)*. While the page is hidden `page.js` stops the `AudioContext`, if the main pointer of the machine is a finger, and as soon as the page is seen again it goes on, without a press. Behind another tab of a PC and in a minimised window the music plays on.

**No test makes a sound.** `screen.Acted` has no way out. `window.Hidden` never opens the device: `hungry` is 0. Browsers in tests run with `--mute-audio` (`tools/browser`). Sound is heard only by a person who starts the game.

## 5 The service Screen

Everything a game asks of a machine: pictures and sound go out, presses and text come in. The package `screen` has the service, the picture, the letters, the mixer and the layer for tests. It belongs to the library.

`screen/screen.blood` has the service `Screen` with a comment for each call: `next`, `view`, `hands`, `seen`, `show`, `hungry`, `sound`, `copy` and `typing`; and the types `Hands`, `Finger`, `By` (Keys, Gamepad, Fingers) and `Sent` (Copied, Asked, Failed). What a machine cannot do does nothing. `hands` is asked once a picture and handed on: the stick, `button` and `fingers` are how things stand now, all else counts what came since the last call, so that nothing is lost and nothing comes twice. Asked a second time in the same picture, it has no presses any more.

| Layer | For |
|---|---|
| `window.Live(title)` | a window on Windows |
| `window.Hidden(title, strokes, leans)` | the same window in tests: never seen, never heard |
| `page.Live` | a page |
| `screen.Acted(stage)` | tests without any machine |
| `screen.Screen.Closed` | the default: `next` says `false`, so a game without a layer ends at once |

The loop of a game in a window is `while screen.Screen.next() { .. }`. In a page the browser calls the game once a picture, and nobody calls `next`.

### 5.1 Presses

| | Keyboard | Gamepad | Page: `code` | Glass |
|---|---|---|---|---|
| stick | arrow keys; W A S D by their place on the board | left stick, D-pad | the same | the game's own (6.7) |
| `button` | space bar | A, X | `Space` | the game's own |
| `yes` | space bar, Enter | A | `Space`, `Enter`, `NumpadEnter` | |
| `back` | Escape | B | `Escape` | |
| `menu` | Escape | Start | `Escape` | |
| `text` | Ctrl+V, and letters while `typing(true)` | | paste, and the field | the phone's keyboard |
| `taps` | mouse button | | mouse button | a finger lifted within 12 px of where it came down |
| `up`, `down`, `left`, `right` | the keys of the stick; each notch of the mouse's wheel is one row up or down | D-pad, and the stick once it leans past half of its way | the same | |
| full screen | F11, Alt+Enter | | the browser's own | |

- **By their place**: W A S D are a cross on every keyboard, whatever is printed on them. Windows gives the place as a scan code, 0x11, 0x1E, 0x1F, 0x20, a browser as `event.code`.
- **A press lasts at least 25 ms**, also if the key was down for one: in a window every key and button, in a page the button and the fingers. A tick is 16.7 ms, so no tick misses it. All else in `Hands` that counts presses stands in one answer only: what a game puts into its pad it holds down itself until the match shows it (8.3).
- **While letters are typed** the space bar and W A S D are letters. Arrows, Enter and Escape work on.
- **The stick's dead zone** is 7,849 of 32,767 *(read: Microsoft, XINPUT_GAMEPAD)*, cut out as a circle, then evenly up to 127. Keys win over the stick.
- **All gamepads count as one**: every button of each, and the stick that is pushed farthest.
- **The mouse** is told only when it has moved. A click goes by the last picture that was shown. The wheel gives one row for each call of `hands`; at most ten wait. A page counts 60 of the roughly 100 that a browser gives for a notch as a row.
- `by` is what was used last. The game shows its signs.
- **Another hand than before**: whether the rows are laid out for fingers (`View.touch`) changes only behind the first tap or click. It was meant for the row that stood there when it came down. A finger that moves on is no tap, and a key points at no row: there it changes at once.

`screen/hands.blood` has `Hands.of`, `lean` and `cut_dead_zone`: pure, and the same for a window and a page.

**Less motion** (`View.calm`): a page asks `prefers-reduced-motion`, a window the setting "Animation effects" of Windows (`SPI_GETCLIENTAREAANIMATION`). Both are asked for every picture, so a change counts at once.

### 5.2 A window

`window/window.blood`: the layer `Live(title)`, and for tests `Hidden(title, strokes, leans)`: a real window with a real picture that nobody ever sees. It makes no sound, leaves the clipboard alone and looks neither at the real keyboard nor at real gamepads: `strokes`, each a `Stroke { turn, key, down }`, are posted to the window as Windows posts keys; `leans`, each a `Lean { turn, buttons, x, y }`, stand in for what XInput would say. `turn` counts the calls of `next`, from 1. What only a window that is shown can prove, the tests of `window` try on a desktop of their own, which Windows never puts on the screen. There the graphics driver refuses `wglMakeCurrent`, so two things stay for a person: that the window comes with its first picture, and the box about a missing driver.

In `main`: `provide { window.Windows, window.Live("Floe") } { floe.play() }`. `window.Windows` is a bundle of all functions of Windows that it uses. The tests of the package `window` name them one by one, `User32, Kernel32, Memory, Gdi32, OpenGl, XInput, WinMm, Own`, because they want another layer of `Device`, the small service between the 16 blocks and `waveOut`. In the bundle that is `Loudspeaker`. In tests it is `Mute`, with which a test fails if somebody opens it, or a device made of memory.

**Two threads, so that a dragged window does not stop the match.** Windows holds on to the thread of a window for as long as somebody drags it, sizes it or has its menu open: it runs a loop of its own in there *(read: Microsoft, WM_ENTERSIZEMOVE)*. So the window has a thread that does nothing else, and the game never runs on it. While the window's thread stood still for five seconds, the game painted on and never waited 100 ms for a picture *(measured)*.

| The window's thread | The game's thread |
|---|---|
| makes the window, waits for messages, hands them to `window_proc`, destroys the window | paints, plays, sounds, reads presses, swaps the picture |

They share no memory. The window's thread tells the game's thread with `PostThreadMessageW`; the game's thread asks the window with `PostMessageW`, which does not wait.

| Message | From, to | Meaning |
|---|---|---|
| 0x8000 MADE | window to game | `a` is the window's handle, 0 if there is none |
| 0x8000 and Windows' own number | window to game | a key went down or up, a character, a mouse button, the wheel, the keyboard came or went, somebody wants to close. The window's thread sends the last one also when its loop has ended without END, because another program ended it |
| 0x8001 SHOW | game to window | the first picture is there: show yourself |
| 0x8002 END | game to window | destroy yourself |

0x8000 is `WM_APP`; from there to 0xBFFF the numbers are ours *(read: Microsoft)*. The number of the game's thread stands in memory of the window itself (`SetWindowLongPtrW`, 32 bytes extra: the thread, and where the window was before it filled the screen), because the window procedure has no other place to keep something.

**Beginning.**

1. The game's thread calls `PeekMessageW` once. Only then it has a queue to which others can post *(read: Microsoft, PostThreadMessageW)*.
2. It starts the window's thread, which registers a class (`CS_OWNDC`), makes a window with a frame, not yet shown, and posts MADE.
3. The game's thread makes the OpenGL context and keeps it for good.
4. `show` swaps the first picture, then posts SHOW. So nobody ever sees an empty window. Window and picture are there after 0.3 s *(measured)*.

If Windows makes no window or there is no OpenGL, a box says "This PC cannot show the picture. A newer graphics driver may help.", and the game ends. A hidden window shows no box. A PC without a graphics driver has Windows' own OpenGL 1.1: there the game runs, but a picture takes 18 ms at 1,280 by 720 and 36 ms at 1,920 by 1,080 *(measured)*.

**Ending.** The cross, Alt+F4: Windows sends WM_CLOSE, the procedure tells the game and says 0, so the window stays. `next` says `false`. The game ends its loop, the room says goodbye while the window still stands, the layer closes: speaker, context, END. The window's thread destroys the window, gets WM_DESTROY, calls `PostQuitMessage`, its loop ends, the game's thread waits for it.

**When the PC shuts down** or somebody signs out, no WM_CLOSE comes. WM_ENDSESSION with `wParam` 1 does the same: it goes to the game's thread, and the procedure returns only when END has come, after 2 s at most. It looks for it with `PeekMessageW` every 10 ms. As soon as it has returned, Windows may end the program *(read: Microsoft)*. Without this a friend's match would stand still as after a crash.

**Its size and place.** At first the largest multiple of 320 by 180 within four fifths of the desk, at least twice. It stays where Windows puts it, so two on one PC are both seen, and only moves in if it would hang over the edge. Never smaller than 480 by 320 with its frame. When it comes to a screen with another scale, it takes the place that Windows proposes. **F11** fills the screen: the frame goes, and the window gets the size of the monitor and 2 px more below its lower edge; again: back to where it was. With exactly the monitor's size some drivers would take the screen for this program alone and switch it over *(read: SDL, issue 12791; Godot, display_server_windows.cpp)*. `size()` takes the 2 px off again, and the picture begins 2 px higher. A window that fills the screen fills it anew whenever it is moved, comes back from being minimised, or the screen gets another scale or resolution: WM_MOVE, WM_SIZE, WM_DPICHANGED and WM_DISPLAYCHANGE, but never WM_WINDOWPOSCHANGED, which would call itself *(measured)*.

**The picture.** One texture of 1,024 by 1,024 dots, nearest dot, on one square, OpenGL 1.1. That is old and small, and every PC has it. Steam's overlay only lies on a window that is painted through a graphics library, and only while pictures keep coming *(read: Steamworks, overlay)*. All 4,665,600 dots of a window of 2,880 by 1,620 were right when they were read back *(measured)*. The swap waits for the screen, also while the window is hidden: 60 pictures a second *(measured)*. While the window is minimised `seen` says `false`: nobody paints, no swap makes the game wait, and `next` keeps 4 ms between two calls.

**What must not hang.** A key whose letting go was lost, because another window came to the front, is let go by `GetAsyncKeyState`. A place on the board counts only while bit 24 of the message is 0: the key that mutes the sound has D's number and that bit. A gamepad counts only while the window has the keyboard. An empty place for a gamepad is asked every 2 seconds, because asking costs time *(read: Microsoft, XInput)*. Windows does not count a gamepad as somebody who is there, so while one is used it is told every 30 s that PC and screen stay on. A sound device that plays nothing for a second although something waits in it is given up, and one is tried again 2 s later. If nothing waits, the game is only silent. A block of sound is freed only when `waveOutUnprepareHeader` has said 0.

**No console.** `floe.pc` links with `-Wl,/SUBSYSTEM:WINDOWS`. The icon is group 1 in the program (`floe.ico`), and the window asks for it by that number. Blood's own manifest makes the program aware of each monitor's scale and sets text to UTF-8 *(read: Blood, win_res.blood)*.

**No missing DLL.** Every program of Blood asks Windows for `VCRUNTIME140.dll`, which a fresh Windows does not have *(measured)*. `ffi: Ffi { windows: Link { libs: ["libvcruntime"] } }` puts that piece of Microsoft's into the program. It stands in `window/package.blood`, and in the packages of the programs without a window: `floe.house`, `meeting.server`, `steam.first`. `b run accept.bare.main` looks into the six programs that people get.

**The functions of Windows.** Each signature was compared with learn.microsoft.com in December 2026. `Memory` is the C runtime's `memcpy` and `memmove`, for what lies in memory of Windows. The structures are laid out as there: MSG 48 bytes, WNDCLASSEXW 80, WINDOWPLACEMENT 44, MONITORINFO 40, PIXELFORMATDESCRIPTOR 40, WAVEFORMATEX 18, WAVEHDR 48, XINPUT_STATE 16 *(computed)*.

| Library | Functions | What the documentation says that matters here |
|---|---|---|
| user32 | RegisterClassExW, CreateWindowExW, DestroyWindow, DefWindowProcW, PostQuitMessage | A window can only be destroyed by the thread that made it |
| | GetMessageW, PeekMessageW, TranslateMessage, DispatchMessageW, PostMessageW, PostThreadMessageW | `GetMessageW` gives 0 for WM_QUIT and -1 for an error. A queue holds 10,000. A message to a thread is lost while that thread is in a loop of Windows; ours only goes to the game's thread, which never is |
| | GetDC, ReleaseDC, GetClientRect, ClientToScreen, GetCursorPos, ShowWindow, SetWindowPos, GetWindowLongPtrW, SetWindowLongPtrW | The first `ShowWindow` may use what the starter of the program asked for. A new style counts after `SetWindowPos` with SWP_FRAMECHANGED |
| | GetWindowPlacement, SetWindowPlacement, MonitorFromWindow, GetMonitorInfoW, GetDpiForWindow, AdjustWindowRectExForDpi | The size field has to be set. The last two exist since Windows 10 version 1607 |
| | LoadCursorW, LoadIconW, GetAsyncKeyState, MessageBoxW | The highest bit says that the key is down |
| | SystemParametersInfoW | With 0x1042 it fills a BOOL: whether animations are switched on. It takes 8 µs *(measured)* |
| | OpenClipboard, EmptyClipboard, SetClipboardData, GetClipboardData, CloseClipboard | It needs a window. From SetClipboardData on the memory belongs to Windows. What GetClipboardData gives must be copied at once and never freed |
| imm32 | ImmDisableIME | No window for writing Chinese or Japanese opens over the keys that steer |
| kernel32 | GetModuleHandleW, GetCurrentThreadId, SetThreadExecutionState, GetTickCount64, Sleep, GlobalAlloc, GlobalLock, GlobalUnlock, GlobalSize, GlobalFree | Memory for the clipboard has to be movable (2) |
| gdi32 | ChoosePixelFormat, SetPixelFormat, SwapBuffers | A pixel format can be set once for each window. It needs WS_CLIPCHILDREN and WS_CLIPSIBLINGS |
| opengl32 | wglCreateContext, wglMakeCurrent, wglDeleteContext, and glGenTextures, glBindTexture, glTexParameteri, glTexImage2D, glTexSubImage2D, glEnable, glViewport, glClearColor, glClear, glBegin, glTexCoord2f, glVertex2f, glEnd | In version 1.1 a texture's sides are powers of two |
| xinput1_4 | XInputGetState | Empty places should not be asked in each picture |
| winmm | waveOutOpen, waveOutPrepareHeader, waveOutWrite, waveOutUnprepareHeader, waveOutReset, waveOutClose | A block may be taken back only once it is marked as played |

Messages of Windows that the procedure answers itself: WM_DESTROY 0x0002, WM_MOVE 0x0003, WM_SIZE 0x0005, WM_ENDSESSION 0x0016, WM_ERASEBKGND 0x0014 (says 1, so nothing flickers), WM_GETMINMAXINFO 0x0024, WM_DISPLAYCHANGE 0x007E, WM_SYSCOMMAND 0x0112 with SC_KEYMENU 0xF100 but for Alt and the space bar (else Alt or F10 would open a menu in mid-match), WM_DPICHANGED 0x02E0. It hands on WM_SETFOCUS 0x0007, WM_KILLFOCUS 0x0008, WM_CLOSE 0x0010, WM_KEYDOWN 0x0100, WM_KEYUP 0x0101, WM_CHAR 0x0102, WM_SYSKEYDOWN 0x0104, WM_SYSKEYUP 0x0105, WM_LBUTTONDOWN 0x0201, WM_MOUSEWHEEL 0x020A (a notch is 120, fine wheels send parts of it). All else goes to `DefWindowProcW`.

**With Steam.** Steam wants its session before the graphics context is made, or its overlay does not find it *(read: Steamworks, overlay)*. So in `floe.pc` the ways stand in an outer `provide` and the window in an inner one: `floe/pc/main.blood`.

### 5.3 A page

`page/page.blood`: the layer `Live`; `address()`, where this page came from, such as "https://play.example.org", where the meeting server is, too; and the service `Page`, the functions of `page.js`: `page_glass`, `page_hands`, `page_text`, `page_show`, `page_hungry`, `page_sound`, `page_copy`, `page_typing` and `page_address`.

`page/page.js` decides nothing. `play(address, ...parts)` fetches the module, gives it the functions above and those of `parts` (the ways' `lines`), calls `start()` once and then `frame(game)`. It returns three functions for tests: `tell(what)` and `known(ticks)` ask the module, `late()` says how many calls into the module took longer than a tenth of a second.

| When | It calls |
|---|---|
| for each picture | `frame` |
| on a key press, a lifted finger or mouse button, a paste | `frame` at once, too: browsers let only a player's own press open a keyboard, a window for sending, or the sound *(read: MDN, user activation)* |
| while nobody sees the page: it is hidden, or for 200 ms no picture was due | `frame` on each beat of a worker, every 16 ms, and when something has come in. Behind another tab a page gets no pictures, a worker keeps its beat of 60 a second *(measured)*. On a PC whose processor is full Windows lets the hidden page wait all the same, as long as it likes (10). In a frame of another page that was scrolled out of sight it gets none either, and does not count as hidden *(measured)*. `seen` says `false`, so nobody paints |
| on `pagehide` | `leave(game)`: goodbye at once. Chrome and Edge still send what a page hands over in that moment *(measured)* |
| on `elsewhere`, which `web.js` sends when a newer tab on this phone is the player now (`ways.md`) | `leave(game)`, and "Another tab has the game now. Tap to go on here." in place of the picture. A tap loads the page anew: it goes back to its match, and the newer tab is the older one now |
| on `pageshow` from the browser's store | it loads the page anew, because its match is gone |
| when the page is covered or loses the keyboard | keys, buttons and fingers count as let go |

- **One canvas**, `getContext('2d', { alpha: false })`, asked for only with the first picture, else a black box stands there while the game loads; `putImageData` with the picture's own memory, made larger by the style with `image-rendering: pixelated`. The margin gets the colour of the picture's first dot.
- **Sizes** go through `devicePixelRatio`, so one dot of the picture is always a whole number of dots of the glass. Places are rounded down, not towards zero, so a finger just left of the picture is not in its column 0. A picture of any size is shown whole.
- **`page_copy`**: with rows for fingers and `navigator.share` the phone's own window for sending: `Asked`. If the phone refuses that window (`NotAllowedError`), the next press copies. Else the text goes into a field of its own, is marked, and `document.execCommand('copy')` is called inside the same press. It answers at once: `Copied` only if it said yes. If it said no, `clipboard.writeText` is tried as well, nobody waits for it, and the answer is `Failed`: the game shows the code. The browser inside a chat app has no window for sending and may refuse the clipboard *(read: MDN and issues of others; not tried on a phone)*.
- **`page_typing`** puts the focus into one field that nobody sees, 1 px, and takes it away again. What the phone's keyboard makes of the text comes as so many characters 8 and the new text. Its Enter is no other hand than the finger before: `by` stays.
- **No page may leave its own keys to the browser**: arrows and the space bar would move the page. `touch-action: none`, no selecting, no menu for a long press.
- **A gamepad** counts if the page is allowed to ask for one (in a frame of another page it may not be, and goes on without), if its mapping is `standard` and the page has the focus: button 0 `button` and `yes`, 1 `back`, 2 `button`, 9 `menu`, 12 to 15 the D-pad, axes 0 and 1 the stick *(read: MDN and W3C, Gamepad)*. A button that goes down turns on the sound, too. Chrome counts it as a press of the player; Firefox and Safari want one key, click or tap for that *(read: Chromium; the HTML standard)*.
- **The screen stays on**: `navigator.wakeLock?.request('screen')` at the first press, and again at each `visibilitychange` to visible while none is held. If the browser says no, the next press asks again. Without it a phone in the lobby would lock itself.
- **Back does not leave the match.** On Android a thumb that pulls in from the edge means Back, and the left half of the glass is the stick. So at the first press `page.js` puts an entry of its own into the history. The two entries have names, 'below' for the one that was there and 'here' for its own; an entry without a name (`null`) is a link that somebody has opened in this tab. That is for `web.js`, which takes nothing else for one (`ways.md`), because the lower entry keeps the code of the first press for good. On `popstate` to 'below' it puts its own there again, with the present code behind the `#`, and tells the game `menu`, as Escape does. Back twice without a press in between leaves: Chrome passes over entries that were made without a press *(read: Chromium)*. A `touchstart` less than 20 px from the left or right edge gets `preventDefault()`, on every phone, so that the browser does not take the thumb for its own gesture.
- **An error** in the module puts "Something went wrong. Please load the page again." in place of the picture and stops for good.

**`floe/page/index.html`.** One `canvas` in one `main`, one `input` that nobody sees, a style of a few lines, the icon as text, `<!-- Whose work is in here: notices.txt -->`, a `preload` for the module, and one script. `viewport` is `width=device-width, initial-scale=1`, without `viewport-fit=cover`, so nothing lies under a phone's notch. The height is `height: 100%; height: 100dvh`, because an older browser does not know the second. `main` has `touch-action: none; user-select: none` and what Safari wants for the same, the `canvas` `image-rendering: pixelated`. Until the first picture is there, the animal of the icon bobs in the middle (it stands still for whoever has asked for less motion), and after 15 s "The game is still on its way. If nothing comes, load the page again." stands under it. The style alone does both, and takes both away: with its first picture the `canvas` gets a `style`. The page of the small game says "Loading ..." in the same way, from the beginning.

**A page that cannot start says so.** The script loads `page.js` and `web.js` with `await import(..)` inside one `try`, together with `play`. Whatever fails there puts a sentence in place of the picture: "This browser is too old for this game." if it has no `AbortSignal.timeout`, else "The game could not be loaded. Please load the page again." An `import` at the top of a script would leave an empty blue page. The least versions are Chrome and Edge 108, Firefox 101, Safari and iOS 16 *(read: MDN; not tried)*. With `?known` behind the address the page computes the known match and says "The same." or "DIFFERENT.", and how long it took.

**How large it is.** `floe.wasm` has 998 KB with `--opt=z` and 1,889 without, `page.js` 16, `web.js` 11, `index.html` 3. The first picture is there after 1.0 to 1.2 s on the PC, after 1.4 to 2.2 s over a fast mobile line and 6.6 to 8.0 s over a slow one *(measured when the module had 876 KB, both lines made up by Chrome)*. With `--opt=z` a call into the module takes about a fifth longer, and over a slow line the first picture comes seconds earlier.

**`floe/page/exports.blood`** has what `page.js` calls: `start()` gives the number of a game, `frame(game)` does everything that belongs to one picture, `leave(game)` says goodbye to the others. All that lasts lies in one box between two calls. For tests: `tell(game, what)`, one number about a running game, and `known(ticks)`. What the numbers mean stands in the comments.

The clock, chance and the shelf of a page come from `web.page.Browser` (`ways.md`), because the ones of `std` ask for functions that no browser has: with them the page did not start *(measured)*. The test "the page's module asks for nothing that the two scripts do not offer" (`ways.md`) holds for `floe.wasm` as well.

### 5.4 Tests

`screen/stage.blood`: `Stage`, what the player will do and what the game did, and the layer `Acted(stage)`.

A test puts hands in, lets the game run and looks at what came out. The hands are taken one after the other, one for each picture. When none is left, the last one stays as it lies, without its presses, taps and text. Painting is nearly all the work of a picture, and a match on made-up time has about 15,000 of them. With `looks: 60` one in a second is painted. Whoever looks less often than that is away, and a match that they play alone waits (6.1). `next` waits 8 ms on the clock that the test provides.

`screen/png.blood`: `png(dots, wide, times)`, a picture as a file. With it a test keeps what a player saw, for whoever has no window: the guide does it with `Stage.dots` (first-game.md, part 5), `floe.tools` with the known moments and the icon.

## 6 Screens and words

There is no title page and nothing to load. Whoever starts Floe stands on the ice at once, with three bots that already play about. To the left the menu; Enter begins.

### 6.1 One frame

`floe/game.blood`: `play()`, the whole game in a window, returns when the player leaves it. `Game.new(quits)`: whether the player can end the game from its menu; a page says `false`. `Game.frame(room)` does everything that belongs to one picture, and gives `false` when the player wants to end the game:

1. The menu takes the presses that it wants, and what its rows mean is done (6.3).
2. The room gets the rest, as a pad. Then wishes that have come true are let go, and the game looks whether a match has begun, ended or gone still.
3. Sound: what the match has just told, over the music.
4. The picture, if anybody can see it.

In a window `floe.play` calls `Game.frame` until the player quits. In a page `frame` calls it (5.3). It is the only place where hands, room, sound and picture meet.

**Wishes are held down.** "Play" and "End match" do not do anything by themselves. The game holds `start` or `stop` in the pad until `room.sure()` shows that it has happened. So nothing is lost on a bad line. Both are let go when this player gets into another match.

**`stop` ends the match for everybody in it.** So where only one player is to go back to the lobby, it is held only in a match with nobody else in it: no other seat is taken. That is the way back to the lobby after "Leave" and for whoever was sent out. Whoever leaves the room of another machine is still in it until the goodbye is through (`room.md`, part 6.6), and until then what they hold down counts there.

- `goal` and `bots`: what the world has. This player's own ones only while they are first at the table and have just changed them or started the game (1.1).
- `host` is held by the player for whom `Player.host` is true. Who is first at the table the screen finds out in the same way as the rules: whoever is here and has `Player.host`, else the lowest seat that is here.
- `pause` is held in a match that somebody plays alone: while a menu is open, and once `seen` has said `false` for more than 60 pictures in a row, about a second. So whoever puts the phone away, looks at another tab or minimises the window finds the round where they left it.
- While a menu is open the stick and the button belong to the menu, and the animal stands.
- When a match begins, an open menu closes: hands on the animal.

### 6.2 The pages

| Page | Rows from the top | |
|---|---|---|
| Home, in the lobby | **Play** (first at the table only), **Invite**, **Join** (alone only), **Settings**, then **Leave**, or **Quit** when alone (not in a page of a browser) | It is always there, a column at the lower left; upright at the foot, the first row across, the others in pairs |
| Home, in a match | **Continue**, **Invite**, **Settings**, **End match** (first at the table, with others), **Leave** | Opened with Escape, Start or the sign with three bars |
| Home, looking or on the way | **Play** (first at the table) or **Continue** (in a match), **Stop**, **Settings** | |
| Home, while the line is down | in a match **Wait**, **Play on without them**, **Leave**, **Settings**; in the lobby **Leave**, **Settings** | It comes by itself after three seconds (6.6) |
| Invite | **Steam friends** (with Steam), **Copy link** or on glass **Send link** (if there is a link), the name of everybody who is here, **Back** | Above the rows the code, twice as large: "ABCDE 23456". Without a code the sentence that says why |
| Steam friends | the names of friends who are online, **Back** | Without a name in it: "No friend is online.", or as long as nobody can come in over Steam the sentence that says why |
| Join | a field, **Go** (if something stands in it), friends whose match one can join, **Anybody** (with Steam), **Back** | The field says "Link or code" until something is typed, and takes up to 200 characters. Upright it stands at the top, because a phone's keyboard covers the foot |
| Settings | **Sound** and **Music** with four squares, **First to** 3, 5, 7, **Bots** Normal, Easy, Hard, None, **Back** | The last two change only in the lobby, and only for the first at the table; for everybody else they are pale |
| a person | their name above, **Remove**, **Ban** (for whoever opened the match), **Back** | |

- **Keys, gamepad**: one row up or down, round at the ends; left and right change a setting; `yes` takes the row, `back` goes one page back, `menu` closes. A stick that leans over counts as a press as well (5.1), and still moves one row, not two. One that is held moves on after 0.4 s, then every 0.12 s.
- **Mouse, finger**: a click or tap takes a row, also in the lobby, where the menu is not open. The mouse marks the row that it is moved to; one that lies still leaves the mark to the keys. The wheel moves the mark.
- **In the lobby a finger or a click closes the menu when it is back on the first page**: the rows stand there anyway, and thumbs, arrows and space bar are the animal's again. The menu of a phone also closes when somebody else ends the match. Whoever came with keys or a gamepad stays in the menu until `back` or `menu`.
- **The mark stays with its row** when people come and go. On Invite it goes from Back to the link as soon as there is one.
- **Nothing by mistake.** A press that was meant for Robin must not send Alex out. So:
  - If the marked row goes away, and when the page of a person opens or closes, no row is taken for half a second.
  - A menu that comes by itself (6.6) takes no row for a second.
  - When rows have changed without the player's doing, because people came or went, a line broke or a match ended, a tap on a row that cannot be taken back counts for a second only if that row stood there before: Play, Play on without them, End match, Leave, Quit, a friend, Remove, Ban.
  - If the menu opens while the stick leans, the stick has to rest once before it moves the mark.
- **Start, Start**: the button of a gamepad that opens the menu on "Play" also takes it. Only a gamepad's: Back on a phone comes as `menu` too, and twice of it begins nothing.
- **In the lobby the space bar belongs to the animal**, only Enter begins. The row "Play" shows the sign of the Enter key.
- **In a page the first press also turns on the sound** (4.4).

A sheet lies to the left of the floe, 6 px from the edge, 140 px wide; upright at the foot. Rows are 15 px high, 22 for fingers: 44 points on a usual phone. More rows than fit scroll with the marked one, and only when it would leave the sheet; the list fades where it goes on. The name of a person has the colour of their hat. For fingers all rows of all pages always fit.

### 6.3 What a row does

| Row | The room | |
|---|---|---|
| Play | holds `start` | |
| Invite | `admit(.Friends)` as soon as the page opens: friends can come in, and whoever has the link | The door opens before anybody is asked. So a link that is copied works at once |
| Steam friends | `invite()`: Steam's own window, if there is one. Beside it our list, which works without | |
| a friend's name | on Steam friends `invite(id)`, "Invited."; on Join `join(place)` | |
| Copy link, Send link | `Screen.copy`: "Copied.", or the phone's own window, or "It could not be copied. The code is ABCDE 23456." | |
| Go, or Enter in the field | `join(what stands there)` | |
| Anybody | `seek()` | A match that somebody else opened to everybody, or this one, opened to everybody. Only Steam has a list of them (`ways.md`), so without a way over Steam the row is not there. As soon as somebody has come, the door goes back to `admit(.Friends)`: else the next stranger would be there a moment after one was sent out |
| End match | holds `stop`: everybody is back in the lobby | |
| Leave | `leave()`, and once this player is out, `stop` (6.1): alone in the lobby. The others play on, and nobody comes along, also while the line is down | Whoever is alone in a match of their own only holds `stop`, and their door stays open: they have invited somebody, have played a round against bots meanwhile, and the friend taps the link when they are back in the lobby |
| Stop | `leave()`: no longer looking, or on the way. This player stays where they are, and their own match goes on | |
| Wait | closes the menu | |
| Play on without them | `play_on()`: the same world goes on, bots play for the missing. Whoever stood still as well and hears of it comes along (`room.md`) | If the line is back a moment before the press, nothing happens |
| Remove, Ban | `kick(seat)`, `ban(seat)` | |
| Quit | the game says goodbye and ends | |

**Which link.** The way "Link" goes first: its link opens the game in a browser, so it works for everybody. If it has none, the address of plain UDP. The code is what stands behind `#`.

### 6.4 The words

Every text of the game stands in this part, in 3.11, or comes from the room and the ways. No others are shown. "Penguin", "Fox", "Walrus" and "Seal" stand for people without a name, or with one that our letters cannot write. Nobody types a name.

| Where | Texts |
|---|---|
| rows | those in bold above |
| headings | "Invite", "Steam friends", "Join", "Settings", a person's name; in a match "Floe" |
| told for 4 s | "Copied.", "Invited.", "It could not be copied. The code is ABCDE 23456.", and why this player is out of a match, for example "This match is full." |
| the page Steam friends | "No friend is online." |
| the foot | "Kim starts the match." for everybody but the first at the table; "Waiting for the others."; "Again?" with the sign of the button |
| the page, until its first picture | after 15 s "The game is still on its way. If nothing comes, load the page again." |
| the page, in place of the picture | "Something went wrong. Please load the page again.", "The game could not be loaded. Please load the page again.", "This browser is too old for this game.", "Another tab has the game now. Tap to go on here." |
| a window that cannot be made | "This PC cannot show the picture. A newer graphics driver may help." |

### 6.5 In a match with friends, in the fewest steps

| | Whoever invites | Whoever comes |
|---|---|---|
| **Both on Steam** | Escape or Start, Invite, Steam friends, the name | takes the invitation in Steam, or "Join Game" on the friend's name. If the game is not running, Steam starts it, and they are in the match |
| **A PC without Steam** | Invite, Copy link, and paste it into any chat | opens the link: the game is there in the browser, and they are in the match. No name, no account, no download. Or they press Ctrl+V in their own Floe |
| **A phone** | Invite, Send link: the phone asks where to | opens the link. The first tap also turns on the sound |
| **Over the phone, by voice** | Invite, and read out the code | Join, type the code, Enter. Small letters, blanks and "-" are fine |
| **Nobody at hand**, both on Steam | Join, Anybody | the same |

- **A pasted link or code joins from anywhere**, also in mid-match: if a text is pasted that is a code, or has at least 6 characters and no blank in it. The present match goes on until the other one is there, and stays if that fails. Letters that are typed count only in the field, and only after Enter or Go.
- **The link of a page stays in its address**, so loading it again leads back to the same seat (`ways.md`).
- **Where the link leads**: to the page on the meeting server that the game was started with, `--meeting`. Until there is a public one it is `http://127.0.0.1:8787`, and only this PC can open it.
- **Whoever comes in** in mid-round has the animal of a bot at once (1.6).

### 6.6 When something goes wrong

One line at the foot of the floe, and never more than one: what goes wrong, else what was told last, else on whom everybody waits. What the open menu says already is not said there again.

| What happens | What the player reads | What they can do |
|---|---|---|
| A search, a way to another match | "Looking for other players ...", "On the way to the other match ..." | play on meanwhile; Stop |
| A search while Steam is not there | what its door says in place of "Looking for other players ...", such as "Steam is not running. Start it and it will be found." The search goes on. Not "Nobody can join just now.": that is Steam's word while this player is on the way to somebody whom the search has found | what the sentence says; Stop |
| They are not let in, or sent out | for 4 s the sentence of `why.told()`, such as "Nobody is in this match just now, or the code is wrong." (`room.md`) | Whoever was only refused goes on where they were. Whoever was in the match is alone in the lobby |
| **The line is down** | as soon as the room says `Retrying` (`room.md`, part 2.1): "The line is down. Trying to get back in ..." The match stands still. After three seconds the menu comes by itself, with **Wait** marked. In the lobby it does not: its rows are there anyhow, and "Leave" would be marked under a thumb that dashes | wait: the menu goes when the match goes on. Or **Play on without them**, or **Leave** |
| Somebody else's line is down | their name with "...", a bot plays for them | |
| Somebody leaves | their name is gone, a bot has their animal. No message: everybody can see it | |
| The host leaves | nothing. The match goes on. After a crash of the machine that held the room it may stand still for a moment: how long says `room.md`, part 6.7 | |
| Their own game crashed, and they start it again | the game goes back to the match by itself, a few seconds after the start (`ways.md`, "Back after a crash"). If the match is over by then, nothing is said | nothing to do |
| They open the link in a new tab of their phone | in the old one "Another tab has the game now. Tap to go on here." | play on in the new one, with the same seat, or tap the old one and play on there |
| Steam, the meeting server or a port does not work | on the page Invite only: the row is missing, or the sentence of that door stands where the code would be. Steam's stands on the page Steam friends, and at the foot of a search | The game plays on without that way |
| Two games do not compute the same | "The two games do not compute the same. Are both up to date?" | |

Why the menu comes by itself: the match stands still, and only the player may decide that it goes on without the others (`docs/DECISIONS.md`, 10). They must not have to look for that. "Wait" is marked, so somebody who is just pressing the button gives nothing up.

### 6.7 Fingers

`screen/touch.blood` has the stick for every game: `Touch.new()`, `Touch.read(fingers, view, corner) -> (x, y, pressed)`, asked once a picture, and `Touch.paint(picture, colour, hints)`.

- **The left half is the stick.** It is wherever the thumb comes down, 14 px of the picture to each side; if the thumb slides farther, the stick comes along. Less than 4 px count as nothing.
- **The right half is the button.** The round sign is only a hint, the whole half counts.
- **The upper right corner**, 40 by 40 px, is the menu during a match. Floe paints its three bars itself. In the lobby all rows of the menu stand in the picture anyhow, and the corner is the button like the rest of the right half.
- **In the lobby a tap on a row is a row.** A finger that comes down on a row on the right half is no button, wherever it slides, or the animal would dash whenever somebody taps. One that comes down on a row on the left half steers as well.
- **A finger does what it came down for** until it is lifted.
- In a match the signs rest at 38 px from the lower corners. They are painted by the game, so they are part of the picture and of the tests.

### 6.8 What is kept

One line of text in the shelf `taste` (`net.Shelf`, a folder on a PC, the browser's store in a page): "sound 3 music 2 goal 0 bots 0 knows 0". `knows`: 1 has walked, 2 has dashed; with 3 the signs never come again. What cannot be read counts as not written. The key that says who somebody is lies beside it and belongs to `net`.

A second Floe on the same PC finds the folder locked. It is another person and keeps nothing (`ways.md`).

### 6.9 The achievement

The service `Prize` in `floe/game.blood` has one call, `won()`: this player has won a match in which at least one other person played. Without a layer nothing happens.

Called once when a match is won in `room.sure()`, by this player, with at least one other person in it. `floe.pc` gives it `ACH_WIN_ONE_GAME`, the achievement of the number 480 that Valve lends to everybody for trying things out *(assumed; 10)*. Everywhere else nothing happens.

### 6.10 Starting the programs

| | |
|---|---|
| `floe.exe` | `[--meeting https://play.example.org] [--port 4433]`, in any order. `std.sys.Env.arg(0)` is the first word behind the program's name, so whoever reads a command line begins at 0. Without anything: the meeting server on this PC, no address. Steam is there if Steam started the game, or a person with `tools\steam\first.cmd floe.exe` (`ways.md`, "The first real session") |
| the page | the address of the meeting server. With `#CODE` behind it, straight into that match. With `?known` it computes the known match and says "The same. 1234 ms" or "DIFFERENT. 1234 ms" |
| `floe-server.exe` | see `ways.md`, "The server program". It prints a line for each way in, such as `room 1  Address: 203.0.113.7:4433/ABCDE23456` |
| `whole.exe` | for tests only: a player without a window, and the proofs (7.4) |
| `floe-tools.exe` | `pictures`, `match`, `rounds 10000`, `icon`, `page` (3.14, 7.2, 7.5). Without a word it says so and ends with 2 |

## 7 Tests

How a test is run stands in [checks.md](checks.md), part 1. The names of tests are the names in the code. No name stands twice in the whole repository, because the hunt for planted bugs calls each test by its name alone. Only the game of the stranger (8.6) may repeat the names of the guide: the hunt wants at least so many passes, so that does no harm.

### 7.1 How they run

| Kind | Where | What stands below the game |
|---|---|---|
| The rules, the picture, the sound, the menu | `floe/rules`, `floe`, `screen` | nothing: a world, hands or a picture goes in, something comes out |
| Whole games on made-up time | `floe/whole` | the real room, ways and menus on `pretend.Town`, `pretend.Steam`, `pretend.Browser`, with `screen.Acted`. An hour takes as long as the processor needs for it |
| A window | `window`, `floe/whole` | real Windows. `window.Hidden`: a real window that nobody ever sees. What only a window that is shown can prove (its first picture, F11, Alt and F10, the clipboard) happens on a desktop of its own, which Windows never puts on the screen. It has no keyboard, and a clipboard of its own |
| Programs beside each other | `floe/whole`, `games/stars` | real UDP and real web lines on 127.0.0.1, on ports that the system picks |
| Real browsers | `floe/whole` | Chrome and Edge without a window, through `tools/browser`. The browser stands in the test itself, everything else is a child in a job of its own (`own_group: true`), so nothing outlives a test |

- One test: `.\b test --exact -k "its name"`. The whole run has no filter, so nothing in it lasts ten minutes. What does is a command of `whole.exe` (7.4) and runs in the acceptance.
- **No test makes a sound, shows a window, takes the keyboard's focus, touches the clipboard of whoever sits at the PC, sends keys or a mouse to anything but its own window, or listens on another address than 127.0.0.1.** `screen.Acted` has no way out for sound, `window.Hidden` never opens the device, browsers run with `--mute-audio`.
- A test may take two minutes: `b` says so, because Blood's own 30 s *(read: Blood, runner/test_exec.blood)* stop a right test on a busy PC. Whatever needs more says it with `@timeout`. Whole games paint one picture a second (`looks: 60`, 5.4), because in a dev build painting costs far more than all the rest.
- Tags: `browser` for those that start one, `rules` for the tests that also run with `--engine vm`: Blood then refuses every way to time, chance or a file, also in a branch that never runs. Tags are there to run such tests alone, never to leave them out.
- Two rules of the linter bite here: `unwired_export` (a function that only tests reach: make it `priv` where the test stands in the file beside it) and `assertless_test`.
- Tests that name a program need it in `out`. It is built first:

```
.\b run floe.tools.main -- page
.\b build --release --target wasm32-unknown-unknown --emit cdylib --opt=z floe.page -o out/page/floe.wasm
.\b build --release --target wasm32-unknown-unknown --emit cdylib --opt=z stars.page -o out/stars/stars.wasm
.\b build meeting.server.main -o out/meeting.exe
.\b build floe.house.main -o out/floe-server.exe
.\b build floe.whole.main -o out/whole.exe
```

  Without the program the test says "out/whole.exe did not start: ... Build it first. If it was just built, Windows Defender may have taken it away." The test of a planted bug never needs one.

### 7.2 The rules

| File | Shows |
|---|---|
| `floe/rules/rules_tests.blood` | a tick takes everything from its world and the seats. Tag `rules` |
| `floe/rules/tick_tests.blood` | 1.4 to 1.7, number by number and step by step. Also: the same presses give the same match; no seat has an advantage in a collision, in all 24 orders; a scene that is turned by a quarter comes to the same, turned back; no match goes on for ever, whoever comes and goes |
| `floe/rules/ice_tests.blood` | 1.3, on up to 1,000 grounds: when each piece says so, when it goes, that none goes too early, that a spot belongs to the nearest of all pieces |
| `floe/rules/bots_tests.blood` | 1.8, sentence by sentence, for every strength and turned to every side |
| `floe/strange_tests.blood` | whatever numbers a world holds, the rules, the picture and the sound go on. It spoils the bytes of worlds, and many of them have to be taken as worlds at all, or it would show nothing |
| `floe/rounds_tests.blood` | a few hundred rounds between bots, with wide bounds; the stronger ones win; the model of a beginner wins 72 to 136 of 400 against normal ones; the count itself is right. With other dice it is red less than once in a thousand times |
| `floe/whole/guess_tests.blood` | of the falls that a guess shows, few are taken back (2.3). Four players over the Steam stand-in, 60 ms each way, 14 of 100 packets lost, two minutes: at most one fall in ten, and nobody jumps by 12 px or more between two pictures |

**Ten thousand rounds** of each strength are played in the acceptance, by `out/floe-tools.exe rounds 10000`, because in 250 rounds chance alone goes far, and a test that is red by chance sends somebody to look for nothing. The bounds (`Rounds.wrong`), and what came out *(measured)*:

| | Bound | Is |
|---|---|---|
| each seat and each corner wins, of 100 | 23 to 27 | 24.3 to 26.0 |
| draws | at most a tenth | |
| the shortest round | 3 s | 3.2 s |
| the middle one | 20 to 40 s | 29 to 31 s |
| 95 of 100 are no longer than | 55 s | 41 s |
| the longest | 62 s | 48.2 s |
| pieces of ten seconds in which somebody falls, of 100 | more than 50 | 51 to 54 |
| snowballs that hit | at least 1 in 20 | |
| two against two, of 100 rounds: hard against easy, hard against normal, normal against easy | at least 60 | 97, 90, 78 |

If a bound does not hold after a change, the numbers of 1.4 and 1.8 are turned, never the bound. The first to turn:

- too long: `45` in `breaks_at` up
- too many draws: the 70 px from which bots push
- too many very short ones: `dashes` up; for easy bots `dashes` and `daze`
- hard bots too weak: `lead`
- a seat better than the others: when the seats think (1.8)

### 7.3 Picture, sound, menus and the machine

| File | Shows |
|---|---|
| `floe/moments_tests.blood` | the known pictures (3.14), with their sums in the file: when one differs, the test says its name, its sum and how to look at it. The known match comes to `KNOWN`. Every size from 200 by 100 dots of glass to 7,680 by 4,320 can be painted. The same world paints the same picture, whatever was painted before. The painted floe is the floe of the rules. In grey no two animals are alike |
| `floe/scene_tests.blood` | what a player sees of what has just happened, dot by dot, in worlds made up for it (2.1, 3.7 to 3.13) |
| `floe/menu_tests.blood` | 6.2 and 6.3. `Menu.step` gets `Facts` and `Hands` and gives `Deed`s, without a room. Every row can be reached with every kind of hands, every text fits, nothing is taken by mistake |
| `floe/game_tests.blood` | the frame of a game with nobody else in it: what the menu takes and what the animal gets, the pause, thumbs, what the doors say |
| `floe/taste_tests.blood` | what is kept is read as it was written, and what is spoiled is not |
| `floe/sound_tests.blood` | the table of 4.1; ten sounds with the music never clip; each ends in silence; the music is the same however it is cut |
| `floe/witness_tests.blood` | a witness finds the first world that differs. Without this every proof with several machines could pass by mistake |
| `screen/screen_tests.blood`, `screen/touch_tests.blood` | sizes, painting, letters, mixer, hands and thumbs; nothing is painted outside of the picture, and no number ends it |
| `window/window_tests.blood` | 5.1 and 5.2. The services of Windows are named one by one. The picture is read back with `glReadPixels`. The window's thread is stopped for five seconds with `SuspendThread`, which may only stop a thread that holds nothing, so 20 pictures go before. The clipboard, F11 and the shut-down are tried on a desktop of their own. Sound goes into a device made of memory |
| `floe/tools/files_tests.blood` | the icon files and the picture in the README are those of the code; `notices.txt` has all four texts (9) |

### 7.4 Whole games

`floe/whole/table.blood` sets one up: `Place` has a player's hands and what can be known about them, `sit` runs their frames, `town` says when. `keys("mdy")` gives one key a picture: `m` menu, `b` back, `u` up, `d` down, `y` Enter, `o` the button, `-` nothing.

| File in `floe/whole/` | Shows |
|---|---|
| `alone_tests` | a match against bots from Enter to a winner, the next one, and back to the lobby. With Steam, with Steam missing and without it the same hands play the same match |
| `friends_tests` | on made-up time over the Steam stand-in: a friend who accepts is in the match; a link is pasted; two who open the link of their last match meet there, also when nobody is there yet, or when both already wait there; one press plays on without the others when the line is down for good, and "Join Game" leads back to them later, but nobody away from those they play with (new); whoever leaves meanwhile is alone |
| `game_tests` | on made-up time, up to four people over Steam, links and servers: a press is in the picture of the same frame, also for a guest; what is held down (6.1) never reaches the wrong match; who is first at the table; who leaves, is sent out or is not let in; the achievement |
| `server_tests` | on made-up time, a server without a player over Steam, for browsers and by address. Its network is away for half a minute: its guests are back in their match, also if the server has another number then, and a friend finds them. All its guests lose their power: whoever comes then is let in. It is stopped or has gone: a friend finds the match without it (new) |
| `address_tests` | two whole games in one program over real UDP: the copied link brings the other one in, and a match goes to its winner |
| `window_tests` | a real hidden window, with keys and with a made-up gamepad |
| `programs_tests` | `whole.exe` twice; `floe-server` with two rooms and four players. They need both programs |
| `course_tests`, `child_tests` | that the judge of the long matches (below) finds what is wrong with one, and that nothing which another program says is lost |
| `script_tests` | `page.js` and `index.html` in real Chrome, one thing after the other (5.3), with the made-up game of `bare_tests.blood` in place of the module. They need nothing that was built before |
| `pages_tests`, `shapes_tests` | the real pages from `out/meeting.exe` in Chrome and Edge: the known match; keys, fingers, gamepad and mouse; two pages that meet by link and go on when the one that holds the room is covered and when it is closed; a page that is loaded anew; two friends who open the link of their last match; a page without WebRTC; a page that gives the room to a program; the small game of the guide, also on a phone |

Every test in `pages_tests` ends with `browser.complaints()` empty and few calls into the module over 100 ms (`floe.late()`): at most 1 alone and 2 with others. A full PC takes the processor away in the middle of a call now and then, so it is not 0.

In a window that nobody sees the strokes count pictures and not the clock, and so does the match: on a busy PC the bots would be there before the keys.

**The programs of the acceptance.** `whole.exe` is the game without a screen, and each of its proofs stands for a whole piece of the plan. It ends with 0 only if everything in it held. Then its last line begins with fixed words that say what was shown, here in bold, and what was counted follows. The same words stand behind `.Ends` in `tools/accept/floe.blood`: a check whose last line lacks them fails. So whoever changes them here changes them in all three places. `floe/whole/main.blood` lists all commands, also those that make `whole.exe` a single player: with hands from a script, in a browser, in a window, by address or by link.

| Command | What runs | Its last line |
|---|---|---|
| `whole --prove known` | The known match in `whole.exe`, `whole-dev.exe`, Chrome and Edge | **ten minutes of the known match are the same in the release build, the dev build, Chrome and Edge:** N; N; N; N |
| `whole --tour` | 20 rounds of all that Steam does for a match, on the stand-in and on made-up time. What happens in a round stands in `ways.md`, part 9, "The tour". What is missing in a round goes to standard error before | **rounds 20: lobby 20, invite 20, join game 20, join game closed 20, achievements 20, steam closed 20, identity 20, kick 20, ban 20, quick match 20, public lobbies 20, tickets 20, worlds compared** N, different 0, broken 0 |
| `whole --prove minutes` | Two matches side by side, each a program, a page in Chrome and one in Edge that came by its link, 600 s from the moment when a page is in: 290 s of play, 20 s in which another tab covers Chrome while Edge plays on, 290 s of play. In one match with WebRTC and WebSocket, in the other with the WebSocket alone | **ten minutes in Chrome and in Edge over WebRTC and WebSocket together, and ten minutes over the WebSocket alone, 0 worlds differ:** over WebRTC and WebSocket together Chrome got A and B packets, Edge C and D, W worlds compared; over the WebSocket alone ... |
| `whole --prove everybody` | Four players, 600 s from the moment when all four are in: two over the Steam stand-in in one program, a page in Chrome, a program over plain UDP | **ten minutes in one match with two players over Steam, a page in Chrome and a program over plain UDP, 0 worlds differ:** packets over Steam A, a browser's lines B, plain UDP C, W worlds compared |
| `whole --prove server` | `floe-server` with two rooms, four players by address, a minute | **floe-server held a match in each of 2 rooms, 4 players for a minute, 0 worlds differ:** W worlds compared |
| `whole --prove webtransport` | A page without WebRTC. Once it is in, the meeting server ends: 60 s over WebTransport alone, in Chrome and in Edge | **a minute over WebTransport alone in Chrome and a minute in Edge, 0 worlds differ:** Chrome: T ticks, W worlds compared; Edge: ... |
| `whole --prove play` | Window and page, each with keys and gamepad, the page also with fingers; a whole match against bots with keys, once in the window and once in Chrome, to a winner and into the next one; a window and a page in one match | **played in a window with keys and with a gamepad, in Chrome with keys, fingers and a gamepad, alone against bots to the end of a match, and with a friend, 0 worlds differ:** 400 pictures in a window with keys, N px and a dash; ... |
| `whole --prove steamless` | One match three times, each time as a program of its own (`whole --alone`): with Steam, with Steam missing, with nothing of Steam in what it is put together from | **one match came to the same end with Steam, with Steam missing and in a program without it, 0 worlds differ:** W worlds of each compared, and in all three seat S won after N s |
| `b run accept.thousand.main` | Eight rooms of `floe-server` and a thousand players; a thousand whole matches in one process | **the memory did not grow over 1,000 matches:** eight rooms of floe-server with 1,000 players, 500 of them over the meeting server, A KB at the least from 200 on, B KB after 1,000; 1,000 whole matches in one process ... |
| `b run accept.start.main -- floe.exe Floe` | `out/floe.exe` itself, as a double click starts it but silent, on a desktop that Windows never shows; and `stars.exe` in the same way | **floe.exe opened its window and ended with 0 when that was closed:** after T ms |
| `b run accept.stranger.main` | The game of somebody who had nothing but the README and the guide (8.6) | **made with this README and this guide; the game builds; two players meet in it:** 1 passed |
| `floe-tools rounds 10000` | Bots against bots (7.2) | **10000 rounds each of easy, normal and hard bots are fair to every seat and corner, none is too short or too long, and the stronger ones win:** of 100 between two and two hard bots win A against easy and B against normal ones, normal ones C against easy |

A check in the acceptance has 30 minutes. Each of these prints its counts line by line to standard error; what they came to is *(measured)*: the known match takes 9 to 14 s in the dev build; `minutes` compared 5,780 and 4,654 worlds and got about 37,000 packets over each line; `everybody` compared 9,783 worlds; `server` 425; `webtransport` 220 in Chrome and 180 in Edge; `steamless` 770; the 20 rounds of the tour take half a minute; the rooms held 27,408 KB after 200 players and 27,540 after 1,000, the one process 27,144 KB after 200 matches and 27,140 after 1,000.

**How worlds are compared** (`floe/witness.blood`): each game writes down the sums of the worlds that are sure in the first four ticks of every 64, and keeps the newest 4,096 of them: 18 minutes, longer than any match that is compared. No two games are asked to do anything for each other, and what they wrote is compared afterwards. A single wrong world between two looks can be missed. That does not weaken the proof: rules that compute differently once go on with different worlds, and the room itself compares every tick (`room.md`, part 5.6).

**The judge of a long match** (`floe/whole/course.blood`). It is red if one of these does not hold for anybody in it, in a match of so many seconds:

| | Bound |
|---|---|
| everybody was there all the time, and nobody read a trouble | |
| ticks | at least 55 a second. 60 are due, and a full PC may hold up whoever has the room for a second now and then |
| the match stood still | never for more than 5 s |
| a round begins | at least once a minute; none lasts longer than 3,000 ticks |
| between two rounds | no longer than all pauses of 1.5 and 1.7 together, and 10 s more |
| a round runs | in at least one tick of eight: whoever presses without looking is soon in the water |
| a match is won | at least once in 300 s |
| each of them dashed or threw | at least once in 10 s |
| worlds that two of them both looked at | at least 5 for every 6 seconds, for every two of them, and never 600 ticks without one |
| packets over each named kind of line | at least 50 a second. 60 are sent, and the Steam stand-in loses 14 of 100 |
| calls into a page's module over 100 ms | at most 6 |

The match over WebRTC and WebSocket together runs without WebTransport, because browsers would take it as well and this proof is about the two others. That each of these conditions finds what it is for is shown in `course_tests.blood`, on courses that are made up.

**Memory**: Windows is asked how much each program holds (`accept.thousand.main`). Eight rooms of `floe-server` get 1,000 players who come, play and go, one half by address and the other half over the meeting server (`whole --customers`), and one process plays 1,000 whole matches to their winners (`whole --thousand`). After 200 every list has nearly the size it keeps; at 1,000 it may be 256 KB more, for all together, and one thread more for each program. The stacks of the threads do not count as memory: Windows starts some of its own in each program and ends them again. Nor does what its heaps have but no block is using, unless that grows by more than 2 MB: the next blocks come there. `BLOOD_RT_NOCACHE=1` is set for both, or Blood keeps what was given back. What Windows itself takes for a minute or two may first go away again: a last look that finds too much is repeated for up to 150 s.

### 7.5 Looking and listening

`.\b run floe.tools.main -- pictures` writes the known moments to `out/pictures`, three times as large, with names and sums. Whoever has changed anything that is painted opens them, all of them, and answers:

1. Can the four animals be told apart at a glance, and which is the own one?
2. Is the edge of the floe the strongest line? Which pieces go next?
3. Who has just fallen? Who has won, and who has how many fish?
4. Can the code be read out to somebody?
5. Is there anything under the thumbs on a phone?
6. "The line is down": does the picture say what happened and what to press?
7. Does each animal look like itself in all eight directions of the sheet `animals`?
8. Are the words spelled as in part 6, and does nothing touch the edge?

A real page is seen with `Page.picture()` of `tools/browser`, which writes a PNG. A real window that can be seen, and sound that can be heard, only a person starts. The tests say that the sound is there, does not clip and ends. Whether it is pleasant a person hears (10).

### 7.6 Planted bugs

They stand in `tools/accept`, one file for each part: `rules.blood`, `look.blood`, `window.blood`, `play.blood`, `pages.blood`, `floe.blood`, `guide.blood`. Each line says in which file, what is there, what it becomes and which test finds it. The text stands exactly once in its file, and the program still compiles with the bug in it, so a test can only fail for the right reason.

### 7.7 What stands behind the words of the plan

`floe_checks()` in `tools/accept/floe.blood` names for each of its checks the sentence of `PLAN.md` that it proves, and before them stand the builds that they need. `out/meeting.exe` is built by the checks of the meeting server (`ways.md`), and by nobody else.

## 8 The guide

For somebody who has seen neither this repository nor Blood: three texts, and code that is built and tested. **The files count.** Here stands what each of them has to hold, for whoever changes it.

### 8.1 What there is

| | For whom |
|---|---|
| `README.md` | whoever comes to this repository: what it is, how to see it run, what it cannot do |
| `docs/first-game.md` | "Your first game": from an empty folder to two players in one match on one PC |
| `docs/going-on.md` | whoever has done that: friends elsewhere, a page, Steam, a server, what every machine has to compute alike |
| `games/stars` | the game of the guide, 69 lines, and its tests |
| `games/stars_pc` | the program of the guide, 9 lines. Together with the game: 78 |
| `games/stars_friends` | the same game with every way to other players in it |
| `games/stars_page` | the same game as a page |
| `games/stars_more` | the same game with every change that the guide proposes: a button, an end, eight players, a sound, a click that counts once, a save. Nobody builds it. It is there to look things up in, and to keep those lines true |

- **The game and its program are two packages from the start.** Blood lets no package be used by another one if it holds a `main` that takes the whole machine: "no workspace member lists its package in `deps`". A guide with one package would have to take it apart again as soon as a page or Steam comes.
- **A folder is not a name.** `games/stars_pc` holds the package `stars.pc`, so `"games/*"` in `workspace.blood` finds it. A newcomer never changes that file.
- **In the guide the game is called `mine`.** The texts show the files of `games` word for word, with `mine` for `stars`, `Mine` for `Stars` and `mine.pc` for `stars.friends`. The test "the code in the guide is the code that is built" does the same and compares.
- **Style.** Short sentences. Exact commands for PowerShell. Every message of Blood that a newcomer is likely to meet stands there as Blood says it. Nothing about how the library works inside, but where that explains a rule. No number that nobody has measured or computed.

What the small game does, and why. An author copies it, so each of these is a pattern:

| It does | Because |
|---|---|
| `SEATS` and `RULES` stand once, at the top of the game. The window, the page, the server and the tests take them from there | With another number in one of the programs that one ends in its first tick, or meets nobody |
| A seat that is `.Empty` loses its points | Between two people a seat is `.Empty` for at least one tick. Else a newcomer has the points of whoever left |
| `hands` is asked once per picture | What was pressed is told once |
| Enter invites, and copies the first link that is not Steam's as soon as there is one. Until then the foot shows the sentence of that door | Steam's link helps only somebody with Steam and the same program. A door that is shut says why: "The port 4433 is not free. Try another one." |
| If copying fails, the foot says "Press a key: it copies the link", and the next picture tries again. Escape, and going to somebody else, end the inviting | In a page only a key that goes down lets it copy (5.3) |
| Enter goes on without the others while the line is down, Escape leaves | `play_on` and `leave` are two things (`room.md`, part 1.6) |
| The left thumb is the stick, on every page | Without `screen.Touch` nobody could steer on a phone |
| It always paints 320 by 180 dots, whatever the screen is like | Every player sees the same field, and nobody has to think about sizes |
| The mark stands in the struct with its value, `mark: net.Mark = net.Mark.new()` | Then no place that makes a thing has to name it |

### 8.2 README.md

| Chapter | What it has to say |
|---|---|
| The beginning | What it is, in two paragraphs: one match over Steam, browsers and addresses; every machine runs the same rules, one of the players' machines holds the room, and when that player leaves the others play on. Then Floe |
| Try Floe | What a PC has to have. Two commands to a window, the keys, four commands to a page, and that a running `floe.exe` joins it with Ctrl+V |
| Make your own | The two guides. How many lines the game has is counted: `wc -l games/stars/stars.blood games/stars_pc/main.blood` |
| How it works | Seven points for a programmer who has never read about such a thing. The numbers for the line are those of `room.md`, part 3.9, for four players |
| What is in it | One line for each folder, and `.\b run accept.main` |
| What it cannot do | At most eight players and half a megabyte of world. Nothing is secret. What a crash looks like. Windows and browsers with their least versions (5.3). Blood is early and pinned. AVX2. Programs that nobody has signed |
| Not tried yet | What no test here can show: two people with the real Steam, a phone, Firefox and Safari, two homes |
| Licence | MIT, `THIRD_PARTY.md`, `notices.txt`, and the last chapter of `going-on.md` for whoever gives a game away |

### 8.3 docs/first-game.md

| Chapter | What it has to say |
|---|---|
| 1. What has to be there | A PC, the repository in a short path without blanks, `.\b check .`, how much is fetched, and what it asks for if something is missing |
| 2. The game | Three files, whole: `package.blood`, the game, its tests. Behind the game six points: `SEATS` and `RULES`, `Pad`, `World` with mark and `smooth`, `tick` with the three kinds of seats, `frame`, `room` with `invite`, `join`, `leave` and `play_on` |
| 3. The program | Two files, whole |
| 4. Two players | Build, start twice, five steps, each with the words that the foot shows. What to do if a game ends by itself or the program is gone |
| 5. Let the PC try it | One command, what each test shows, `--engine vm --tag rules` |
| 6. When Blood says no | Fourteen rows: what it says, what one wrote, what to write. The words are the beginning of Blood's own; for what `net` refuses they stand in `tools/refused/messages.txt`. Behind them what only shows when it happens |
| 7. Make it yours | A button, an end, eight players, a sound, a press that happens once, a save, which begins with a number that says what its world is made of. Each line of code stands in `games/stars_more/more.blood`. Then what else there is, with the file of each |
| Blood in short | The language in a few lines, and where the rest stands |
| A repository of your own | The folders and `workspace.blood` |

**A press that happens once** needs its own place, because the wrong way compiles and works nearly always: between two ticks `step` keeps only the last pad, so on a screen with 144 pictures a second 84 of 144 presses are lost *(computed)*. It is held down until `sure` shows it, with a number that the rules compare, and let go on the way into another match.

### 8.4 docs/going-on.md

| Chapter | What it has to say |
|---|---|
| Friends elsewhere | The program with all ways, whole. A row for each way: who can come and what it takes. Which link Enter copies. Windows' question about the firewall, and how whoever said no gets it back. The meeting server: two commands, https in front of it, and whose certificates a PC knows |
| Your game as a page | Copy a folder, the commands, `notices.txt` among them. What is different in a browser: opening the link, copying, thumbs, a phone held upright, sound, a page that nobody sees, the least versions |
| Steam | Five steps for a person, in their order, from Valve's file to the first achievement. The one that costs money says so |
| A room without a player | Copy `floe/house`, five things to replace, two commands |
| Every machine has to compute the same | What Blood refuses, and five rules for what it cannot see |
| When somebody goes | Five rows: what happens, what the others see, what the game does |
| Giving it away | The four texts that go along, icon and name, AVX2, no signature, all ways in a repository of one's own |

### 8.5 How they stay true

| File | Shows |
|---|---|
| `games/stars/stars_tests.blood` | the pattern for everybody's own tests. "two players meet, and both see the same": two players in one program, over real UDP on 127.0.0.1 on a port that the system picked, without a window; Enter, the copied link pasted, the arrow to the right until the other one sees it, and then both have shown the same field. One test of the rules with the tag `rules`. One that writes wild numbers over the bytes of a running match, with a player, somebody `.Away` or nobody on each seat: it knows no field, so it fits every game as it is, and it also fails when a world is larger than 524,288 bytes |
| `games/stars_more/more_tests.blood` | the pattern for a test of a rule of one's own: a button, an end, a click that counts once, a save, a sound, the end of inviting, and what the foot says while there is no link |
| `tools/accept/guide_tests.blood` | five files of `games/stars` and `games/stars_pc` stand word for word in `first-game.md`, two of `games/stars_friends` in `going-on.md`. Each line of code in "7. Make it yours" is a line of `games/stars_more/more.blood`. Every link in the README and the guides that is not on the web leads to a file |

That the small game runs as a page, and on a phone upright and across, are tests in a real browser (7.4). The lines of "Blood in short", every message in "When Blood says no", and the layouts of `going-on.md` (a repository of one's own with a program for friends, a page and a server in it) were tried by hand with `blood check`. No test repeats that. Whoever changes a name in `net`, `screen` or `house` looks through both guides for it.

### 8.6 The stranger

Line 10 of the plan. An agent who has seen nothing of all this gets a fresh clone in a folder of its own and this text, and nothing else:

```
In C:\...\blood-net lies a library for multiplayer games. Begin with README.md and go where it leads you. Make a small game for two players
of your own, not the one of the guide: other rules, something to do with the button, and an end that somebody can win. Put it into
games\stranger, and its program into games\stranger_pc. It has to have a test with the name "two players meet, and both see the same".
You may read README.md, docs\first-game.md, docs\going-on.md, the files of code that they name, and what Blood brings along in .tools.
Do not read docs\spec, docs\DECISIONS.md or PLAN.md, and do not look anything up on the web. If you get stuck, do not work around it
silently: write it down.
Build it, start its tests, and write games\stranger\NOTES.md. Below its title stand two lines with the SHA-256 of the texts that you made the
game from, with \n at the end of every line:
- `README.md`: `<sum>`
- `docs/first-game.md`: `<sum>`
No other checksum stands in the notes. If one of the texts changes while you work, do not put in the new sum: say so and stop. Then, each part
under a heading "## ", comes every place where you had to guess, look elsewhere, or do something in another way than the text says.
```

- **What counts**: `b run accept.stranger.main` (`tools/accept/stranger.blood`). The two lines at the top of `NOTES.md` have the checksums of the two texts as they are now, in small letters or capitals, and no other checksum stands in it; `stranger.pc.main` builds; its test passes once, and at least 30 of its lines are its own ([checks.md, part 4](checks.md#4-what-proves-which-piece)). If one of the two texts has changed since, somebody new has to go by it.
- Every note is read. A place where they had to guess is mended, also if they got through.
- They start no window: another person may sit at this PC. The test shows that two players meet.

## 9 Map

| Folder | Files | What |
|---|---|---|
| `screen/` | `screen`, `hands` | the service, the size of the picture, keys and sticks to `Hands` |
| | `picture`, `letters` | painting; the letters, each of them drawn |
| | `mixer`, `touch`, `stage` | twelve voices; thumbs on glass; `Screen` for tests |
| `window/` | `window`, `thread`, `show` | the layers `Live` and `Hidden`; the window's own thread; OpenGL |
| | `speaker`, `clipboard`, `windows` | sound, clipboard, what is called of Windows |
| `page/` | `page.blood`, `page.js` | the layer for browsers and its half in JavaScript |
| `floe/rules/` | `world`, `ice`, `tick`, `bots` | everything that every machine computes |
| `floe/` | `water`, `scene`, `beast`, `looks`, `spray`, `front`, `panel`, `colours`, `moments` | the picture |
| | `sounds`, `music` | ten sounds and a waltz |
| | `game`, `menu`, `taste` | one frame, the pages of the menu, what is kept |
| | `witness`, `rounds` | what a game writes down about its worlds; matches between bots |
| `floe/pc/`, `floe/page/`, `floe/house/` | | the program, the page, the server |
| `floe/tools/` | `main`, `files` | pictures, icon, the files of the pages, rounds |
| `floe/whole/` | `table`, `player`, `child`, `report`, `alone`, `hidden`, `course` | whole games without a screen; the judge of the long matches |
| | `pages`, `visitor` | whole games in real browsers |
| | `main`, `programs`, `long`, `tour`, `customers`, `thousand` | the proofs |
| `games/` | `stars`, `stars_pc`, `stars_friends`, `stars_page`, `stars_more` | the small game of the guide |
| `tools/accept/` | `window`, `rules`, `look`, `play`, `pages`, `floe`, `start`, `thousand`, `guide`, `stranger` | what the acceptance run asks of all this |
| `README.md`, `docs/` | `first-game.md`, `going-on.md` | the guide |

**Notices.** The letters, the animals, the sounds and the tune are ours, written for this game. `rules.stir` mixes a number as SplitMix64 does, a public recipe of three lines whose author gave it to everybody. What goes out with others' work in it:

- **`floe.exe` and the other programs**: WebRTC, P-256, `bquic`, the root certificates and Blood come in through the ways and stand in `THIRD_PARTY.md`. So does AWS-LC, in the programs that talk to a meeting server. The piece of Microsoft's C runtime that `libvcruntime` puts in (5.2) has a line there, which names the programs that hold it. Valve's DLL lies in no repository.
- **A page** holds Blood's library and runtime, and pieces of musl and FDLIBM with them. So `floe.tools.main -- page` puts `notices.txt` into `out/page` and `out/stars`: `LICENSE` and `THIRD_PARTY.md` of this repository, then `THIRD-PARTY-NOTICES.md` and `UNICODE-LICENSE.txt` of `.tools/blood-0.0.30`, one after the other. The meeting server hands it out, and `index.html` names it.

No grant and no package from outside is needed for any of this in `workspace.blood`.

## 10 Open questions

What no test here can answer: it needs a person, a phone, the real Steam, two homes or another system. Each is one short look.

### On a PC with Windows

| Question | What to do | What one should see |
|---|---|---|
| The window | start `out\floe.exe`, drag it for ten seconds, make it larger, F11, back, minimise it, Alt+Tab | no white flash at the start, music and game go on while it is dragged, sharp square dots at every size |
| F11 on other PCs | the same on a PC with NVIDIA, one with AMD and one with Intel | the picture never goes dark, and the volume display lies on it |
| Two screens with two scales | drag the window from one to the other, then F11 on each | size and place stay sensible, and F11 fills the screen it is on |
| Smoothness | a screen with 144 pictures a second | animals glide and do not tremble |
| The sound | with speakers, a headset over Bluetooth and a TV | it comes with the picture, nothing crackles, all ten sounds and the waltz are pleasant. If it crackles on one of them, the 75 ms of 4.4 go up |
| A headset that is silent for a second | take one that goes to sleep, or switch it off and on | the sound comes back by itself after about 2 s (4.4) |
| The clipboard | Invite, Copy link, paste it into a chat; copy it there, Ctrl+V in the game | the link, whole, both ways |
| Other keyboards | a French one, and one with Japanese input switched on | W A S D are a cross by their place, and no window for writing opens over them |
| A gamepad | plug it in while the game runs; then a second one | the signs change to the gamepad's, and it walks, dashes and goes through the menu. Both count |
| Less motion | switch "Animation effects" off in Windows | the picture does not shake any more, at once |
| The PC shuts down | with a friend in the match | the friend plays on without standing still |
| A PC without a driver for its graphics | start `out\floe.exe` on it. Windows then paints OpenGL itself | the game runs, slower. If it is too slow to play, the README says so |
| The firewall | start the game without `--port` and join somebody | Windows asks nothing. If it does, that becomes a sentence in the README |

### In a browser

| Question | What to do | What one should see |
|---|---|---|
| A phone, upright and on its side, ring switch on | open the page from a real https address | thumbs find stick and button, nothing lies under the notch or the bar of the browser, the keyboard does not cover the field, sending the link opens the phone's own window, and an hour of play does not empty the battery |
| How fast a phone is | open the page with `?known` | "The same.", and how long it took: a third of a second on the PC *(measured)*. Whether painting stays below 4 ms, and whether a picture comes late when a new floe is made (3.1) |
| A phone that is put away | play alone, lock the screen for half a minute, unlock it; then the same in a match with a friend | no sound comes out of the pocket. The round alone is where it was, the one with the friend has gone on, and the music is back without a tap |
| Two tabs on a phone | open the link of the match in a second tab | the old one says so (6.4), and a tap there takes the game back |
| A thumb and Android's Back | ten minutes with the phone on its side, in a tab that was opened from a chat | a thumb that comes in from the edge opens the menu at the most, and never ends the match |
| Copying inside a chat app | open the page in the browser of a chat app, Copy link, paste it there | the link; or the game shows the code and does not say "Copied." |
| Firefox and Safari, and the least versions of 5.3 | a match with a friend in each | picture, sound, keys, gamepad and the link work. A gamepad alone may not turn on the sound there |
| A covered page that holds the match, on a PC whose processor is full | another tab over it, and something heavy beside it | Windows gives a covered page the lowest priority: such a match stood still for up to 6.4 s *(measured)*. The tests do not show it, because `tools/browser` starts browsers with `--disable-renderer-backgrounding`. The others take over when it falls silent (`room.md`, part 6). If it annoys anybody, a page that is covered hands the room on before |

### With others

| Question | What to do | What one should see |
|---|---|---|
| Steam | first `tools\steam\first.cmd`, then the game, then a second account (`ways.md`, "The first real session") | the overlay lies on the picture, the invitation arrives, "Join Game" leads into the match, and a match won against a person brings the achievement (6.9) |
| Two homes, 40, 120 and 200 ms apart, also with 2 of 100 packets lost | some matches each | hardly ever "but I was gone already", and nothing stands still or repeats so that it annoys |
| How strong the bots are | somebody who has never played plays ten rounds alone against normal bots, with which the game begins, and ten against easy ones | they win two or three of ten against normal ones and about four against easy ones, as the model of 1.8 does. If they win hardly any, `every` and `off` of `NORMAL` go up in `floe/rules/bots.blood`, and with them the known pictures change |
| Fun | four people who talk to each other while they play | they laugh, and somebody asks for another match |
| The guide | somebody who has never seen this repository goes by it | they get to two windows that play with each other without asking (8.6) |

## A Letters

`screen/letters.blood`. Every letter stands there as it is painted: `#` is a dot, seven rows, and two more for what hangs below the line. The first line of a block names its letters, a blank stands between two drawings:

```
    ABCDEFGHIJ
    .###. ####. .###. ####. #### #### .###. #...# ### ....#
    #...# #...# #...# #...# #... #... #...# #...# .#. ....#
    #...# #...# #.... #...# #... #... #.... #...# .#. ....#
    ##### ####. #.... #...# ###. ###. #.### ##### .#. ....#
    #...# #...# #.... #...# #... #... #...# #...# .#. #...#
    #...# #...# #...# #...# #... #... #...# #...# .#. #...#
    #...# ####. .###. ####. #### #... .###. #...# ### .###.
```

A letter is as wide as its drawing. To change one, change the drawing; nothing else knows how it looks.

## B Animals

`floe/looks.blood` has the four animals in numbers and small drawings: patches of colour on the ball, and parts that sit on it, each with its place and the way it moves. `floe/beast.blood` paints them, as 3.8 says. Whoever draws them better changes the first file and looks at `out/pictures`.

## C The tune

`floe/music.blood` has the waltz in three lists: `TUNE`, six eighths for each of the 16 bars, `BASS`, one note for each bar, `CHORD`, a pair of notes for each bar. A number is a key of the piano, 72 the C above the middle one, 0 is silence. `floe/sounds.blood` has the ten sounds: tones with their pitch at the beginning and at the end, their length and loudness, and noise.
