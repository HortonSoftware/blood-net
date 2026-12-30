> Preliminary, 29 December 2026, 7:20 PM: the writer is still at work on parts 8 to 10 and A to C. Until then the letters, the animals and the tune stand only in the stubs (`screen/letters.blood`, `floe/beast.blood`, `floe/looks.blood`, `floe/sounds.blood`, `floe/music.blood`).

# Floe: the game, the screen and the guide

Everything above the room: the game Floe, the service `Screen` with a window, a page and a stand-in for tests, the menus and their words, the sounds, the tests of the whole, and the guide for newcomers. The room is in `room.md`, the ways to other players are in `ways.md`. Written for Blood 0.0.26 on 29 December 2026.

**How to read it.** A claim that carries weight says how it is known: *(measured)*, *(read: where)*, *(computed)* or *(assumed)*. *(measured: lead)* is a trial of the lead with the draft of 4:10 PM, `docs/spec/findings-lead.md`. *(read: Microsoft)* is learn.microsoft.com, *(read: MDN)* is developer.mozilla.org, both on 29 December 2026. Everything without a mark is a decision. Numbers and texts in quotes are exact: code and tests use them as they stand here.

**The stubs are the code.** Blocks of Blood code are taken word for word from the stubs by a script. The stubs are the folder `spec/game` in the folder `from` in the working folder of the build. They are not empty signatures: everything that belongs to this document is written out there, but for one number, `floe.KNOWN`. `blood check` passes on all of it, and none of it has ever run. So take the files over as they are, run the tests of part 7, and correct what they find. Where text and code differ, the text wins. The letters, the animals and the tune cannot be told in words, so they stand at the end of this document as well.

**Parts.** [0 The whole](#0-the-whole) · [1 The rules](#1-the-rules) · [2 How it feels](#2-how-it-feels) · [3 The picture](#3-the-picture) · [4 Sound](#4-sound) · [5 The service Screen](#5-the-service-screen) · [6 Screens and words](#6-screens-and-words) · [7 Tests](#7-tests) · [8 The guide](#8-the-guide) · [9 Map](#9-map) · [10 Open questions](#10-open-questions) · [A Letters](#a-letters) · [B Animals](#b-animals) · [C The tune](#c-the-tune)

## 0 The whole

One to four round animals stand on a floe of ice that breaks away from the edge. Whoever is pushed into the water is out. The last one on the ice gets a fish. Three fish win the match. One stick, one button. Bots take the empty seats.

- **The stick** walks. The ice is slippery.
- **The button, held,** makes the animal puff itself up: rounder, heavier and slower. **Let go,** it dashes: the longer it was held, the farther.
- **Whoever is in the water** swims round the floe and throws a snowball at those who still stand, with the same button. Nobody ever sits and watches.

Why this game. It fits every bound: one stick, one button, one to four people, a round of at most 62 seconds *(computed)*, everybody sees the whole floe, four animals and four snowballs move, nothing tumbles. The world is 293 bytes *(computed)*. It shows what the library is for: pushing somebody who pushes back is the hardest thing for a game over the network, and here it is the whole game. No better game with the same bounds was found. Two things were added to the first idea, puffing up and snowballs. The first gives one button two uses. The second keeps a player busy for the up to 50 seconds in which they are out.

| Package | What it is | Needs |
|---|---|---|
| `floe` | the whole game: rules, picture, sounds, menus, one function for each frame. Whole numbers, no C, no clock | `net`, `screen` |
| `floe.pc` | the program for Windows, `out/floe.exe` | `floe`, `window`, `steam`, `steam.session`, `web`, `web.wires`, `udp` |
| `floe.page` | the page, `out/page` | `floe`, `page`, `web`, `web.page` |
| `floe.house` | rooms without a player, `out/floe-server.exe` | `floe.rules`, `house`, the ways |
| `floe.tools` | paints known pictures, the icon, and copies the page together | `floe`, `screen` |
| `floe.whole` | the tests of the whole game, and `out/whole.exe`: a player without a window, and the proofs of the lines of the plan (7.4) | everything but `floe.pc` and `floe.house` |
| `screen` | the service `Screen`, a list of dots with a few ways to paint on it, letters, a mixer | nothing |
| `window` | `Screen` as a window on Windows | `screen` |
| `page` with `page.js` | `Screen` as a page | `screen` |
| `games/stars` | the game of the tutorial, 60 lines | `net`, `udp`, `screen`, `window` |

`screen`, `window` and `page` belong to the library: a newcomer's game draws, sounds and listens through them.

Words: an *animal* has a *seat*, 0 to 3. A *person* sits there, or a *bot*. A *round* ends when at most one animal stands. A *match* is as many rounds as somebody needs for enough fish. The *host* is the machine that holds the room. *First at the table* is the person with the lowest seat who is here.

## 1 The rules

All rules are in `floe/rules`: whole numbers only, no service, no fraction. Lengths are in units, 256 to a pixel of the picture. The middle of the floe is 0, 0; right and down count up. Times are ticks, 60 to a second. Directions are 0 to 31: 0 right, 8 down, 16 left, 24 up.

### 1.1 What a player holds down

```blood
/// What a player holds down. The settings at the end are held down as well, so that a late packet cannot lose one: only
/// those of the first person at the table count.
@derive(Copy, Eq, Default, net.Pad)
pub struct Pad {
    pub stick: u8 // 0 nobody pushes it, 1 to 32 all the way in that direction, 33 to 64 halfway, anything else as 0
    pub button: bool
    pub goal: u8 // 0: three fish win, 1: five, 2: seven
    pub bots: u8 // 0: normal, 1: easy, 2: hard, 3: none
    pub start: bool
    pub stop: bool // back to the lobby
    pub pause: bool // counts only for somebody who plays alone
}
```

28 bits. `goal`, `bots`, `start`, `stop` and `pause` are held down like the stick, for as long as the wish stands, so a lost packet loses nothing. They count only from the person who is first at the table. Everybody else's machine copies the world's settings into its own pad, so that nothing jumps when the first one leaves.

### 1.2 The world

```blood
/// `Lobby`: the match has not begun and everybody plays about. `Ready`: 3, 2, 1. `Play`: a round. `Over`: it has just been
/// decided. `Won`: the match has.
@derive(Copy, Eq, Show, net.World)
pub enum Phase { Lobby, Ready, Play, Over, Won }
/// Who plays an animal: nobody, because bots are off; a bot; a person; a bot for a person whose line is down.
@derive(Copy, Eq, Show, net.World)
pub enum By { Nobody, Bot, Person, Away }
@derive(Copy, Eq, Show, net.World)
pub enum State { Gone, Stands, Swims }
@derive(net.World)
pub struct World {
    pub tick: u32 // since the world began
    pub phase: Phase
    pub clock: u32 // since this phase began
    pub age: u32 // of the ice, since this round began
    pub round: u32
    pub ground: u64 // the ice is made from this number: ice.blood
    pub dice: u64
    pub goal: u8 // as in `Pad`
    pub bots: u8
    pub paused: bool
    pub winner: u8 // seat of whoever took the last round, 255 for nobody
    pub animals: Vec<Animal> // four, one for each seat
}
@derive(net.World)
pub struct Animal {
    pub by: By
    pub state: State
    @net.World(smooth: 12_288) pub x: i32 // a way of more than 48 pixels is a new place and not a movement
    @net.World(smooth: 12_288) pub y: i32
    pub vx: i32
    pub vy: i32
    pub face: u8 // 0 to 31: 0 looks right, 8 down, 16 left, 24 up
    pub puff: u8 // 0, or for how long it has puffed itself up, at most 45
    pub rest: u8 // until it can puff again
    pub over: u8 // for how long there has been no ice under it
    pub held: bool // the button, a tick ago
    pub fish: u8
    pub again: bool // this person wants another match
    pub ball: u8 // for how long its snowball still flies, 0 if it has none: then the ball is where the animal is
    @net.World(smooth: 12_288) pub ball_x: i32
    @net.World(smooth: 12_288) pub ball_y: i32
    pub ball_vx: i32
    pub ball_vy: i32
    pub wait: u8 // until it can throw again
    // For the picture: when it dashed, was hit, fell and threw last, how hard the hit was and where it came from.
    pub dashed: u32
    pub bumped: u32
    pub hit: u8
    pub hit_from: u8
    pub fell: u32
    pub threw: u32
    // What its bot is about: a stick as in `Pad`, and for how long it will hold the button.
    pub plan: u8
    pub press: u8
    pub mark: net.Mark
}
/// What can be heard. To whom it happened, never where: that is in the world.
@derive(Copy, Eq, Show, net.Cue)
pub enum Cue { Puff { who: u8 }, Dash { who: u8 }, Bump { who: u8, other: u8 }, Splash { who: u8 }, Throw { who: u8 }, Snow { who: u8 }, Creak { piece: u8 }, Crack { piece: u8 }, Count { left: u8 }, Fish { who: u8 }, Draw, Won { who: u8 } }
pub fn World.new(seed: u64) -> World
```

`World.new(seed)`: phase Lobby, four animals that are `Gone`; the first tick puts them on the ice. `seed` is `net.Net.now()`, so two starts of the game have different ice. `dashed`, `bumped`, `hit`, `hit_from`, `fell` and `threw` are there for the picture. They are in the world, because then a correction corrects the picture as well.

### 1.3 The ice

```blood
/// The middle of a piece: near the middle of its cell, 5 pixels off at most.
pub fn piece_at(ground: u64, piece: u64) -> (i32, i32)
/// The piece on which `x`, `y` lies: the one whose middle is nearest. It is among the nine around.
pub fn piece_under(ground: u64, x: i32, y: i32) -> u64
/// The age of the ice at which a piece breaks away: 3,600 ticks in the middle, 45 less for each pixel outwards, and up to
/// 90 more or less by chance. `NEVER_THERE` for water.
pub fn breaks_at(ground: u64, piece: u64) -> u32
/// Whether there is ice at `x`, `y` when it is `age` ticks old.
pub fn carries(ground: u64, age: u32, x: i32, y: i32) -> bool
/// The next number of the world's dice, and a number below `n` from it.
@overflow(wrap)
pub fn stir(x: u64) -> u64 {
    let z = x + 0x9e37_79b9_7f4a_7c15
    z = (z ^ (z >> 30)) * 0xbf58_476d_1ce4_e5b9
    z = (z ^ (z >> 27)) * 0x94d0_49bb_1331_11eb
    z ^ (z >> 31)
}
```

The world holds no pieces. It holds one number, `ground`, and everything about the ice follows from it.

1. 121 cells, 11 by 11, of 16 by 16 pixels, the middle one around 0, 0. Cell `n` is column `n % 11`, row `n / 11`.
2. The middle of a piece lies in its cell: with `h = stir(ground ^ (n + 1))` it is `h % 11 - 5` pixels off to the right and `(h >> 16) % 11 - 5` down.
3. A spot belongs to the piece whose middle is nearest. Only the nine cells around it have to be asked. So the pieces are crooked, and no two floes are alike.
4. A piece whose middle is more than 67 pixels from 0, 0 is water. That leaves about 55 pieces and a floe about 134 pixels wide.
5. A piece breaks away when the ice is `3600 - 45 * D + C` ticks old: `D` is how far out its middle is, in pixels, `C` is by chance -90 to 90. So the first ones go after 8.25 s at the earliest, the last one after 61.5 s at the latest *(computed)*.
6. **How a player sees it coming.** 120 ticks before a piece goes, it cracks: a sound, and white lines that grow from its middle. 60 ticks before, its rim splits and it trembles. 20 ticks before, it sinks and darkens. All of it is painted from `breaks_at`, so it is never late, on no machine.

`stir` is SplitMix64, a public recipe of a few lines *(from memory; it needs no notice)*.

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

1. **Tidy.** Every number of the world is brought into its bounds: places to 200 px, speeds to 2,048, `puff` to 45, `ball` to 70, `age` to 1,000,000, and so on. If there are not four animals, the world is new. So no world, however it came about, can end the program with an overflow or an index. A world can come from somebody who wants to do harm: its sum is right, and its numbers are whatever they like. Every game needs this step, also the small one of the tutorial (8.3).
2. **Who plays.** For each seat: `Here` makes the animal a person's, `Away` a bot plays it for them, `Empty` a bot's, or nobody's if bots are off. Bots are off only with `bots` 3 and at least two people. An animal that appears stands at its own corner; in a running round it begins as a swimmer. A person who is new there keeps the fish of that seat, their button counts as already held, and they have not asked for another match. A puff that the bot has begun is gone, so nobody arrives with a dash.
3. **The first at the table.** In the lobby their `goal` and `bots` become the world's. `stop` outside the lobby: back to it, new ice, no fish. `pause`: if nobody else has a seat and the phase is Play, the tick ends here and nothing moves, not even `tick`.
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
8. **Collisions.** All six pairs are looked at from the same moment, then all changes are made at once. So no seat has an advantage. Two that touch are moved apart, by weight. If they close in on each other, they bounce. Closing in at 100 or more is a hit: `hit` is that speed divided by 12, 1 to 255, and both get cue `Bump`. Two in the very same spot: the lower seat goes left.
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
| in mid-round | They take over that bot's animal as it is, with its fish, also if it swims. If nobody played there, they begin as a swimmer and are on the ice in the next round |
| Their line is down | A bot plays on for them (`Away`); with bots off their animal stands still. When they are back, it is theirs again |
| They leave | A bot takes the animal over, with its fish. With bots off the animal is gone at once |
| The first at the table leaves | The next one is first. The settings stay |
| Bots are off and only one person is left | Easy bots take the empty seats until there are two people again. In mid-round those that were not there begin as swimmers |
| Everybody is gone from a server | The room begins again with the first world (`room.md`) |

### 1.7 Won, and another match

The ice is whole, everybody plays about, whoever fell climbs back. From tick 151 on a new press of the button asks for another match. When all people who are here have asked, and at least 240 ticks are over, it begins. If only some ask, it begins at tick 720 all the same. As long as nobody asks, the clock stands still at 240 and nothing begins by itself. The first at the table can go back to the lobby at any time.

### 1.8 Bots

Bots are part of the tick. They see only the world and use only its dice, so they are the same on every machine, and nobody sends anything about them. A bot thinks in every 24th, 12th or 6th tick, each seat 7 ticks after the one before, and keeps to its plan (`plan`, `press`) in between.

| | Easy | Normal | Hard |
|---|---|---|---|
| Thinks every | 24 ticks | 12 | 6 |
| Aims | up to 3 of 32 directions off | up to 1 off | exactly |
| Aims at where the other one will be in | 0 ticks | 0 | 14 |
| Whom | the nearest | the nearest | within 60 px whoever has the most fish, else the nearest |
| Holds the button | 10 to 45 ticks, by chance | as long as the way needs | as long as the way needs |
| Looks whether a dash that misses ends on ice | never | every other time | always |
| Throws, once it is lined up | 1 in 6 thoughts | 1 in 6 | 1 in 3 |

On the ice, the first that fits:

1. The piece under it goes within 60 ticks, or it slides by itself (12.5 ticks of its speed) to where there is no ice in 40 ticks: to the middle, and with a dash if it hangs over the water already.
2. Nobody else stands: to the middle.
3. A push from here would not send the other one outwards: go behind them, to the spot 26 px nearer to the middle.
4. Else towards them. Within 70 px it puffs up: `(gap - 20) * 3 / 4` ticks, 6 to 45, with `gap` in pixels. "Ends on ice": the slide is `(450 + 700 * hold / 45) * 15` units long, and that spot still carries in 90 ticks. Nearer than 26 px it does not ask.

In the water: along the ring until the line across the middle passes within 10 px of the nearest one who stands, then throw.

Without bots (`bots` 3) one person alone gets easy ones, because a round needs two.

### 1.9 Changing a rule

`floe.RULES` is 1. Whoever changes anything in `floe/rules` raises it by one. It goes into `net.game("floe", RULES)`, and two versions that differ never meet: "Your game is older than theirs. Update it, then join again." *(room.md)*. The number `floe.KNOWN` changes with it; its test says so.

## 2 How it feels

A press is seen in the next picture, always, for the host and for every guest. `room.world()` gives the world of now with what this player holds down already in it (`room.md`), so the way from finger to glass is at most one picture, 17 ms, and what the screen itself needs *(computed)*. Nothing in Floe waits for an answer from another machine before it shows something.

### 2.1 What answers a press

| What | In the next picture | Then | Heard |
|---|---|---|---|
| Stick | The animal looks there | It begins to slide. Feet and hops follow the speed, so one sees how fast it is | |
| Button down | | It swells from 9 to 11 px in 45 ticks and sways by a pixel when it is full | breathing in, 260 ms |
| Button up | It is stretched by up to 40/256 in its direction | for 8 ticks; six grains of snow fly up behind it for 16 | a whoosh |
| Two meet | Both are squeezed along the line between them, the harder the more | for 8 ticks; a star of six short lines for 6; squeezed eyes for 14 if it was hard | a soft thump, lower the harder |
| The own animal is hit hard (`hit` 40 or more) | The whole picture jumps by 2 px along that line | then 1 px, for 10 ticks together | |
| No ice under it | Wide eyes, feet that run four times as fast, 2 px in the air | for 6 ticks: just long enough to dash back | |
| It falls | Two rings and eight drops | for 28 ticks. Its head comes up after 5 | a slap, a wash, three bubbles |
| A step in a menu | The mark moves | | a click |

6 ticks above the water are short, but a held button let go in them saves the animal. That is the best moment of the game, so it stays exactly as long.

### 2.2 What is only in the picture

Squash, shake, hops, blinking, the bobble on the hat, snow, stars, drops, rings, foam, cracks, waves, the arc of a snowball. None of it is remembered anywhere. Each is worked out in every picture from the ticks that stand in the world, for example `tick - dashed`. So a match that is run again, or a player who comes in late, sees the same as everybody, and a correction can never leave a wrong spray behind.

### 2.3 How corrections are hidden

A guest plays ahead of the room and guesses what the others hold down. When the room knows better, the ticks are run again. What the player sees of it:

1. **Places slide.** `x`, `y`, `ball_x` and `ball_y` are `smooth`: the difference between the old and the new place fades, a third is left after 6 ticks, a tenth after 15 *(read: room.md)*. Only up to 48 px. More is a new place, as at the start of a round, and is shown at once.
2. **Everything else is right at once**: who looks where, who is in the water, the ice.
3. **The ice is never corrected.** It follows from one number and the tick, and 120 ticks lie between the draw of a new floe and the first step on it.
4. **Sounds come once.** `room.cues()` gives each cue once, also when its tick is run again. A thump that a correction takes back has been heard; that is less wrong than one that comes twice.
5. **What must not be wrong waits for `room.sure()`**, about 0.1 s old: that a match has begun, that everybody is back in the lobby, that somebody has won, and the achievement.
6. **The own dash is the one thing that must not feel late**, and it does not: the own animal is never moved by a guess about itself, only by what the others did to it.

What is left: at 120 ms there and back a guest knows what the others held down 9 to 12 ticks ago *(read: room.md)*. So they may see somebody fall who has turned round in the last moment and then stands again. The 6 ticks above the water take away some of it. How much is left is counted by a test (7.2, "of the falls that a guess shows, few are taken back").

### 2.4 What was left out

No pause for a hit (it would have to stop everybody), no slow motion, no rumble, no camera that moves. Everybody sees the same whole floe, so there is nothing to follow.

## 3 The picture

Painted dot by dot by our own code, in whole numbers: no fraction, no library, no picture file. So a window and a page show the same, to the last dot, and a test can compare a picture by one number.

### 3.1 Its size

```blood
/// The size of the picture on `wide` by `high` pixels of glass, and how many of them one of its pixels fills on each side:
/// the largest whole number that leaves at least 320 by 180, or 180 by 320 if the glass stands upright. Never above 640 by
/// 400 or 400 by 640; what is left over is margin in the colour of the sea.
pub fn fit(wide: u64, high: u64) -> (View, u64)
/// How large the picture has to be now, in its own pixels. `touch`: this player has fingers and no keys, so the game paints
/// a stick and a button.
@derive(Copy, Eq, Show)
pub struct View { pub wide: u64, pub high: u64, pub touch: bool = false }
```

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

*(computed)* The picture is painted new for every frame. It is at most 640 by 400 dots, and the game never asks how large the glass is, only `Screen.view()`.

**What it may cost.** 1.7 ms for a whole frame at 640 by 360 in Chrome on this PC *(measured: lead)*. A phone is about five times slower *(assumed)* and has a picture of a third of the size: about 3 ms. The limit is 4 ms for painting on a phone; the first thing to make faster would be the ice, by keeping a painted floe for each age of a piece.

### 3.2 Painting

```blood
/// A picture, row by row from the top left. One `u32` is one pixel: red in its lowest byte, then green, blue and 255.
/// OpenGL and a canvas take it as it is.
pub struct Picture { pub wide: u64, pub high: u64, pub dots: Vec<u32>, priv top: i32, priv bottom: i32, priv letters: Vec<Letter> }
/// The colour that is written 0xRRGGBB, as a pixel.
pub fn ink(hex: u32) -> u32
/// `over` laid on `under`: 0 of it shows nothing, 256 covers.
pub fn mix(under: u32, over: u32, part: u32) -> u32
/// Makes the picture as large as `view` and fills it with one colour. A game begins each picture with this.
pub fn Picture.begin(mut p: Picture, view: View, colour: u32)
/// From now on only the rows from `top` up to, not including, `bottom` are painted: for what is half under water.
pub fn Picture.rows(mut p: Picture, top: i32, bottom: i32)
/// One pixel. What lies outside of the picture is left out, here and everywhere below.
pub fn Picture.dot(mut p: Picture, x: i32, y: i32, colour: u32)
/// A filled rectangle.
pub fn Picture.bar(mut p: Picture, x: i32, y: i32, wide: i32, high: i32, colour: u32)
/// A rectangle that lets shine through what is under it; `part` as in `mix`.
pub fn Picture.tint(mut p: Picture, x: i32, y: i32, wide: i32, high: i32, colour: u32, part: u32)
/// The edge of a rectangle, one pixel thick.
pub fn Picture.frame(mut p: Picture, x: i32, y: i32, wide: i32, high: i32, colour: u32)
/// A filled circle around the pixel `x`, `y`, 2 times `radius` and 1 pixel across.
pub fn Picture.disc(mut p: Picture, x: i32, y: i32, radius: i32, colour: u32, part: u32 = 256)
/// The outer `thick` pixels of a circle.
pub fn Picture.ring(mut p: Picture, x: i32, y: i32, radius: i32, thick: i32, colour: u32, part: u32 = 256)
/// How far a circle reaches to each side in the row `dy` from its middle.
pub fn half_width(radius: i32, dy: i32) -> i32
/// A line one pixel thick, both ends in it.
pub fn Picture.line(mut p: Picture, x0: i32, y0: i32, x1: i32, y1: i32, colour: u32)
/// A small drawing, written in the source with the digits 0 to 9 for its colours and `.` for nothing.
pub struct Art { pub wide: i32, pub high: i32, priv dots: Vec<u8> }
pub fn Art.read(text: str) -> Art
/// Paints a small drawing, its top left corner at `x`, `y`. `inks[3]` is the colour of the digit 3. `mirror`: left is right.
pub fn Picture.stamp(mut p: Picture, art: Art, x: i32, y: i32, inks: [u32], mirror: bool = false)
/// One number for the whole picture: two pictures with the same number are the same.
@overflow(wrap)
pub fn Picture.sum(p: Picture) -> u64
/// Whether every sign of `text` can be shown. Where a name cannot, show something else.
pub fn Picture.can_write(p: Picture, text: str) -> bool
/// How wide `text` is, in pixels.
pub fn Picture.width(p: Picture, text: str) -> i32
/// Writes from `x` on, the top of a capital letter at `y`. `times`: how many pixels one of a letter's pixels fills.
pub fn Picture.write(mut p: Picture, text: str, x: i32, y: i32, colour: u32, times: i32 = 1)
/// The same with its middle at `x`.
pub fn Picture.write_middle(mut p: Picture, text: str, x: i32, y: i32, colour: u32, times: i32 = 1)
```

What lies outside of the picture is left out everywhere, so nobody has to clip.

### 3.3 Colours

```blood
/// Every colour of Floe, written 0xRRGGBB. `screen.ink` makes a pixel of one.
namespace floe

const SEA: u32 = 0x1B5E86
const DEEP: u32 = 0x174F74 // far from the floe, and right under the ice
const WAVE: u32 = 0x2A7299
const FOAM: u32 = 0xCFEAF2
const ICE: [u32; 3] = [0xF4FBFE, 0xEAF6FB, 0xE1F1F8]
const SEAM: u32 = 0xD3E9F3 // between two pieces, where one can hardly see it
const RIM: u32 = 0xFFFFFF // where the ice begins, towards the top
const SHADE: u32 = 0xCFE6F0 // the last row before the edge that one sees from the side
const SIDE: [u32; 2] = [0x8CC7DE, 0x5FA9C8]
const CLEFT: u32 = 0x3F8FB5
const SHADOW: u32 = 0xBBD9E6
const NIGHT: u32 = 0x16324A // outlines and dark letters
const PUPIL: u32 = 0x16202C
const SNOW: u32 = 0xFFFFFF
const FISH: u32 = 0x9CC3D9
/// The hats, one for each seat: vermilion, blue, yellow, pink.
const HATS: [u32; 4] = [0xE4572E, 0x2B7FD4, 0xF5C93B, 0xD25FB0]
```

Cold and bright, with four warm spots: the hats. The ice is almost white, the sea is dark, so the edge of the floe is the strongest line in the picture, and it is what matters. The hats are vermilion, blue, yellow and pink. They differ in brightness as well *(computed: 125, 112, 198 and 139 of 255)*, and the four animals differ in shape and in the colour of their bodies, so nobody needs to see colours to know who is who.

### 3.4 Where things are

`middle(p)`: the middle of the floe is the middle of the picture. Upright it is 14 px higher, halfway between the panel and the thumbs. Swimmers need 89 px on each side of it, so 180 is enough.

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
3. For each animal, those farther down in the picture later: shadow, and the ring under the own one.
4. The animals, in the same order. Then snow, stars and drops, then snowballs, then names.
5. In the lobby the name of the game; else the panel.
6. The big words.
7. The signs that show how to play.
8. The one line at the foot.
9. On a touch screen: the stick, the button and the menu's sign.
10. The menu.

If the own animal has just been hit hard, 1 to 4 are moved by the shake.

### 3.6 Sea

The picture is filled with `DEEP`. A disc of 132 px around the floe is halfway to `SEA`, one of 120 px is `SEA`. Waves: the picture is cut into fields of 16 by 12; each third one, by `stir`, has a wave that comes and goes in 192 ticks: a line one dot high in `WAVE` that grows from 0 to 6 dots and shrinks again, then as long nothing.

### 3.7 Ice

For each new `ground` the floe is worked out once, for 160 by 160 dots: which piece each dot belongs to, and what is on it.

| On a dot | Which |
|---|---|
| `SEAM_SEEN` | On the border to the piece right of it or below, each third one. Always faintly to be seen, in `SEAM` |
| `SEAM_HIDDEN` | The other border dots. Seen only when the piece splits |
| `VEIN` and more | On one of three cracks that run out from the middle of the piece, with how far out it is |
| `SPECK` | One in 40 others: a grain of snow, `SNOW` |

Each picture then paints the ice from the top row down:

- Pieces have three slightly different whites, `ICE[piece % 3]`.
- The first dot below water or a lower piece is `RIM`, the last one above it `SHADE`.
- **The side**, where the dot below is gone: 2 dots `SIDE[0]`, 2 dots `SIDE[1]`, then 2 dots of dark water with a broken line of foam that moves. So the floe is a slab 4 px thick, seen from the south.
- **A piece that will go.** 120 ticks before: three cracks in `CLEFT` grow from its middle, a dot in 6 ticks. 60 before: its whole border splits, and it trembles by 1 px to the left and right, 3 ticks each. 20 before: it sinks by 1, 2, then 3 px, and mixes with `SIDE[1]`, more with each step.
- **Gone**: a disc of foam that shrinks from 9 to 1 px and three crumbs of ice that drift outwards, for 40 ticks.

### 3.8 Animals

An animal is a ball, seen from the south and from 45 degrees above, with patches of colour on it and small drawings that sit on it. Everything is given for an animal that looks forwards, in 256ths of its radius: how far forwards, how far to its right, how far up. The code turns it into one of 32 directions. So four animals in 32 directions need 14 small drawings and no more. The numbers and drawings are in [part B](#b-animals).

For each dot of the ball, `nx`, `ny` from -256 to 256 across its picture:

1. `nz = sqrt(65536 - nx*nx - ny*ny)`: how near it is to the viewer.
2. `south = (ny + nz) * 181 / 256`, `up = (nz - ny) * 181 / 256`: the view from 45 degrees taken back.
3. Turned by the direction it looks: `f` forwards, `s` to its right.
4. The colour: the hat above `up` 217, its white rim above 198, else the last patch whose middle is near enough, else the body.
5. The light: `nx * -108 + ny * -141 + nz * 184`, over 256. Above 226 the light tone, below 90 the dark one, else the plain one. Three tones, no more.

First the same ball one dot larger in one dark tone, the body's colour mixed with 190/256 of `NIGHT`: the outline. Parts whose middle is behind the ball are painted before it, the others after it. Eyes sit at `f` 182, `s` 87 to each side, `u` 159, and are painted if they look towards the viewer. The pupil sits 1 dot towards where the animal looks. On top of the hat a white bobble that lags behind by up to 2 dots.

| Animal | Body | What makes it |
|---|---|---|
| Penguin, seat 0, vermilion hat | dark blue 2B3A4E | white belly and cheeks, orange beak and feet, flippers that lift with each step |
| Fox, seat 1, blue hat | orange D9783A | white muzzle and belly, pointed ears, a bushy tail with a white tip that wags |
| Walrus, seat 2, yellow hat | brown 9A6B52 | a light muzzle, two tusks, whiskers |
| Seal, seat 3, pink hat | grey 8DA2B8 | a light belly, three dark spots, a tail fin |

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
| Winner | happy eyes, hops of 6 px |
| Swimming | radius 7, cut off at the water line, a line of foam, bobs by 1 px in 32 ticks; under water for 5 ticks after the fall |
| Away with bots off | closed eyes |
| Shadow | a flat disc 8 px wide to each side, 150/256 of `SHADOW`; smaller while it is in the air |
| The own animal | a ring of 12 to 13 px under it, in the shade of its hat |

### 3.10 Letters

An own set, 7 dots high, 2 more below the line for g, j, p, q, y. Each letter as wide as it needs to be, one dot between two, five for a blank. The next line is 11 dots down. All of ASCII. Accents of the Latin letters from U+00C0 to U+017F are dropped, so José reads Jose. A name with anything else in it, for example in Greek or Japanese letters, is replaced by the name of the animal, because a row of boxes says less. The drawings are in [part A](#a-letters).

### 3.11 Words over the scene

| What | When | Where and how |
|---|---|---|
| "Floe" | lobby | cut out of ice, light above and blue at the foot, bobbing. Four times as large at 8, 8; upright five times and in the middle |
| names | lobby, Ready, and the first 40 ticks of Play | dark with a light edge, 34 px above the animal; from Ready on 22 px below it for those in the lower half |
| "3", "2", "1" | Ready, 40 ticks each | on the ice between the four animals, `NIGHT` with 2 px of `SNOW` around it, four times as large |
| "Go!" | the first 40 ticks of Play | the same, three times as large |
| "Draw" | Over without a winner, from tick 21 on | on a plate above the floe, twice as large |
| "You win!", "Kim wins!" | Won | the same |
| the foot | see 6.6 | one line on a plate 4 px above the lower edge; upright 104 px below the middle of the floe |

A plate is `NIGHT` with 225/256 over what is there, without its four corner dots.

### 3.12 The panel

Who plays, how many fish they have, who is out. For each seat a block of 64 px: a head of radius 6 with its hat, beside it the fish in rows of four and a dot of `CLEFT` for each one that is still missing, under it the name of a person. A bot has no name. Whoever is in the water has their head under water and their eyes closed. The winner of the round laughs, hops, and their new fish blinks for 40 ticks.

In the four corners at 6 px from the edge. With thumbs on the glass and the picture lying: two above each other on both sides, from 24 px down, because the lower corners belong to the thumbs. Upright: four beside each other from 4 px down, 38 px each at 180, one fish and "2/3" instead of a row.

### 3.13 How to play, shown by what happens

No text explains the game. Beside the own animal, 12 px under it, stands a sign, until the player has done it once on this machine:

1. **The stick**: four small arrow keys, one after the other pressed down for half a second. With a gamepad or thumbs a stick that leans that way. Gone after 40 pictures of walking.
2. **The button**: a space bar, a round button with an A, or a round button, up and down. Gone after the first dash.

All else shows itself: bots push, puff up and dash in the lobby before the player has pressed anything; the ice cracks before it goes; whoever falls swims at once and has the sign of the same button, if they never used it.

### 3.14 Known pictures

```blood
pub fn moment_names() -> Vec<str>
/// Paints the moment `n` of `moment_names`.
pub fn paint_moment(n: u64) -> screen.Picture
/// One match that every machine has to compute and paint alike: `ticks` of it from the number 7. The presses come out of dice, and people come, go
/// and lose their line. The answer is one number, made of every sixtieth world and of a picture every ten seconds, wide and tall in turn.
pub fn known_match(ticks: u32) -> u64
/// What `known_match(36_000)`, ten minutes, comes to. After a change of the rules or of the picture `b run floe.tools.main -- match` tells the new one.
pub const KNOWN: u64 = 0 // STUB: written in once it has run
/// The icon of the program and of the page: the penguin alone, 16 by 16, on a colour that stands for nothing.
pub fn paint_icon() -> screen.Picture
```

Fifteen moments: `lobby`, `lobby-phone`, `count`, `early`, `cracks`, `cracks-phone`, `splash`, `fish`, `won`, `invite`, `invite-phone`, `join`, `settings`, `line-down` and `animals`. Each but the last is a picture of a match that begins with the number 7 and in which one person goes in circles, played until the first tick of its kind. `animals` shows all four in eight directions and eight states, 480 by 544.

`.\b run floe.tools.main -- pictures` writes them to `out/pictures/NAME.png`, three times as large, and prints "NAME SUM" for each. The test "the known pictures" compares these sums with a list. When a picture is changed on purpose, whoever changes it looks at the files, then writes the new sums into the test.

The icon is the penguin's head alone, 16 by 16, painted by the same code. `-- icon` writes `floe/pc/floe.ico` with 16, 32 and 48 dots as plain pictures and 256 as a PNG, and prints the line `<link rel="icon" href="data:image/png;base64,...">` for `index.html`. Both files are kept in the repository, and a test compares them with the code.

## 4 Sound

Ten short sounds and one quiet piece of music, all made by code when the game starts. No sound file. 48,000 pairs a second, whole numbers of 16 bits, left and right.

### 4.1 The ten sounds

Each is one to eight tones and some noise, written down in [part C](#c-the-tune). A tone glides from one pitch to another and fades to a hundredth. Noise is cut off above a pitch that may move.

| | Length | What it is | Heard at (of 256) | |
|---|---|---|---|---|
| puff | 260 ms | breathing in: noise that gets brighter, over a tone that climbs | 90 | |
| dash | 200 ms | a whoosh | 130 | |
| bump | 130 ms | two soft bodies: a low tone and a tap | 70 and half of `hit` | lower the harder: pace 320 less half of `hit` |
| splash | 520 ms | a slap, a wash, three bubbles | 220 | |
| snowball | 110 ms | a soft pat | thrown 60, hit 170 | pace 380 and 230 |
| creak | 340 ms | five ticks of ice under strain | 60 | pace 220 to 300, by the piece |
| crack | 260 ms | a snap and a low thud | 130 | the same |
| count | 260 ms | a small wooden bar | 150 | the start an octave higher, a draw at pace 160 |
| bell | 700 ms | a fish. Three at once, 256, 322 and 383, for the match | 190; three at 130 | |
| click | 35 ms | a step in a menu | 160 | |

- What this player's own animal does or suffers is heard at 256.
- In the lobby everything else is heard at 90/256 of that, because nothing is at stake.
- Where it happens is heard: 90 units of the world move a sound by 1/256 to the side, so the edge of the floe is at about two thirds.
- The three bells of a match are a chord: a third and a fifth above.

### 4.2 Music

A waltz of 16 bars for a music box and a soft bass, 72 beats a minute, so it begins again after 40 seconds. Three voices: a tune, one bass note for each bar, a pair of notes on the second and third beat. It plays all the time, in the lobby and in the match, and never changes. It is written down in [part C](#c-the-tune).

**What sounds at a moment depends on that moment alone.** `music(at, pairs, loud)` works out any piece of it from nothing, so it does not matter how large the pieces are in which the machine asks, and a test can say so.

### 4.3 Mixing

```blood
pub fn Mixer.new(move sounds: Vec<Vec<i16>>) -> Mixer
/// Begins the sound with the number `sound`. `loud`: 256 as it was made. `side`: -256 left, 256 right. `pace`: 256 as it was
/// made, 512 twice as fast and an octave higher.
pub fn Mixer.play(mut m: Mixer, sound: u64, loud: i32 = 256, side: i32 = 0, pace: u64 = 256)
/// The next pairs, as many as `under` has: `under` is the music, or silence, with each number for the left ear first.
pub fn Mixer.mix(mut m: Mixer, under: [i16]) -> Vec<i16>
```

At most 12 sounds at once; a thirteenth takes the place of the one nearest to its end. The sum is cut at 32,767. Loudest case: 12 sounds at 256 and the music. The test "ten sounds never clip" plays all ten at once at 256 and wants a largest number below 32,767; if it fails, all are made quieter in `Draft.done`, by one factor.

**Settings.** Sound 0 to 4, 3 to begin with; Music 0 to 4, 2 to begin with. Four small squares show it. 0 is silence. Both are kept on this machine (6.8).

### 4.4 How it gets out

The game asks once a picture how much the machine wants, `Screen.hungry()`, and gives exactly that much, `Screen.sound(pairs)`.

| | In stock | How |
|---|---|---|
| A window | 75 ms, 25 more each time it ran dry, at most 200 | `waveOut`, 16 blocks that go round. Not fewer than 800 pairs at once, because a call takes 1 to 2 ms *(measured: lead)* |
| A page | 60 ms | one `AudioBufferSourceNode` after the other |
| A test | takes 800 pairs each time and throws them away | `screen.Acted` |

75 ms never ran dry on this PC with silence, 50 ms did in every fourth look; in Chrome and Edge 60 ms had no gap in 9 seconds *(measured: lead)*.

**A page may only sound after the player has done something there** *(read: MDN, autoplay)*. So `page.js` makes the `AudioContext` in the first key press or lifted finger and until then `hungry` is 0. The game asks nobody and explains nothing: the first press is needed anyhow. The lobby is silent until then.

**No test makes a sound.** `screen.Acted` has no way out. `window.Hidden` never opens the device: `hungry` is 0. Browsers in tests run with `--mute-audio` (`tools/browser`). Sound is heard only by a person who starts the game.

## 5 The service Screen

Everything a game asks of a machine: pictures and sound go out, presses and text come in. The package `screen` has the service, the picture, the letters, the mixer and the layer for tests. It belongs to the library.

```blood
/// Everything a game asks of a machine. An operation that a machine cannot do does nothing.
pub service Screen default Screen.Closed {
    /// Waits until the next picture is due. `false`: the player has closed the game. In a page the browser calls the game
    /// and nobody calls this.
    fn next() -> bool;
    fn view() -> View;
    fn hands() -> Hands;
    /// Whether anybody can see the picture now. `false` while the window is minimised or the page lies behind another tab: the match goes on, and nobody has to paint it.
    fn seen() -> bool { true }
    /// Shows a picture. One of another size than `view` says is shown in the middle.
    fn show(_picture: Picture) {}
    /// How many pairs of sound the machine wants now. 0 while it cannot sound or may not.
    fn hungry() -> u64 { 0 }
    /// Pairs for the left and the right ear, 48,000 a second.
    fn sound(_pairs: [i16]) {}
    /// Puts text where the player can paste it, or opens a phone's own window for sending it.
    fn copy(_text: str) -> Sent { .Failed }
    /// The player should type now, or has finished. Opens and closes the keyboard of a phone.
    fn typing(_on: bool) {}
}
/// What a player does with the machine. The first four fields are how things stand now; the others count what came since
/// the last call of `Screen.hands`, so that nothing is lost and nothing comes twice.
pub struct Hands {
    /// The stick, from keys and gamepad alike: -127 to 127, to the right and down. 0, 0: nobody pushes it.
    pub x: i32 = 0
    pub y: i32 = 0
    /// The one button of the game. A press counts for at least 25 thousandths of a second, so that no tick of a match misses
    /// a short tap.
    pub button: bool = false
    pub fingers: Vec<Finger> = []
    /// Pressed since the last call, for menus. A notch of a mouse's wheel counts as `up` or `down`.
    pub up: bool = false
    pub down: bool = false
    pub left: bool = false
    pub right: bool = false
    pub yes: bool = false
    pub back: bool = false
    pub menu: bool = false
    /// Where a mouse was clicked or a finger was lifted that had not moved.
    pub taps: Vec<(i32, i32)> = []
    /// Where the mouse is, if it moved.
    pub mouse: Option<(i32, i32)> = .None
    /// What was pasted, at most 1,000 bytes, and what was typed while `Screen.typing(true)` holds. Backspace comes as the
    /// character 8.
    pub text: str = ""
    pub by: By = .Keys
}
/// A finger that lies on the screen, in pixels of the picture. It keeps its `id` until it is lifted.
@derive(Copy, Eq, Show)
pub struct Finger { pub id: u32, pub x: i32, pub y: i32 }
/// What the player used last. A game shows the matching keys.
@derive(Copy, Eq, Show)
pub enum By { Keys, Gamepad, Fingers }
/// What became of a text that the player wants to give to somebody. `Copied`: they can paste it now, and the game says so.
/// `Asked`: the phone itself asks where to send it. `Failed`: neither, so the game shows something to read out.
@derive(Copy, Eq, Show)
pub enum Sent { Copied, Asked, Failed }
```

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
| `up`, `down` | also each notch of the mouse's wheel | | | |
| full screen | F11, Alt+Enter | | the browser's own | |

- **By their place**: W A S D are a cross on every keyboard, whatever is printed on them. Windows gives the place as a scan code, 0x11, 0x1E, 0x1F, 0x20, a browser as `event.code`.
- **`up` to `menu` count presses** since the last call. The stick, `button` and `fingers` are how things stand now.
- **A press lasts at least 25 ms**, also if the key was down for one. A tick is 16.7 ms, so no tick misses it.
- **While letters are typed** the space bar and W A S D are letters. Arrows, Enter and Escape work on.
- **The stick's dead zone** is 7,849 of 32,767 *(read: Microsoft, XINPUT_GAMEPAD)*, cut out as a circle, then evenly up to 127. Keys win over the stick.
- `by` is what was used last. The game shows its signs.

```blood
/// `held`: what is down now. `struck`: what went down since the last call. `stick`: a gamepad's stick, -127 to 127 to the
/// right and down, with its dead zone already cut out; the keys win over it.
pub fn Hands.of(held: u32, struck: u32, stick: (i32, i32), by: By) -> Hands
/// Which way a stick leans, for walking through a menu: one of the four ways, or 0 up to half of its reach.
pub fn lean(x: i32, y: i32) -> u32
/// A gamepad's stick as Windows and browsers give it, from -32768 to 32767 to the right and down: nothing inside the dead
/// zone of 7849, then evenly up to 127.
pub fn cut_dead_zone(x: i32, y: i32) -> (i32, i32)
```

These three are pure and the same for a window and a page.

### 5.2 A window

```blood
/// One window, its picture, its presses and its sound. `title` stands above the window.
pub layer Live(title: str): screen.Screen needs { Windows, std.sys.Threads, std.sys.Clock }
/// The same for tests: a real window with a real picture, but nobody ever sees it. It makes no sound, leaves the clipboard alone and looks neither at the
/// real keyboard nor at real gamepads: `strokes` are posted to the window as Windows posts keys, and `leans` stand in for what XInput would say.
pub layer Hidden(title: str, strokes: Vec<Stroke>, leans: Vec<Lean>): screen.Screen needs { Windows, std.sys.Threads, std.sys.Clock }
/// A key that a test presses or lets go: in which turn of `Screen.next`, counted from 1, and its number at Windows, 0x0D for Enter.
@derive(Copy)
pub struct Stroke { pub turn: u64, pub key: i32, pub down: bool }
/// How a made-up gamepad stands from this turn on: its buttons and its left stick in the numbers of XINPUT_GAMEPAD, 0x0010 for Start, 0x1000 for A, up is
/// above 0.
@derive(Copy)
pub struct Lean { pub turn: u64, pub buttons: u16 = 0, pub x: i16 = 0, pub y: i16 = 0 }
```

In `main`: `provide { window.Windows, window.Live("Floe") } { floe.play() }`. `window.Windows` is a bundle of all functions of Windows that it uses. In a test of the package `window` itself Blood refuses the bundle, "unsupported construct: provide" *(measured: lead)*; there they are named one by one: `User32, Kernel32, Memory, Gdi32, OpenGl, XInput, WinMm, Own`.

**Two threads, so that a dragged window does not stop the match.** Windows holds on to the thread of a window for as long as somebody drags it, sizes it or has its menu open: it runs a loop of its own in there *(read: Microsoft, WM_ENTERSIZEMOVE)*. So the window has a thread that does nothing else, and the game never runs on it. While the window's thread stood still for two seconds, the pictures went on, the slowest after 17.7 ms *(measured: lead)*.

| The window's thread | The game's thread |
|---|---|
| makes the window, waits for messages, hands them to `window_proc`, destroys the window | paints, plays, sounds, reads presses, swaps the picture |

They share no memory. The window's thread tells the game's thread with `PostThreadMessageW`; the game's thread asks the window with `PostMessageW`, which does not wait.

| Message | From, to | Meaning |
|---|---|---|
| 0x8000 MADE | window to game | `a` is the window's handle, 0 if there is none |
| 0x8000 and Windows' own number | window to game | a key went down or up, a character, a mouse button, the wheel, the keyboard came or went, somebody wants to close |
| 0x8001 SHOW | game to window | the first picture is there: show yourself |
| 0x8002 END | game to window | destroy yourself |

0x8000 is `WM_APP`; from there to 0xBFFF the numbers are ours *(read: Microsoft)*. The number of the game's thread stands in memory of the window itself (`SetWindowLongPtrW`, 32 bytes extra: the thread, and where the window was before it filled the screen), because the window procedure has no other place to keep something.

**Beginning.**

1. The game's thread calls `PeekMessageW` once. Only then it has a queue to which others can post *(read: Microsoft, PostThreadMessageW)*.
2. It starts the window's thread, which registers a class (`CS_OWNDC`), makes a window with a frame, not yet shown, and posts MADE.
3. The game's thread makes the OpenGL context and keeps it for good.
4. `show` swaps the first picture, then posts SHOW. So nobody ever sees an empty window. Window and picture are there after 0.3 s *(measured: lead)*.

If there is no OpenGL, a box says "This PC cannot show the picture. A newer graphics driver may help.", and the game ends.

**Ending.** The cross, Alt+F4: Windows sends WM_CLOSE, the procedure tells the game and says 0, so the window stays. `next` says `false`. The game ends its loop, the room says goodbye while the window still stands, the layer closes: speaker, context, END. The window's thread destroys the window, gets WM_DESTROY, calls `PostQuitMessage`, its loop ends, the game's thread waits for it.

**Its size.** At first the largest multiple of 320 by 180 within four fifths of the desk, at least twice. Never smaller than 480 by 320 with its frame. When it comes to a screen with another scale, it takes the place that Windows proposes. F11 fills the screen: the frame goes, the window gets the size of the monitor; again: back to where it was. No other mode of the screen, so nothing flickers.

**The picture.** One texture of 1,024 by 1,024 dots, nearest dot, on one square, OpenGL 1.1. That is old and small, and every PC has it. Steam's overlay only lies on a window that is painted through a graphics library, and only while pictures keep coming *(read: steam-map)*. All 4,665,600 dots of a window of 2,880 by 1,620 were right when they were read back *(measured: lead)*. The swap waits for the screen, also while the window is hidden: 60 pictures a second *(measured: lead)*. While the window is minimised `seen` says `false`: nobody paints, no swap makes the game wait, and `next` keeps 4 ms between two calls.

**What must not hang.** A key whose letting go was lost, because another window came to the front, is let go by `GetAsyncKeyState`. A gamepad counts only while the window has the keyboard. An empty place for a gamepad is asked every 2 seconds, because asking costs time *(read: Microsoft, XInput)*. Windows does not count a gamepad as somebody who is there, so while one is used it is told every 30 s that the screen stays on.

**No console.** `floe.pc` links with `-Wl,/SUBSYSTEM:WINDOWS`. The icon is group 1 in the program (`floe.ico`), and the window asks for it by that number. Blood's own manifest makes the program aware of each monitor's scale and sets text to UTF-8 *(read: Blood, win_res.blood)*.

**The functions of Windows.** Each signature was compared with learn.microsoft.com on 29 December 2026. The structures are laid out as there: MSG 48 bytes, WNDCLASSEXW 80, WINDOWPLACEMENT 44, MONITORINFO 40, PIXELFORMATDESCRIPTOR 40, WAVEFORMATEX 18, WAVEHDR 48, XINPUT_STATE 16 *(computed)*. Those marked with a star ran in the lead's trial.

| Library | Functions | What the documentation says that matters here |
|---|---|---|
| user32 | RegisterClassExW\*, CreateWindowExW\*, DestroyWindow\*, DefWindowProcW\*, PostQuitMessage\* | A window can only be destroyed by the thread that made it |
| | GetMessageW\*, PeekMessageW\*, TranslateMessage\*, DispatchMessageW\*, PostMessageW\*, PostThreadMessageW\* | `GetMessageW` gives 0 for WM_QUIT and -1 for an error. A queue holds 10,000. A message to a thread is lost while that thread is in a loop of Windows; ours only goes to the game's thread, which never is |
| | GetDC\*, ReleaseDC\*, GetClientRect\*, ClientToScreen, GetCursorPos, ShowWindow, SetWindowPos, GetWindowLongPtrW\*, SetWindowLongPtrW\* | The first `ShowWindow` may use what the starter of the program asked for. A new style counts after `SetWindowPos` with SWP_FRAMECHANGED |
| | GetWindowPlacement, SetWindowPlacement, MonitorFromWindow\*, GetMonitorInfoW\*, GetDpiForSystem\*, AdjustWindowRectExForDpi\* | The size field has to be set. The last two exist since Windows 10 version 1607 |
| | LoadCursorW\*, LoadIconW\*, GetAsyncKeyState, MessageBoxW | The highest bit says that the key is down |
| | OpenClipboard, EmptyClipboard, SetClipboardData, GetClipboardData, CloseClipboard | It needs a window. From SetClipboardData on the memory belongs to Windows. What GetClipboardData gives must be copied at once and never freed |
| kernel32 | GetModuleHandleW\*, GetCurrentThreadId\*, SetThreadExecutionState, GlobalAlloc\*, GlobalLock, GlobalUnlock, GlobalSize, GlobalFree\* | Memory for the clipboard has to be movable (2) |
| gdi32 | ChoosePixelFormat\*, SetPixelFormat\*, SwapBuffers\* | A pixel format can be set once for each window. It needs WS_CLIPCHILDREN and WS_CLIPSIBLINGS |
| opengl32 | wglCreateContext\*, wglMakeCurrent\*, wglDeleteContext\*, and glGenTextures, glBindTexture, glTexParameteri, glTexImage2D, glTexSubImage2D, glEnable, glViewport, glClearColor, glClear, glBegin, glTexCoord2f, glVertex2f, glEnd (all\*) | In version 1.1 a texture's sides are powers of two |
| xinput1_4 | XInputGetState | Empty places should not be asked in each picture |
| winmm | waveOutOpen\*, waveOutPrepareHeader\*, waveOutWrite\*, waveOutUnprepareHeader\*, waveOutReset\*, waveOutClose\* | A block may be taken back only once it is marked as played |

Messages of Windows that the procedure answers itself: WM_DESTROY 0x0002, WM_ERASEBKGND 0x0014 (says 1, so nothing flickers), WM_GETMINMAXINFO 0x0024, WM_SYSCOMMAND 0x0112 with SC_KEYMENU 0xF100 but for Alt and the space bar (else Alt or F10 would open a menu in mid-match), WM_DPICHANGED 0x02E0. It hands on WM_SETFOCUS 0x0007, WM_KILLFOCUS 0x0008, WM_CLOSE 0x0010, WM_KEYDOWN 0x0100, WM_KEYUP 0x0101, WM_CHAR 0x0102, WM_SYSKEYDOWN 0x0104, WM_SYSKEYUP 0x0105, WM_LBUTTONDOWN 0x0201, WM_MOUSEWHEEL 0x020A (a notch is 120, fine wheels send parts of it). All else goes to `DefWindowProcW`.

**With Steam.** Steam wants its session before the graphics context is made, or its overlay does not find it *(read: Steamworks, overlay)*. So in `floe.pc` the ways stand in an outer `provide` and the window in an inner one:

```blood
pub fn main() needs { std.sys.Env, std.sys.Stdio } {
    provide {
        std.sys.Host, std.sys.Threads.Live, std.tasks.PoolTasks, net.Shelf.Folder(net.folder("floe")), net.Ways.None
        udp.Live(udp.asked_port(), "")
        web.wires.Live(0, ""), web.Live(web.at(asked("--meeting") ?? MEETING))
        steam.session.Real(steam.session.leave()), steam.Valve, steam.Live(480), Prize
        net.Lines(net.game("floe", floe.RULES))
    } { provide { window.Windows, window.Live("Floe") } { floe.play() } }
}
```

### 5.3 A page

```blood
pub layer Live: screen.Screen needs { Page } {
    fn next() -> bool { true }
    fn view() -> screen.View { fit_glass().0 }
    fn hands() -> screen.Hands {
        let numbers: Vec<i32> = Vec.filled(80, 0)
        let count = Page.hands(mut numbers).to_u64()
        let bytes: Vec<u8> = Vec.filled(1_000, 0)
        let long = std.num.min(Page.text(mut bytes).to_u64(), 1_000)
        let h = read_hands(numbers[0..std.num.min(count, 80)], fit_glass().1)
        h.text = std.text.from_utf8_lossy(bytes[0..long])
        h
    }
    fn seen() -> bool { let (wide, high): (u32, u32) = (0, 0); Page.glass(mut wide, mut high) & 2 == 0 }
    fn show(picture: screen.Picture) { Page.show(picture.wide.to_u32(), picture.high.to_u32(), fit_glass().1.to_u32(), picture.dots) }
    fn hungry() -> u64 { Page.hungry().to_u64() }
    fn sound(pairs: [i16]) { Page.sound(pairs) }
    fn copy(text: str) -> screen.Sent { match Page.copy(std.bytes.of_str(text)) { 1 => .Copied, 2 => .Asked, _ => .Failed } }
    fn typing(on: bool) { Page.typing(if on { 1 } else { 0 }) }
}
/// Where this page came from, such as "https://play.example.org". The meeting server is there, too.
pub fn address() -> str needs { Page }
/// The functions of page.js.
pub extern service Page {
    /// The room for the picture, in pixels of the glass. 1: this player has fingers and no keys. 2: nobody can see the page now. 3: both.
    fn glass(mut wide: u32, mut high: u32) -> u32 = "page_glass"
    /// Fills `into` as `read_hands` below reads it and returns how many numbers there are.
    fn hands(mut into: [i32]) -> u32 = "page_hands"
    /// What was pasted or typed since the last call, as UTF-8.
    fn text(mut into: [u8]) -> u32 = "page_text"
    fn show(wide: u32, high: u32, times: u32, dots: [u32]) = "page_show"
    fn hungry() -> u32 = "page_hungry"
    fn sound(pairs: [i16]) = "page_sound"
    /// 0: it could do nothing. 1: it is in the clipboard. 2: the phone asks where to send it.
    fn copy(text: [u8]) -> u32 = "page_copy"
    fn typing(on: u32) = "page_typing"
    fn address(mut into: [u8]) -> u32 = "page_address"
}
```

`page/page.js`, one file of 174 lines, complete in the stubs. It decides nothing. `play(address, ...parts)` fetches the module, gives it the functions above and those of `parts` (the ways' `lines`), calls `start()` once and then `frame(game)`. It returns three functions for tests: `tell(what)` and `known(ticks)` ask the module, `late()` says how many calls into the module took longer than a tenth of a second.

| When | It calls |
|---|---|
| for each picture | `frame` |
| on a key press, a lifted finger or mouse button, a paste | `frame` at once, too: browsers let only a player's own press open a keyboard, a window for sending, or the sound *(read: MDN, user activation)* |
| while the page is hidden | `frame` on each beat of a worker, every 16 ms, and when something has come in. Behind another tab a page gets no pictures, a worker keeps its beat of 60 a second *(measured: hidden-page)*. `seen` says `false`, so nobody paints |
| on `pagehide` | `leave(game)`: goodbye at once |
| on `pageshow` from the browser's store | it loads the page anew, because its match is gone |

- **One canvas**, `getContext('2d', { alpha: false })`, `putImageData` with the picture's own memory, made larger by the style with `image-rendering: pixelated`. The margin gets the colour of the picture's first dot.
- **Sizes** go through `devicePixelRatio`, so one dot of the picture is always a whole number of dots of the glass.
- **`page_copy`**: with fingers and `navigator.share` the phone's own window for sending: `Asked`. Else the clipboard: `Copied`. Both exist only on pages that came over https or from this machine *(read: MDN)*. Else `Failed`, and the game shows the code.
- **`page_typing`** puts the focus into one field that nobody sees, 1 px, and takes it away again. What the phone's keyboard makes of the text comes as so many characters 8 and the new text.
- **No page may leave its own keys to the browser**: arrows and the space bar would move the page. `touch-action: none`, no selecting, no menu for a long press.
- **A gamepad** counts if its mapping is `standard` and the page has the focus: button 0 `button` and `yes`, 1 `back`, 2 `button`, 9 `menu`, 12 to 15 the D-pad, axes 0 and 1 the stick *(read: MDN and W3C, Gamepad)*.
- **An error** in the module puts "Something went wrong. Please load the page again." in place of the picture and stops for good.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#1b5e86">
<title>Floe</title>
<link rel="icon" href="data:,">
<style>
  html, body { margin: 0; height: 100%; overflow: hidden; overscroll-behavior: none; background: #1b5e86 }
  main { position: fixed; top: 0; left: 0; width: 100%; height: 100dvh; display: grid; place-items: center; background: #1b5e86; color: #fff;
    font: 16px system-ui; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none }
  canvas { image-rendering: pixelated }
  input { position: fixed; top: 0; left: 0; width: 1px; height: 1px; padding: 0; border: 0; opacity: 0; font-size: 16px }
</style>
<main><canvas role="img" aria-label="Floe"></canvas></main>
<input aria-label="Code or link" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="go">
<script type="module">
  import { play } from './page.js'
  import { lines } from './web.js'
  globalThis.floe = await play('floe.wasm', lines)
  // Whether another browser or a phone computes the same: open the page with ?known behind its address.
  if (location.search === '?known') setTimeout(() => {
    const before = performance.now(), same = floe.known(36000) === floe.known(0)
    document.querySelector('main').textContent = `${same ? 'The same.' : 'DIFFERENT.'} ${Math.round(performance.now() - before)} ms`
  }, 500)
</script>
```

The page's side of the game, and what lasts from call to call:

```blood
/// What page.js calls. A page has no loop of its own: the browser asks for one picture after the other, and everything that
/// lasts lies in one box between two calls.
namespace floe.page

linear struct Kept { game: floe.Game, room: net.Room<floe.rules.World, floe.rules.Pad, floe.rules.Cue>, ways: Shared<Mutex<net.Table>>, web: Shared<Mutex<web.Desk>>, witness: floe.Witness }

/// Makes a game and gives back its number. 0: that was not possible.
@export("start")
pub fn start() -> u64 {
    provide { web.page.Js, web.page.Browser, page.Page } {
        let ways = net.game("floe", floe.RULES)
        let desk = web.at(page.address())
        provide { net.Ways.None, web.Live(desk.share()), net.Lines(ways.share()), page.Live } {
            let kept = Kept { game: floe.Game.new(false), room: net.open(floe.rules.World.new(net.Net.now())), ways, web: desk, witness: floe.Witness {} }
            match std.hot.try_box_new(kept) { .Ok(number) => number, .Err(back) => { (move back).end(); 0 } }
        }
    }
}
/// Everything that belongs to one picture.
@export("frame")
pub fn frame(game: u64) {
    let .Some(k) = std.hot.try_box_take<Kept>(game) else { return () }
    provide { web.page.Js, web.page.Browser, net.Ways.None, web.Live(k.web.share()), net.Lines(k.ways.share()), page.Live, floe.Prize.None } {
        let _ = k.game.frame(mut k.room)
        k.witness.look(k.room)
        if std.hot.try_box_put(game, move k) is .Some(back) { (move back).end() }
    }
}
/// The page is being closed: goodbye to the others, so that nobody has to wait for this player.
@export("leave")
pub fn leave(game: u64) {
    let .Some(k) = std.hot.try_box_into_inner<Kept>(game) else { return () }
    provide { web.page.Js, web.page.Browser, net.Ways.None, web.Live(k.web.share()), net.Lines(k.ways.share()) } { (move k).end() }
}
/// For tests, one number about a running game. 0: how things stand (0 alone, 1 open, 2 seeking, 3 joining, 4 joined, 5 retrying, 6 out). 1: how many
/// people are here. 2: the phase, from 0 for the lobby to 4 for a match that is won. 3: the last tick that is sure. 4: 1 if the rules have ever
/// computed something else on another machine. 5: how many sums the witness has. 6: where this player's animal is, in pixels to the right of the middle,
/// and 1,000 more. 7: the tick in which it dashed last. 8: 1 if there is a link to copy. From 16 on: the tick of the witness's first sum, that sum, the tick of the next.
@export("tell")
pub fn tell(game: u64, what: u32) -> u64 {
    let .Some(k) = std.hot.try_box_take<Kept>(game) else { return 0 }
    let n: u64 = match what {
        0 => match k.room.status() { .Alone => 0, .Open => 1, .Seeking => 2, .Joining => 3, .Joined => 4, .Retrying => 5, .Out(_) => 6 }
        1 => [p.seat for p in k.room.players() if p.here].len()
        2 => match k.room.world().phase { .Lobby => 0, .Ready => 1, .Play => 2, .Over => 3, .Won => 4 }
        3 => k.room.sure().tick.to_u64()
        4 => if k.room.trouble() == "" { 0 } else { 1 }
        5 => k.witness.seen.len()
        6 => { let w = k.room.world(); if k.room.me() < floe.rules.SEATS { (w.animals[k.room.me()].x / floe.rules.PIXEL + 1_000).to_u64() } else { 0 } }
        7 => { let w = k.room.world(); if k.room.me() < floe.rules.SEATS { w.animals[k.room.me()].dashed.to_u64() } else { 0 } }
        _ => {
            let i = (what.to_u64() - std.num.min(what.to_u64(), 16)) / 2
            if i >= k.witness.seen.len() { 0 } else if what % 2 == 0 { k.witness.seen[i].0.to_u64() } else { k.witness.seen[i].1 }
        }
    }
    provide { web.page.Js, web.page.Browser, net.Ways.None, web.Live(k.web.share()), net.Lines(k.ways.share()) } {
        if what == 8 { n = if k.room.doors().any({ d => d.link != "" }) { 1 } else { 0 } }
        if std.hot.try_box_put(game, move k) is .Some(back) { (move back).end() }
    }
    n
}
/// For tests: the known match as this browser computes and paints it. `known(0)`: what 36,000 ticks of it have to come to.
@export("known")
pub fn known(ticks: u32) -> u64 { if ticks == 0 { floe.KNOWN } else { floe.known_match(ticks) } }

fn Kept.end(move k: Kept) needs { net.Net } {
    let Kept { room, ways, web, .. } = move k
    room.close()
    Shared.release_mutex(move ways)
    Shared.release_mutex(move web)
}
```

The clock, chance and the shelf of a page come from `web.page.Browser` (`ways.md`), because the ones of `std` ask for functions that no browser has: with them the page did not start *(measured: lead)*. The test "the page's module asks for nothing that the two scripts do not offer" (`ways.md`) holds for `floe.wasm` as well.

### 5.4 Tests

```blood
pub struct Stage {
    pub view: View = View { wide: 320, high: 180 }
    /// What the player does next: the first of these goes with the next call of `hands`. When none is left, the last one
    /// stays, without its presses, taps and text.
    pub hands: Vec<Hands> = []
    pub open: bool = true // false: the player closes the game
    pub hungry: u64 = 800 // pairs of sound asked for each time
    pub looks: u64 = 1 // somebody looks at one picture in so many. A match on made-up time has 15,000, and painting them all is nearly all the work
    pub asked: u64 = 0 // how often the game wanted to know whether somebody looks
    pub sends: Sent = .Copied // what `copy` answers
    /// What the game did.
    pub wide: u64 = 0
    pub high: u64 = 0
    pub dots: Vec<u32> = [] // the last picture
    pub shown: u64 = 0 // how many pictures
    pub heard: u64 = 0 // how many pairs
    pub loudest: i32 = 0 // the largest number among them
    pub copied: Vec<str> = []
    pub typing: bool = false
}
pub layer Acted(move stage: Shared<Mutex<Stage>>): Screen needs { std.sys.Clock }
```

A test puts hands in, lets the game run and looks at what came out. The hands are taken one after the other, one for each picture. When none is left, the last one stays as it lies, without its presses, taps and text. Painting is nearly all the work of a picture, and a match on made-up time has about 15,000 of them. With `looks: 60` one in a second is painted.

## 6 Screens and words

There is no title page and nothing to load. Whoever starts Floe stands on the ice at once, with three bots that already play about. To the left the menu; Enter begins.

### 6.1 One frame

```blood
/// The whole game in a window: returns when the player leaves it.
pub fn play() needs { net.Net, net.Shelf, screen.Screen, std.tasks.Tasks, Prize }
/// `quits`: whether the player can end the game from its menu. A page says `false`.
pub fn Game.new(quits: bool) -> Game needs { net.Shelf }
/// Everything that belongs to one picture. `false`: the player wants to end the game.
pub fn Game.frame(mut g: Game, mut room: net.Room<rules.World, rules.Pad, rules.Cue>) -> bool needs { net.Net, net.Shelf, screen.Screen, Prize } {
    let (view, hands, now) = (screen.Screen.view(), screen.Screen.hands(), net.Net.now())
    let thumbs = g.touch.read(hands.fingers, view)
    let stick = if hands.by is .Fingers { (thumbs.0, thumbs.1) } else { (hands.x, hands.y) }
    // 1. The menu takes the presses it wants.
    let facts = g.facts(room)
    let stays = true
    for deed in g.menu.step(g.picture, facts, hands, stick, view, now) { if !g.act(deed, facts, mut room, now) { stays = false } }
    screen.Screen.typing(g.menu.open && g.menu.page is .Join)
    // 2. The room gets the rest.
    room.step(g.pad(facts, stick, hands.button || thumbs.2, room))
    if g.start && !(room.sure().phase is .Lobby) { g.start = false }
    if g.stop && room.sure().phase is .Lobby { g.stop = false }
    g.watch(mut room, now)
    g.mind_the_line(now)
    // 3. Sound: what the match has just told, over the music.
    hear(mut g.mixer, room.cues(), room.world(), room.me(), g.taste.sound)
    if g.menu.clicked { g.mixer.play(CLICK, 40 * g.taste.sound) }
    let pairs = screen.Screen.hungry()
    if pairs > 0 {
        screen.Screen.sound(g.mixer.mix(music(g.song, pairs, g.taste.music)))
        g.song = (g.song + pairs) % (EIGHTH * 6 * BARS)
    }
    // 4. The picture, if anybody can see it.
    if screen.Screen.seen() {
        let (sight, all) = g.look(room)
        g.paint(room.world(), sight, all, g.facts(room), view, hands.by)
        screen.Screen.show(g.picture)
    }
    stays
}
```

In a window `floe.play` calls it until the player quits. In a page `frame` calls it (5.3). It is the only place where hands, room, sound and picture meet.

**Wishes are held down.** "Play" and "End match" do not do anything by themselves. The game holds `start` or `stop` in the pad until `room.sure()` shows that it has happened. So nothing is lost on a bad line. Both are let go when this player gets into another match.

- `goal` and `bots` are held by whoever is first at the table, as they set them. All others hold what the world has.
- `pause` is held while a menu is open, in a match that somebody plays alone.
- While a menu is open the stick and the button belong to the menu, and the animal stands.
- When a match begins, an open menu closes: hands on the animal.

### 6.2 The pages

| Page | Rows from the top | |
|---|---|---|
| Home, in the lobby | **Play** (first at the table only), **Invite**, **Join** (alone only), **Settings**, then **Leave**, or **Quit** when alone (not in a page of a browser) | It is always there, a column at the lower left; upright at the foot, the first row across, the others in pairs |
| Home, in a match | **Continue**, **Invite**, **Settings**, **End match** (first at the table, with others), **Leave** | Opened with Escape, Start or the sign with three bars |
| Home, looking or on the way | **Play** or **Continue**, **Stop**, **Settings** | |
| Home, while the line is down | in a match **Wait**, **Play on without them**, **Leave**, **Settings**; in the lobby **Leave**, **Settings** | It comes by itself after three seconds (6.6) |
| Invite | **Steam friends** (with Steam), **Copy link** or on glass **Send link** (if there is a link), the name of everybody who is here, **Back** | Above the rows the code, twice as large: "ABCDE 23456". Without a code the sentence that says why |
| Steam friends | the names of friends who are online, **Back** | |
| Join | a field, **Go** (if something stands in it), friends whose match one can join, **Anybody**, **Back** | The field says "Link or code" until something is typed. Upright it stands at the top, because a phone's keyboard covers the foot |
| Settings | **Sound** and **Music** with four squares, **First to** 3, 5, 7, **Bots** Normal, Easy, Hard, None, **Back** | The last two change only for the first at the table |
| a person | their name above, **Remove**, **Ban** (for whoever opened the match), **Back** | |

- **Keys, gamepad**: one row up or down, round at the ends; left and right change a setting; `yes` takes the row, `back` goes one page back, `menu` closes. A stick that is held moves on after 0.4 s, then every 0.12 s.
- **Mouse, finger**: a click or tap takes a row, also in the lobby, where the menu is not open. The mouse marks the row that it is moved to; one that lies still leaves the mark to the keys. The wheel moves the mark.
- **Start, Start**: the button that opens the menu on "Play" also takes it.
- **In the lobby the space bar belongs to the animal**, only Enter begins. The row "Play" shows the sign of the Enter key.
- **In a page the first press also turns on the sound** (4.4).

A sheet lies to the left of the floe, 6 px from the edge, 140 px wide; upright at the foot. Rows are 15 px high, 22 for fingers: 44 points on a usual phone. More rows than fit scroll with the marked one, and only when it would leave the sheet. For fingers all rows of all pages always fit.

### 6.3 What a row does

| Row | The room | |
|---|---|---|
| Play | holds `start` | |
| Invite | `admit(.Friends)` as soon as the page opens: friends can come in, and whoever has the link | The door opens before anybody is asked. So a link that is copied works at once |
| Steam friends | `invite()`: Steam's own window, if there is one. Beside it our list, which works without | |
| a friend's name | on Steam friends `invite(id)`, "Invited."; on Join `join(place)` | |
| Copy link, Send link | `Screen.copy`: "Copied.", or the phone's own window, or "It could not be copied. The code is ABCDE 23456." | |
| Go, or Enter in the field | `join(what stands there)` | |
| Anybody | `seek()` | A match that somebody else opened to everybody, or this one, opened to everybody |
| End match | holds `stop`: everybody is back in the lobby | |
| Leave | `leave()` and holds `stop`: alone in the lobby. The others play on | If the line was down and somebody came along who stood still as well, once more `leave()`: they play on there, this player goes |
| Stop | `leave()`: no longer looking, or on the way. This player stays where they are, and their own match goes on | |
| Wait | closes the menu | |
| Play on without them | `leave()`: the same world goes on, bots play for the missing. Whoever stood still as well comes along (`room.md`) | |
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
| the foot | "Kim starts the match." for everybody but the first at the table; "Waiting for the others."; "Again?" with the sign of the button |
| the page | "Something went wrong. Please load the page again." |
| a window without OpenGL | "This PC cannot show the picture. A newer graphics driver may help." |

### 6.5 In a match with friends, in the fewest steps

| | Whoever invites | Whoever comes |
|---|---|---|
| **Both on Steam** | Escape or Start, Invite, Steam friends, the name | takes the invitation in Steam, or "Join Game" on the friend's name. If the game is not running, Steam starts it, and they are in the match |
| **A PC without Steam** | Invite, Copy link, and paste it into any chat | opens the link: the game is there in the browser, and they are in the match. No name, no account, no download. Or they press Ctrl+V in their own Floe |
| **A phone** | Invite, Send link: the phone asks where to | opens the link. The first tap also turns on the sound |
| **Over the phone, by voice** | Invite, and read out the code | Join, type the code, Enter. Small letters, blanks and "-" are fine |
| **Nobody at hand** | Join, Anybody | the same |

- **A pasted link or code joins from anywhere**, also in mid-match: if a text is pasted that is a code, or has at least 6 characters and no blank in it. The present match goes on until the other one is there, and stays if that fails. Letters that are typed count only in the field, and only after Enter or Go.
- **The link of a page stays in its address**, so loading it again leads back to the same seat (`ways.md`).
- **Where the link leads**: to the page on the meeting server that the game was started with, `--meeting`. Until there is a public one it is `http://127.0.0.1:8787`, and only this PC can open it.
- **Whoever comes in** in mid-round has the animal of a bot at once (1.6).

### 6.6 When something goes wrong

One line at the foot of the floe, and never more than one: what goes wrong now, else what was told last, else on whom everybody waits.

| What happens | What the player reads | What they can do |
|---|---|---|
| A search, a way to another match | "Looking for other players ...", "On the way to the other match ..." | play on meanwhile; Stop |
| They are not let in, or sent out | for 4 s the sentence of `why.told()`, such as "This match is over, or the code is wrong." (`room.md`) | Whoever was only refused goes on where they were. Whoever was in the match is alone in the lobby |
| **The line is down** | from the 60th step on "The line is down. Trying to get back in ..." The match stands still. After three seconds the menu comes by itself, with **Wait** marked | wait: the menu goes when the match goes on. Or **Play on without them**, or **Leave** |
| Somebody else's line is down | their name with "...", a bot plays for them | |
| Somebody leaves | their name is gone, a bot has their animal. No message: everybody can see it | |
| The host leaves | nothing. The match goes on | |
| Their own game crashed, and they start it again | within five minutes of the crash the game goes back to the match by itself, three seconds after the start (`ways.md`, `net.Shelf`) | nothing to do |
| Steam, the meeting server or a port does not work | on the page Invite only: the row is missing, or the sentence of that door stands where the code would be | The game plays on without that way |
| Two games do not compute the same | "The two games do not compute the same. Are both up to date?" | |

Why the menu comes by itself: the match stands still, and only the player may decide that it goes on without the others (decision 10). They must not have to look for that. "Wait" is marked, so somebody who is just pressing the button gives nothing up.

### 6.7 Fingers

- **The left half is the stick.** It is wherever the thumb comes down, 14 px of the picture to each side; if the thumb slides farther, the stick comes along. Up to 4 px count as nothing.
- **The right half is the button.** The round sign is only a hint, the whole half counts.
- **The upper right corner**, 40 by 40 px, is the menu.
- In the lobby a tap on a row is a row, everything else steers.
- With thumbs on the glass the signs lie at 38 px from the lower corners. They are painted by the game, so they are part of the picture and of the tests.

### 6.8 What is kept

One line of text in the shelf `taste` (`net.Shelf`, a folder on a PC, the browser's store in a page): "sound 3 music 2 goal 0 bots 0 knows 0". `knows`: 1 has walked, 2 has dashed; with 3 the signs never come again. What cannot be read counts as not written. The key that says who somebody is lies beside it and belongs to `net`.

A second Floe on the same PC finds the folder locked. It is another person and keeps nothing (`ways.md`).

### 6.9 The achievement

```blood
/// What a machine may do when somebody deserves it. `floe.pc` gives it Steam's achievement.
pub service Prize default Prize.None {
    /// This player has won a match in which at least one other person played.
    fn won() {}
}
```

Called once when a match is won in `room.sure()`, by this player, with at least one other person in it. `floe.pc` gives it `ACH_WIN_ONE_GAME`, the achievement of the number 480 that Valve lends to everybody for trying things out *(from memory; the first person with real Steam will see)*. Everywhere else nothing happens.

### 6.10 Starting the programs

| | |
|---|---|
| `floe.exe` | `[--meeting https://play.example.org] [--port 4433] [--steam]`. Without anything: Steam if Steam started it, the meeting server on this PC, no address |
| the page | the address of the meeting server. With `#CODE` behind it, straight into that match. With `?known` it computes the known match and says "The same. 1234 ms" or "DIFFERENT. 1234 ms" |
| `floe-server.exe` | see `ways.md`, "The server program". It prints a line for each way in, such as `room 1  Address: 203.0.113.7:4433/ABCDE23456` |
| `whole.exe` | for tests only: a player without a window, and the proofs (7.4) |
| `floe-tools.exe` | `pictures`, `match`, `rounds 10000`, `icon`, `page` (3.14, 7.2, 7.5) |

## 7 Tests

The names below are the names in the code, word for word. No name stands twice in the whole repository, because the hunt for planted bugs calls each test by its name alone. **There** means: its code is in the stubs, passes `blood check` and has never run. **New** means: the builder writes it from the line here. A bold **Bug:** names what is planted (7.6), and that test has to find it. All numbers in this part are *(computed)* from the rules unless they say something else.

### 7.1 How they run

| Kind | Where | What stands below the game |
|---|---|---|
| The rules, the picture, the sound, the menu | `floe/rules`, `floe`, `screen` | nothing: a world, hands or a picture goes in, something comes out |
| Whole games on made-up time | `floe/whole` | the real room, ways and menus on `pretend.Town`, `pretend.Steam`, `pretend.Browser`, with `screen.Acted`. An hour takes as long as the processor needs for it |
| A window | `window`, `floe/whole` | real Windows. `window.Hidden`: a real window that nobody ever sees |
| Programs beside each other | `floe/whole`, `games/stars` | real UDP and real web lines on 127.0.0.1, on ports that the system picks |
| Real browsers | `floe/whole` | Chrome and Edge without a window, through `tools/browser`. The browser stands in the test itself, everything else is a child in a job of its own (`own_group: true`), so nothing outlives a test |

- One test: `.\b test --exact -k "its name"`. The whole run has no filter, so nothing in it lasts ten minutes. What does is a command of `whole.exe` (7.4) and runs in the acceptance.
- **No test makes a sound, takes the keyboard's focus, reads or writes the clipboard, sends keys or a mouse to anybody but its own window, or listens on another address than 127.0.0.1.** `screen.Acted` has no way out for sound, `window.Hidden` never opens the device, browsers run with `--mute-audio`.
- A test may take 30 s, else it needs `@timeout` *(read: Blood, runner/test_exec.blood)*. Whole games paint one picture a second (`looks: 60`, 5.4), because in a dev build painting costs far more than all the rest.
- Tags: `browser` for those that start one, `rules` for the one test that also runs with `--engine vm`. They are there to run such tests alone, never to leave them out.
- Tests that name a program need it in `out`. It is built first:

```
.\b run floe.tools.main -- page
.\b build --release --target wasm32-unknown-unknown --emit cdylib floe.page -o out/page/floe.wasm
.\b build meeting.server.main -o out/meeting.exe
.\b build floe.house.main -o out/floe-server.exe
.\b build floe.whole.main -o out/whole.exe
```

  Without it the test says "out/whole.exe did not start: ... Build it first. If it was just built, Windows Defender may have taken it away." The test of a planted bug never needs one.
- The linter never ran on the stubs. Two of its rules will bite: `unwired_export` (a function that only tests reach: make it `priv` where the test stands in the file beside it) and `assertless_test`.

### 7.2 The rules

**A quiet world** for tests of one or two animals: phase Lobby, seats `[.Here(pad), .Here(idle), .Empty, .Empty]`, `bots: 3` in both pads. Then the seats 2 and 3 are gone, seat 1 stands at (-28, 28) px and nobody thinks. The ice is whole. Its `ground` is the first number from 1 on for which every pixel from -50 to 60 on the line `y = 0` carries. The first two ticks only seat the two: the setting "no bots" counts from the second one on. Then the test sets place and speed of seat 0 and goes on.

`floe/rules/rules_tests.blood`, there:

| Test | Shows |
|---|---|
| rules: a tick takes everything from its world and the seats | Tag `rules`, also run with `--engine vm`: Blood then refuses every way to time, chance or a file, also in a branch that never runs |

`floe/strange_tests.blood`, there:

| Test | Shows |
|---|---|
| whatever numbers a world holds, the rules and the picture go on | 8 seeds, each with 100 spoiled worlds of 300 ticks that are heard and painted. At least 31 of the 100 were taken as worlds at all. **Bug:** no tidying |

`floe/rules/tick_tests.blood`, new:

| Test | Shows |
|---|---|
| the same number and the same presses give the same match | For 8 seeds two worlds get the same 3,600 ticks of random presses for four people: the same sum (`net.sum_of`) after every 60. One other press in tick 1,800 gives other sums from then on |
| the stick moves at 84 pixels a second, halfway at half of it | From rest at -50 px, stick to the right, 90 ticks: 357 units a tick; halfway 179; while it puffs 134. All three to the last unit |
| a short press dashes about 40 pixels, a full one 100 | From rest at -50 px, stick to the right in the tick of letting go and then nobody pushes: after one tick held 35 to 50 px within 130 ticks, after 45 held 95 to 115 px. Both are at rest then |
| whoever is heavier is thrown less | Seat 0 at -11 px with +400, full and the button held, seat 1 at +11 px with -400: the changes of their speeds are as 2 to 3, within 1 of 100 |
| no seat has an advantage in a collision | 8 seeds, 500 heaps of four that touch, never two in the very same spot: `bump` for all 24 orders of the seats gives the same four places and speeds in that order, to the last unit |
| an animal falls in the seventh tick without ice, not before | At (100, 0) px there is never ice. Six ticks it stands, in the seventh it swims and there is one `Splash`. A tick on ice in between starts the count anew. **Bug:** the sixth |
| the last one who stands gets the fish, and a draw gives none | Three in the water: one `Fish`, one fish more, winner. The last two fall in the same tick: one `Draw`, no fish, no winner, and the next round comes. **Bug:** a fish for a draw |
| a match ends when somebody has enough fish | With `goal` 0, 1, 2 at 3, 5 and 7 fish: phase Won, one `Won`, `age` 0 |
| a start that is held down begins one match | `start` held for 300 ticks: `round` is 1 and there was one `Count` with 3 |
| every seat gets every corner | 200 new rounds: each seat stood in each corner at least 30 times (50 expected). **Bug:** always the own one |
| the pause stops everything for one person and nothing for two | In Play, one person with `pause`: 60 ticks change nothing, not even `tick`. With a second one, also `Away`, it goes on. In the lobby it does nothing. **Bug:** it stops for two |
| only the first person at the table decides, and only in the lobby | `goal` and `bots` of seat 1 do nothing while seat 0 is here, and count once it is empty; in Play nobody's do. **Bug:** they count in mid-match |
| whoever comes takes over the bot, and a button that they hold does nothing | In mid-round a bot's seat becomes `Here`: same place, same fish, and no dash, although the bot had begun one. As a swimmer with the button down they throw nothing until it was let go and pressed again. With the button down in Won they have not asked for another match. **Bug:** the held button counts |
| whoever is away is played by a bot and finds their animal again | `Away` for 300 ticks: it moves. `Here` again: same seat, same fish, `by` is Person |
| without bots empty seats are empty, and one person alone gets easy ones | `bots` 3: with two people the other seats are `Nobody` and `Gone`, their fish 0; with one they are `Bot` and think every 24 ticks |
| another match needs everybody, or eight seconds | Two people in Won. Nobody asks: 2,000 ticks and the clock stands at 240. Both ask in tick 151: it begins at 240. One of the two asks: it begins at 720. A button that has been down since before tick 151 does not ask |
| a bot holds the button as long as its plan says | A normal bot 60 px behind its foe: `Puff`, then `Dash` after exactly as many ticks as `press` said when it was planned. **Bug:** it is asked twice in a tick |
| whoever swims goes the shorter way round and throws once in a second and a half | On the ring at direction 0 with the stick to 24 it goes over 28, not over 8, and is there within 90 ticks. The button goes down and up in turn: two throws are exactly 90 ticks apart |
| a snowball hits whoever stands in its way and nobody who swims | One `Snow`, speed changed by 320 units along its way, the ball is gone. A second swimmer on the same line gets nothing |
| no match goes on for ever | 8 seeds, 20,000 ticks. Every 600 ticks somebody comes, goes or loses their line. Ready lasts at most 120 ticks, Play 3,696, Over 150, Won 720 once somebody has asked. In every tick there are four animals |

`floe/rules/ice_tests.blood`, new:

| Test | Shows |
|---|---|
| every piece says so two seconds before it goes | `melt` for 3,690 ticks on 20 grounds: for each piece one `Creak`, 120 ticks later one `Crack`, and from that tick on its middle does not carry |
| a piece goes exactly when the ice is as old as it says | At `breaks_at - 1` its middle carries, at `breaks_at` not. **Bug:** a tick later |
| no ice is left after 3,690 ticks, and none goes before 495 | 1,000 grounds. 495 is a piece 67 px out with 90 less by chance |
| a start place carries for fourteen seconds | 1,000 grounds, all four places, age 840 |
| a spot belongs to the nearest of all pieces, not only of the nine around | 100 grounds, 1,000 spots each within the 176 by 176 px of the grid, compared with a search through all 121 |

`floe/rounds_tests.blood`, there. A few hundred rounds, because a test is a dev build:

| Test | Shows |
|---|---|
| rounds between bots are fair to every seat and corner, and none is too short or too long | 400 rounds of four normal bots. Of those decided every seat and every corner won 15 to 35 of 100. At most a tenth are draws. The shortest takes 3 s or more, the middle one 20 to 40 s, 95 of 100 at most 55 s, the longest 62 s. At least one snowball in twenty hits |
| hard bots beat normal ones, and normal ones easy ones | Two against two in every order of seats, 200 rounds each: hard against easy wins 60 of 100 or more, neighbours 55 |

**Thousands:** `out/floe-tools.exe rounds 10000`, in the acceptance. The same with 23 to 27 of 100 for every seat and every corner, and 1,000 rounds for each pair of strengths. Its last line gives all numbers. If a bound does not hold, the numbers of 1.4 and 1.8 are turned, never the bound. The first to turn: too long, `45` in `breaks_at` up; too many draws, the 70 px from which bots push; hard bots too weak, `lead`; a seat better than the others, the order in which `nearest` looks.

`floe/whole/guess_tests.blood`, there:

| Test | Shows |
|---|---|
| of the falls that a guess shows, few are taken back | Four players over the Steam stand-in, 60 ms each way, two minutes in which all press this and that. The three guests see more than 20 falls, and at most one in ten was none: the room's word has that animal in the water within half a second or it counts as taken back |

If more are taken back, `Splash` waits for `room.sure()` as `Won` does. It then comes a tenth of a second later for everybody.

### 7.3 Picture, sound, menus and the machine

`floe/moments_tests.blood`, new. `floe/moments.blood` has the fifteen known moments (3.14):

| Test | Shows |
|---|---|
| the known pictures | Every name of `moment_names()` with its sum. The list of names and sums stands in the test. When one differs, the test says its name, its sum now, and `.\b run floe.tools.main -- pictures`; whoever changed the picture on purpose looks at it first (7.5) and then writes the new sum down |
| the known match comes to its number | `known_match(3_600)` has the sum that stands in the test, and `known_match(36_000)` is `KNOWN` (`@timeout` 120 s) |
| every size of the picture can be painted | 40 glasses from 480 by 320 to 7,680 by 4,320, a strip of 2,000 by 200, one of 200 by 2,000, and one of 200 by 100, smaller than anything is made for: every moment, every page of the menu, every way to play (`By`), with and without fingers |
| the same world paints the same picture, whatever was painted before | Each moment after each other one has the same sum as alone |
| in grey no two animals are alike | Each two of the four, in all 32 directions, on ice: with every colour turned into its brightness at least 30 dots in a square of 24 by 24 differ by 30 of 255 or more *(assumed: if two are closer, their colours are moved apart, not the bound)* |
| the painted floe is the floe of the rules | 20 grounds: `Floor.pieces` for all 160 by 160 dots against `rules.piece_under`; water is 255. **Bug:** the row above is not searched |

`floe/menu_tests.blood`, new. `Menu.step` gets `Facts` and `Hands` and gives `Deed`s; no room is needed:

| Test | Shows |
|---|---|
| the rows of every page are those of the specification | Page by page and state by state the words of 6.2 and 6.4, in order |
| every row of every page can be reached with keys, a gamepad, a mouse and a finger | In both shapes: each row gets the mark by `down`, by the stick, by a mouse that moves over it, and gives the same deed for Enter, A, a click and a tap |
| back leads home from everywhere | One to three times `back` close the menu from every page, and never end the game or the match |
| every text fits where it stands | All words, names of 32 broad letters, a list of 1,000 friends, all 15 reasons of `net.Why`: no line is wider than its sheet, no row is painted over another |
| a code that is typed joins only with Go or Enter | Letters that come one by one do nothing by themselves; small letters, blanks and hyphens give the same code |
| a link that is pasted joins at once, however many blanks are around it, and a sentence does not | A link, a link in blanks and line ends, a code however it is written, `steam:NUMBER/CODE` and `127.0.0.1:4433/CODE` join. Any other text with a blank in it, and one shorter than 6, does nothing. **Bug:** the text goes on as it was pasted |
| in the lobby the button belongs to the animal and only Enter begins | Space in the lobby: no deed. Enter: Play. With the menu open space is Enter. **Bug:** space begins |
| a mouse that lies still does not take the mark away from the keys | The mouse lies on row 3, `down` moves from 1 to 2, the mark stays there until the mouse moves. **Bug:** it jumps back |
| Start opens the menu on Play, and Start takes it | A gamepad begins a match with two presses |
| a stick moves one row, and again after 0.4 seconds | Then every 0.12 s, only with a gamepad. The arrow keys move once for each press |
| a long list scrolls with the mark and stays where it is under a mouse | 12 friends, 8 rows: every one can be marked, and the marked one is always seen |

`floe`, one file for each, new:

| File | Test | Shows |
|---|---|---|
| taste_tests | the taste is read as it was written | All values there and back; an empty, a spoiled and a longer text give the values one begins with |
| | the signs go away once somebody has walked and dashed | 41 ticks of walking put the first away, the next dash the second, and they stay away after a new start |
| touch_tests | the stick is where the thumb comes down, and it follows | Under 4 px nothing, 14 px all the way; a thumb that slides on draws the stick after it; the right half never steers |
| | the corner is the menu and not the button | A finger that comes down in the upper right 40 by 40 px never holds the button |
| sound_tests | ten sounds never clip | All ten at once at 256, over the music at its loudest: the largest number is below 32,767 |
| | the music is the same however it is cut | 1,920,000 pairs in pieces of 1 to 4,800 have the sum of one piece, and after 40 s it begins again without a jump |
| | every cue can be heard, and nothing when the sound is off | Each `Cue`, each animal, Sound 0 to 4 |
| | each sound ends in silence | Its last 48 numbers are below 200 of 32,767, so nothing clicks |

`screen/screen_tests.blood`, new:

| Test | Shows |
|---|---|
| every glass gets a whole number and at least 320 by 180 | All sizes from 320 by 180 to 7,680 by 4,320 in steps of 37, both ways up: picture times number fits on the glass, and the picture is at least 320 by 180 or 180 by 320, at most 640 by 400 or 400 by 640. **Bug:** the larger number |
| nothing is painted outside of the picture | Every operation at places from -100 to 100 px beyond all four edges changes nothing it should not, and ends |
| every letter can be read and no two are alike | Each of `A` to `Z`, `a` to `z`, digits and signs has another drawing, `0` and `O`, `1`, `I` and `l` too, and none has a row too many, not even the last one of the list |
| accents are dropped, other scripts are not written | "Zoë" can be written and is as wide as "Zoe"; a name in Greek cannot |
| a stick in its dead zone rests, at its end it is 127 | 7,849 and below in every direction: 0, 0. 32,767 and -32,768: 127 and -127 |
| a thirteenth sound takes the place of the one nearest to its end | Twelve stay, and the sum of all is cut at 32,767, never wrapped |
| hands are taken one after the other | `Stage`: three hands, three calls; the fourth has the stick of the third and none of its presses |

`window/window_tests.blood`, there. Its services are named one by one (5.2):

| Test | Shows |
|---|---|
| what the window shows is what was painted | A picture without two like dots in a row or a column, in a window as it opens, one of 1,001 by 777 and one of 600 by 1,000: read back with `glReadPixels`, every dot of picture and margin is right |
| a window that stands still for five seconds does not hold up the game | The window's thread is stopped, as Windows does while somebody drags it. In 5 s at least 250 pictures are painted, none takes longer than 100 ms. `SuspendThread` is meant for debuggers *(read: Microsoft)*: it may only stop a thread that holds nothing, so 20 pictures go before |
| a hidden window opens no device and asks no clipboard | Ctrl+V reaches the window and brings nothing, `hungry` stays 0 |
| the records have the sizes of Windows | 48, 80, 44, 40 and 16 bytes |
| a notch of the wheel is one row | 120 at once or in three parts |
| a key that is down for a moment counts for 25 thousandths of a second | Down and up between two pictures: the button is held for 25 ms. **Bug:** it is lost |

`floe/tools/files_tests.blood`, new:

| Test | Shows |
|---|---|
| the icon files are those of the code | `floe/pc/floe.ico` is `ico(paint_icon())`, byte for byte, and `floe/page/index.html` holds `link_line()` |

### 7.4 Whole games

`floe/whole/table.blood` sets one up: `Place` has a player's hands and what can be known about them, `sit` runs their frames, `town` says when. `keys("mdy")` gives one key a picture: `m` menu, `b` back, `u` up, `d` down, `y` Enter, `o` the button, `-` nothing.

**On made-up time.** `alone_tests`, `friends_tests`, there; `game_tests`, new:

| File | Test | Shows |
|---|---|---|
| alone | alone against bots a match goes from Enter to a winner, to the next match and back to the lobby | Lobby, countdown, rounds, a winner within 700 s, another match by a press, then Leave in the menu |
| | with Steam, with Steam missing and without it the same hands play the same match | Three programs in one hour, the same hands. At the door they say "Nobody can join just now.", "This copy of the game came without Steam." and nothing. More than 200 worlds are compared, all are equal, the same seat wins |
| friends | a friend who accepts the invitation is in the match | Two people a few seconds after `accept`, and Steam's rules were never broken (`valve.broken` is empty) |
| | when the line is down for good one press plays on without the others | The host's PC stands still for 8 s. Down and Enter: Robin plays on alone, the round goes on |
| | whoever leaves while the line is down is alone in the lobby | The same, with Leave |
| | a link that is pasted brings its player into the match | Kim copies the link in the menu, Robin pastes it with blanks around it |
| game | a press is in the picture of the same frame | Alone and as a guest with 120 ms there and back: the button goes down, and the world that this very frame paints has the own animal puffed up (`Seen` notes `puff`) |
| | a start that is held is let go once everybody has begun | The host starts a match with a guest while 30 of 100 packets are lost: one match begins, once, and when it is over nothing starts by itself |
| | whoever leaves while the line is down does not take the others with them | Four players. The PCs of the host and of one more stop at the same moment, so the two who are left stand still: two of four are no majority. One of them leaves. The other one plays on in the round, and the one who left is alone in the lobby. **Bug:** both are in the lobby |
| | nothing meant for the last match is held down in the new one | Robin sits alone in the room of a server. Its PC stops, Robin presses Play, and nobody answers. Then Robin joins the room of another server, where they are the first at the table again: its lobby stays a lobby. **Bug:** the match there begins by itself |
| | an open menu closes when the match begins | Robin has the menu open while Kim starts: a moment later Robin's stick moves their animal. **Bug:** it stays open |
| | who is not let in plays on, who is sent out is in the lobby | A full match: Robin's own round goes on, "This match is full." stands for 4 s. A removed player: lobby, alone, "You were removed from this match." |
| | the achievement comes once, for a match won against another person | Against bots: never. With a second person: `Prize.won()` once, only for whoever won, also when a tick is run again |
| | a friend is invited from the list and is in the match | The page Friends, a name, Enter, "Invited."; the friend accepts and is there. Steam's own window was asked for once (`valve.windows`), and nothing depended on it |

**Each in its own program or window.** There:

| File | Test | Shows |
|---|---|---|
| address | without Steam the link that one copies brings the other one in | Two games in one program over real UDP on 127.0.0.1, with the menus |
| window | in a window Enter begins, the arrow walks and the space bar dashes | 400 pictures in a real hidden window, keys posted as Windows posts them: more than 8 px and a dash |
| | in a window a gamepad begins, walks and dashes | The same with a made-up gamepad: Start, Start, stick, A |
| programs | two programs meet by the address that one of them shows | `whole.exe` twice, a match of some seconds, more than 20 worlds compared |
| | floe-server holds a match in each of its rooms for players who come by address | `floe-server --rooms 2` and four players. Each two are in one room and compare more than 50 worlds |

**In real browsers**, `pages_tests`, tag `browser`, there. The page comes from `out/meeting.exe` on 127.0.0.1. Each ends with `browser.complaints()` empty and `floe.late()` small: at most 1 call into the module over 100 ms alone, 2 with others, 6 in ten minutes.

| Test | Shows |
|---|---|
| Chrome computes and paints the known match like the programs | `floe.known(36000)` is `KNOWN` |
| Edge computes and paints the known match like the programs | |
| in a page Enter begins, the arrow walks and the space bar dashes | More than 8 px to the right in half a second, and a dash |
| in a page a tap begins, a thumb walks and the other one dashes | 390 by 844 points with fingers |
| in a page a gamepad begins, walks and dashes | |
| in Chrome two pages meet by link, and the match goes on when the one that holds it is covered and when it is closed | One copies the link, the other opens it. The first is covered for 10 s: more than 540 ticks. The one that then holds the room is closed: the other goes on, more than 270 ticks in 5 s |
| in Edge two pages meet by link, and the match goes on when the one that holds it is covered and when it is closed | |
| in Chrome a page that is covered gives the room to a program, which plays on when the page falls silent | Covered for 60 s: more than 3,540 ticks. Then the page says nothing any more, as if its PC had stopped, and the program goes on for 600 ticks and more. So the room had moved |

**The programs of the acceptance.** `whole.exe` is the game without a screen, and each of its proofs stands for a whole piece of the plan. It ends with one line of counts, and with 0 only if everything in it held. `floe/whole/main.blood` lists all its words.

| Command | What runs | Its last line |
|---|---|---|
| `whole --prove known` | The known match in `whole.exe`, `whole-dev.exe`, Chrome and Edge | ten minutes of the known match: release build N, dev build N, Chrome N, Edge N |
| `whole --tour` | 20 rounds of all that Steam does for a match, on the stand-in and on made-up time. What happens in a round stands in `ways.md`, part 9 | rounds 20: lobby 20, invite 20, join game 20, join game closed 20, achievements 20, steam closed 20, identity 20, kick 20, ban 20, quick match 20, public lobbies 20, tickets 20, worlds compared N, different 0, broken 0 |
| `whole --prove minutes` | Two matches of 580 s side by side: a program, a page in Chrome and one in Edge that came by its link. In one with WebRTC and WebSocket, in the other with the WebSocket alone. Halfway Chrome is covered for 20 s | over WebRTC and WebSocket together Chrome got A and B packets, Edge C and D, W worlds compared, 0 differ; over the WebSocket alone ... |
| `whole --prove everybody` | Four players for 600 s and more: two over the Steam stand-in, a page in Chrome, a program over plain UDP | ten minutes with four players, packets over Steam A, a browser's lines B, plain UDP C, W worlds compared, 0 differ |
| `whole --prove server` | `floe-server` with two rooms, four players by address, a minute | floe-server with 2 rooms held a match in each, 4 players for a minute, W worlds compared, 0 differ |
| `whole --prove webtransport` | A page without WebRTC. Once it is in, the meeting server ends: 60 s over WebTransport alone, in Chrome and in Edge | Chrome: T ticks over WebTransport alone, W worlds compared, 0 differ; Edge: ... |
| `whole --prove play` | Window and page, each with keys and gamepad, the page also with fingers; a whole match against bots; a window and a page in one match | 400 pictures in a window with keys, N px and a dash; ... |
| `whole --prove steamless` | One match three times, with Steam, with Steam missing, in a program that has never heard of it | one match of N s to its end with Steam, with Steam missing and in a program without it: W worlds compared, 0 differ, seat S won all three |

How much is enough: 30,000 packets over each named kind of line in ten minutes (36,000 are sent), at least 500 worlds that two players both looked at in ten minutes, 50 in a minute, 20 in half a minute. **How worlds are compared** (`floe/witness.blood`): each game writes down the sums of the worlds that are sure in the first four ticks of every 64. No two games are asked to do anything for each other, and what they wrote is compared afterwards.

**What `room.md` asks of a page** (its 11.7): (a) the hidden page: "in Chrome a page that is covered ..."; (b) the closed one: "... two pages meet by link ..."; (c) no call over 100 ms: `floe.late()` in every test with a page; (d) the step with 1,000 things has no place in Floe, which has eight: it belongs to `net/lab/page.blood`.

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

A real page is seen with `Page.picture()` of `tools/browser`, which writes a PNG. A real window is seen only by a person: agents start none that can be seen, and none that can be heard.

Sound cannot be judged by an agent. The tests say that it is there, does not clip and ends. Whether it is pleasant a person hears (7.8).

### 7.6 Planted bugs

Nineteen, in `floe_bugs()`. Each text stands exactly once in its file, and the program still compiles with each of them planted *(measured: blood check, one after the other)*, so a test can only fail for the right reason.

| File | Planted | Found by |
|---|---|---|
| floe/rules/tick.blood | `if w.animals[i].over <= LEGS { continue }` becomes `if w.animals[i].over < LEGS { continue }` | an animal falls in the seventh tick without ice, not before |
| floe/rules/ice.blood | `piece_under(ground, x, y)) > age }` becomes `piece_under(ground, x, y)) >= age }` | a piece goes exactly when the ice is as old as it says |
| floe/rules/tick.blood | `head.pause && people(seats) == 1 && w.phase is .Play` becomes `head.pause && w.phase is .Play` | the pause stops everything for one person and nothing for two |
| floe/rules/tick.blood | `if w.phase is .Lobby { w.goal` becomes `if true { w.goal` | only the first person at the table decides, and only in the lobby |
| floe/rules/tick.blood | `stand_at(i + turn, 40)` becomes `stand_at(i, 40)` | every seat gets every corner |
| floe/rules/tick.blood | `else { cues.push(.Draw) }` becomes `else { cues.push(.Draw); w.animals[last].fish += 1 }` | the last one who stands gets the fish, and a draw gives none |
| floe/rules/tick.blood | `w.tidy()` becomes `w.paused = false` | whatever numbers a world holds, the rules and the picture go on |
| floe/rules/tick.blood | `for i in 0..SEATS { pads.push(w.pad_of(seats[i], i)) }` becomes `for i in 0..SEATS { let _ = w.pad_of(seats[i], i); pads.push(w.pad_of(seats[i], i)) }` | a bot holds the button as long as its plan says |
| floe/rules/tick.blood | `w.animals[i].held = true;` becomes (gone) | whoever comes takes over the bot, and a button that they hold does nothing |
| floe/water.blood | `for r in std.num.max(row - 1, 0)..` becomes `for r in row..` | the painted floe is the floe of the rules |
| floe/menu.blood | `let pasted = tidy_place(h.text)` becomes `let pasted = h.text.clone()` | a link that is pasted joins at once, however many blanks are around it, and a sentence does not |
| floe/menu.blood | `if h.yes && !h.button && !f.playing` becomes `if h.yes && !f.playing` | in the lobby the button belongs to the animal and only Enter begins |
| floe/menu.blood | `if h.mouse != m.pointed {` becomes `if true {` | a mouse that lies still does not take the mark away from the keys |
| floe/game.blood | `.Leave => { room.leave(); g.stop = true; g.goes = true }` becomes `.Leave => { room.leave(); g.stop = true }` | whoever leaves while the line is down does not take the others with them |
| floe/game.blood | `{ g.start = false; g.stop = false; g.goes = false }` becomes `{}` | nothing meant for the last match is held down in the new one |
| floe/game.blood | `{ g.menu.open = false } // it begins` becomes `{} // it begins` | an open menu closes when the match begins |
| window/window.blood | `d.last < d.pressed + 25_000_000` becomes `false` | a key that is down for a moment counts for 25 thousandths of a second |
| screen/screen.blood | `std.num.min(wide / least_wide, high / least_high)` becomes `std.num.max(wide / least_wide, high / least_high)` | every glass gets a whole number and at least 320 by 180 |
| games/stars/stars.blood | `if w.runners.len() != 4 { w = World.new() }` becomes (gone) | rules: no world and no press ends a tick |

### 7.7 What stands behind the words of the plan

| Piece of the plan | Proved here by |
|---|---|
| 2. The known match gives the same result in the release build, the dev build, Chrome and Edge | `whole --prove known`. The room has its own known match beside it (`room.md`, 11.8) |
| 4. Invite, Join Game with the game running and closed, lobby, ... all pass through our real Steam code | `whole --tour` |
| 5. A page in real Chrome and in real Edge ... plays ten minutes | `whole --prove minutes` |
| 6. One ten-minute match with players over the Steam stand-in, a browser and plain UDP at once | `whole --prove everybody` |
| 7. A room without a player runs as a program of its own | `whole --prove server` |
| 7. Its memory does not grow over 1,000 matches | `accept.thousand.main`: Windows is asked how much each program holds. Eight rooms of `floe-server` with 1,000 players who come, play and go (`whole --customers`), and 1,000 whole matches to their winners in one process (`whole --thousand`). After 200 every list has the size it keeps; at 1,000 it may be 256 KB more, for all together |
| 8. A page in Chrome joins over it | `whole --prove webtransport` |
| 9. Playable in a window and in a browser with keyboard, gamepad and touch, alone against bots or with friends | `whole --prove play` |
| 9. The same code runs with and without Steam | `whole --prove steamless` |
| 10. An agent that has never seen this repository ... | `accept.stranger.main` (8.4) |

The whole file `tools/accept/floe.blood` is in the stubs (`for-accept/floe.blood`), with its lines for building and its bugs:

```blood
fn floe_checks() -> Vec<Check> {
    [
        page(9, [], "the page of Floe", "floe.page -o out/page/floe.wasm")
        blood(9, [], .Build, "what lies beside the page", "run floe.tools.main -- page", .Ends)
        blood(9, [], .Build, "Floe for Windows", "build floe.pc.main -o out/floe.exe", .Ends)
        blood(7, [], .Build, "the program for servers", "build floe.house.main -o out/floe-server.exe", .Ends)
        blood(9, [], .Build, "the program that proves", "build floe.whole.main -o out/whole.exe", .Ends)
        blood(2, [], .Build, "the same as a dev build", "build floe.whole.main --dev -o out/whole-dev.exe", .Ends)
        blood(11, [], .Build, "the tools of Floe", "build floe.tools.main -o out/floe-tools.exe", .Ends)

        program(2, ["The known match gives the same result in the release build, the dev build, Chrome and Edge"], .Think, "ten minutes of Floe, computed four times", "whole --prove known", .Ends)
        program(4, ["Invite, Join Game with the game running and closed, lobby, identity, kick and ban, public lobbies, quick match, dedicated server tickets, achievements, and Steam closing in mid-match all pass through our real Steam code on a stand-in for Steam"], .Think, "all that Steam does for a match", "whole --tour", .Ends)
        program(5, ["A page in real Chrome and in real Edge joins by link and plays ten minutes over WebRTC and WebSocket together, and over WebSocket alone"], .Play, "ten minutes in real browsers", "whole --prove minutes", .Ends)
        program(6, ["One ten-minute match with players over the Steam stand-in, a browser and plain UDP at once, 0 differing worlds"], .Play, "ten minutes with everybody", "whole --prove everybody", .Ends)
        program(7, ["A room without a player runs as a program of its own"], .Play, "a match on floe-server", "whole --prove server", .Ends)
        blood(7, ["Its memory does not grow over 1,000 matches"], .Think, "a thousand matches, measured from outside", "run accept.thousand.main", .Ends)
        program(8, ["A page in Chrome joins over it, or the smallest failing case is written down with its cause"], .Play, "a match over WebTransport alone", "whole --prove webtransport", .Ends)
        program(9, ["Playable in a window and in a browser with keyboard, gamepad and touch, alone against bots or with friends"], .Play, "Floe in a window and in a browser", "whole --prove play", .Ends)
        program(9, ["The same code runs with and without Steam"], .Think, "one match with Steam and without", "whole --prove steamless", .Ends)
        blood(10, ["An agent that has never seen this repository gets from the README to its own working two-player game, using nothing else"], .Think, "the game of a stranger", "run accept.stranger.main", .Ends)
        program(11, [], .Think, "ten thousand rounds between bots", "floe-tools rounds 10000", .Ends)
    ]
}
```

### 7.8 Only a person can try

- Steam's real overlay on the window, with a real invitation and a real second account.
- A real gamepad, on Windows and in a browser.
- Whether the sounds are pleasant and come in time, with speakers, a headset and a TV.
- A phone: thumbs, the bar of the browser, the notch, the keyboard over the page Join, the phone's own window for sending the link, its battery.
- Two homes. How it feels with 40, 120 and 200 ms there and back and 2 of 100 packets lost, and whether the numbers of `room.md` (STALL, REPEAT) annoy anybody.
- Whether movement by whole dots looks smooth, at 60 and at 144 pictures a second.
- Whether four people laugh.
