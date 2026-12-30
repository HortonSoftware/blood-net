# Your first game

At the end of this page two windows on your PC play one match: each runs a coloured disc after a star, and both show the same field. You need nothing but this repository. You do not have to know Blood: [Blood in short](#blood-in-short) has what this game uses.

## 1. What has to be there

1. A PC with Windows 10 or 11 with 64 bits.
2. This repository in a folder with a short path and no blanks in it, such as `C:\games\blood-net`.
3. PowerShell in that folder. All commands on this page are typed there.

```
.\b check .
```

`.\b` is Blood. The first call fetches it into the folder `.tools`, about 600 MB. It installs nothing; only Blood's cache lies elsewhere, in your user folder. Then it reads everything in the repository and ends with `ok: check`.

If something is missing, it stops and says what to type. It may ask for [Git](https://git-scm.com) (`winget install Git.Git`, then open a new PowerShell) and for Microsoft's C++ build tools (it prints the command; about 7 GB, and Windows asks for your permission once). Then type `.\b check .` again.

## 2. The game

Make the folder `games\mine` and put three files into it. Every folder in `games` that has a `package.blood` belongs to the repository by itself.

**`games\mine\package.blood`** says what the package is called and which others it uses:

```blood
/// The game. It knows no machine: the programs beside it bring one.
Package { name: "mine", version: "0.1.0", deps: [Dep { name: "net" }, Dep { name: "screen" }], test_deps: [Dep { name: "udp" }] }
```

**`games\mine\mine.blood`** is the whole game:

```blood
/// Mine: two to four players run after a star.
namespace mine

/// What one player holds down. Nothing else travels between the machines.
@derive(Copy, Default, net.Pad) pub struct Pad { x: i8, y: i8 }
/// The world. Every machine has the same one.
@derive(net.World) pub struct Runner { @net.World(smooth: 40) x: i32, @net.World(smooth: 40) y: i32, points: u32, mark: net.Mark }
@derive(net.World) pub struct World { runners: Vec<Runner>, star: u32, rng: std.rand.Rng }
pub fn World.new() -> World { World { runners: [Runner { x: 70 + i * 60, y: 90, points: 0, mark: net.Mark.new() } for i in 0..4i32], star: 4_340, rng: std.rand.seeded(1) } }
fn World.star_at(w: World) -> (i32, i32) { (20 + (w.star % 280).to_i32(), 20 + (w.star / 280 % 130).to_i32()) } // any number is a place on the field

/// The rules: what happens in one sixtieth of a second. A world can come from somebody else's machine, so first every number goes into its bounds.
impl net.Rules<Pad, ()> for World {
    fn tick(mut w: World, seats: [net.Seat<Pad>], mut _cues: Vec<()>) {
        if w.runners.len() != 4 { w = World.new() }
        for r in mut w.runners { r.x = std.num.clamp(r.x, 10, 310); r.y = std.num.clamp(r.y, 10, 170) }
        for i in 0..4u64 {
            let .Here(pad) = seats[i] else { continue }
            w.runners[i].x += pad.x.to_i32() / 50
            w.runners[i].y += pad.y.to_i32() / 50
            if (w.runners[i].x - w.star_at().0).abs() + (w.runners[i].y - w.star_at().1).abs() > 12 { continue }
            w.runners[i].points = std.num.min(w.runners[i].points, 98) + 1
            w.star = w.rng.below(36_400).to_u32()
        }
    }
}
/// What lasts from one picture to the next. The game does not know whether it runs in a window, in a page or in a test.
pub struct Game { pub picture: screen.Picture = screen.Picture.new(), pub inviting: bool = false }
/// One picture, sixty times a second: the hands go into the room, and its world comes out and is painted.
pub fn Game.frame(mut g: Game, mut room: net.Room<World, Pad, ()>) needs { net.Net, screen.Screen } {
    let hands = screen.Screen.hands()
    room.step(Pad { x: hands.x.to_i8(), y: hands.y.to_i8() })
    if hands.yes && !hands.button { room.invite(); g.inviting = true } // Enter: the space bar and a gamepad's A are the button and say yes as well
    for d in room.doors() { if g.inviting && d.link != "" { g.inviting = screen.Screen.copy(d.link) is .Failed } }
    if hands.text != "" { room.join(hands.text.trim()) }
    if hands.back { room.leave() } // Escape. While the line to the others is down it means: play on without them
    let (w, colours): (view World, [u32; 4]) = (room.world(), [0xE4572E, 0x2B7FD4, 0x3FA34D, 0xD25FB0])
    g.picture.begin(screen.Screen.view(), screen.ink(0xF4F1E8))
    g.picture.disc(w.star_at().0, w.star_at().1, 4, screen.ink(0xF5B700))
    for i in room.players().map({ p => p.seat }) {
        g.picture.disc(w.runners[i].x, w.runners[i].y, 8, screen.ink(colours[i]))
        g.picture.write_middle("${w.runners[i].points}", w.runners[i].x, w.runners[i].y - 3, screen.ink(0xFFFFFF))
    }
    let foot = match room.status() { .Alone => "Enter: invite   Ctrl+V: join", .Retrying => "The line is down. Escape: play on without them", s => "$s" }
    g.picture.write_middle(foot, 160, 168, screen.ink(0x333333))
    g.picture.write(room.trouble(), 4, 4, screen.ink(0xE4572E)) // what two machines have computed differently: never anything, if the rules are clean
    screen.Screen.show(g.picture)
}
pub fn play() needs { net.Net, screen.Screen, std.tasks.Tasks } {
    net.play(World.new()) { mut room => let g = Game {}; while screen.Screen.next() { g.frame(mut room) } }
}
```

From the top:

- **`Pad`** is what one player holds down, at most 128 bits. It is all that travels, 60 times a second, so nothing gets lost by a lost packet.
- **`World`** is everything that the rules read and change. It holds numbers, `bool`s, texts, `Vec`s, `Option`s, and structs and enums of these. Each struct of yours gets `mark: net.Mark`: with it Blood refuses code that changes a copy by mistake. `smooth: 40` makes a number move evenly on every screen; a jump of 40 or more stays a jump.
- **`tick`** is the rules: one sixtieth of a second, for all players at once. `seats[i]` is `.Here(pad)` for somebody who plays, `.Away` for somebody whose line is down, `.Empty` for nobody.
- **`Game.frame`** is one picture. `room.step(pad)` takes in what came and runs the ticks that are due. `room.world()` is what you paint. Painting never changes the world.
- **`room`** is the match. `invite` opens the door to people who were invited, and `doors` then has a link for them. `join` takes a link. `leave` leaves.

**`games\mine\mine_tests.blood`** lets the PC try it. Take it as it is; part 5 says what it does:

```blood
/// What the PC can try by itself: two players in one program, over real sockets, whom nobody sees or hears, and two tests that every game has about its rules.
namespace mine

fn player(stage: view Shared<Mutex<screen.Stage>>, port: u16) needs { net.Net, net.Ways, net.Shelf, screen.Screen, std.tasks.Tasks, std.sys.Clock, std.sys.Random, std.sys.Net, std.sys.Poll } {
    provide { net.Shelf.Forget, net.Ways.None, udp.Live(port, "127.0.0.1"), net.Lines(net.game("mine", 1)), screen.Acted(stage.share()) } { play() }
}
/// The next thing that this player does.
fn does(stage: view Shared<Mutex<screen.Stage>>, move h: screen.Hands) { stage.with_mutex { mut s => s.hands.push(h) } }
/// What this player has copied, "" before that.
fn link(stage: view Shared<Mutex<screen.Stage>>) -> str { stage.with_mutex { mut s => if s.copied.len() > 0 { s.copied[0].clone() } else { "" } } }
/// The picture of this player, without the line at its foot, which says something else to each of them.
fn field(stage: view Shared<Mutex<screen.Stage>>) -> Vec<u32> { stage.with_mutex { mut s => if s.dots.len() < 160 * 320 { [] } else { s.dots[0..160 * 320].to_vec() } } }
/// How much there is of the second player's disc.
fn blue(stage: view Shared<Mutex<screen.Stage>>) -> u64 { [d for d in field(stage) if d == screen.ink(0x2B7FD4)].len() }
/// Asks for ten seconds, again and again, whether it has come to that.
fn soon(there: () -> bool from { there }) -> bool needs { std.sys.Clock } {
    for _ in 0..1_000 { if there() { return true }; std.sys.Clock.sleep(std.time.millis(10)) }
    false
}

/// A UDP port that nobody uses now, so that this test can run beside others.
fn free_port() -> u16 needs { std.sys.Net } {
    let .Some(s) = move udp.open_socket(0, "127.0.0.1") else { return 0 }
    let port = s.port()
    (move s).close()
    port
}

@timeout(ms: 60_000)
test "two players meet, and both see the same" {
    let (one, two) = (Shared.new_mutex(screen.Stage {}), Shared.new_mutex(screen.Stage {}))
    defer { Shared.release_mutex(move one); Shared.release_mutex(move two) }
    provide { std.sys.Host, std.tasks.PoolTasks, net.Net.Alone, net.Ways.None, net.Shelf.Forget, screen.Screen.Closed } {
        let port = free_port()
        scope {
            let first = fork { player(one, port) }
            let second = fork { player(two, 0) }
            does(one, screen.Hands { yes: true }) // Enter: invite, and copy the link
            let invited = soon { => link(one) != "" }
            does(two, screen.Hands { text: link(one) }) // Ctrl+V: join
            let met = soon { => blue(one) > 50 && blue(two) > 50 }
            does(two, screen.Hands { x: 127 }) // the arrow to the right, for half a second
            std.sys.Clock.sleep(std.time.millis(500))
            does(two, screen.Hands {})
            let same = met && soon { => field(one) == field(two) }
            one.with_mutex { mut s => s.open = false }
            two.with_mutex { mut s => s.open = false }
            (move first).join_ok()
            (move second).join_ok()
            assert invited && met && same
        }
    }
}

// Run it as `.\b test --engine vm --tag rules`: then Blood refuses it if the rules take the time, chance or anything else from outside.
@tag("rules") test "rules: a tick takes nothing but its world and the presses" {
    let w = World.new()
    for _ in 0..600 { w.tick([.Here(Pad { x: 100, y: 100 }), .Here(Pad { x: 0, y: -100 }), .Away, .Empty], mut []) }
    assert w.runners[0].y > 160 && w.runners[1].y < 20
}
// A sum that does not fit into its type would end the game of everybody who gets such a world.
test "rules: no world and no press ends a tick" (seed: u64, mut t: std.Tape) {
    for _ in 0..50 {
        let w = World { runners: [Runner { x: any(mut t), y: any(mut t), points: any(mut t).to_u32(), mark: net.Mark.new() } for _ in 0..t.pick(8)], star: any(mut t).to_u32(), rng: std.rand.seeded(seed) }
        for _ in 0..20 { w.tick([.Here(Pad { x: any(mut t).to_i8(), y: any(mut t).to_i8() }), .Here(Pad.default()), .Away, .Empty], mut []) }
    }
}
/// Any whole number, the largest and the smallest often.
fn any(mut t: std.Tape) -> i32 { match t.pick(4) { 0 => std.i32.MAX, 1 => std.i32.MIN, _ => t.pick(1 << 32).to_u32().to_i32() } }
```

## 3. The program

The game knows no machine. A program brings one. Make the folder `games\mine_pc` with two files:

**`games\mine_pc\package.blood`**

```blood
/// The game as a program for Windows.
Package {
    name: "mine.pc"
    version: "0.1.0"
    entry: "mine.pc.main"
    deps: [Dep { name: "net" }, Dep { name: "udp" }, Dep { name: "window", allow_ffi: true }, Dep { name: "mine" }]
}
```

**`games\mine_pc\main.blood`**

```blood
/// Mine on a PC. What stands under `provide` is all that the game gets from outside: the machine, the ways to other players, the window.
namespace mine.pc

pub fn main() needs { std.sys.Env } {
    provide {
        std.sys.Host, std.sys.Threads.Live, std.tasks.PoolTasks, net.Shelf.Folder(net.folder("mine")), net.Ways.None
        udp.Live(4433, "127.0.0.1"), net.Lines(net.game("mine", 1)), window.Windows, window.Live("Mine")
    } { mine.play() }
}
```

What stands under `provide` is all that the game gets from outside. `udp.Live(4433, "127.0.0.1")` is the way for other programs on this PC. `net.game("mine", 1)` is the name of your game and the number of its rules: only games in which both are the same can meet, so raise the number whenever you change a rule.

## 4. Two players

```
.\b build mine.pc.main -o out\mine.exe
start out\mine.exe
start out\mine.exe
```

1. Two windows open, and each plays alone. The black window beside each belongs to it: leave it open.
2. Click the **first** window and press Enter. Its foot says "Others can come in.", and the link is in the clipboard. Only the first one can invite: it has the port 4433.
3. Click the second window and press Ctrl+V. Its foot says "You are in the match.", and both windows show two discs.
4. Walk with the arrows. Only the window that you clicked last listens to the keys.
5. Close the first window. The second one plays on, because the first said goodbye.

Close both before you build again: Windows does not replace a program that runs.

If a game ever ends by itself, start it once more as `out\mine.exe`, without `start`: then PowerShell shows what went wrong.

If `out\mine.exe` is missing although the build said nothing, Windows Defender may have taken it away, wrongly. Build it again. If that happens once more, allow it under Windows Security, Virus & threat protection, Protection history.

## 5. Let the PC try it

```
.\b test games/mine
```

- **two players meet, and both see the same** plays what you did in part 4, with two players in one program, real packets and no window. Nobody sees or hears it.
- **rules: a tick takes nothing but its world and the presses** plays ten seconds. Type `.\b test games/mine --engine vm --tag rules` as well: then Blood refuses rules that take the time, chance or anything else from outside, also where the first check cannot see it.
- **rules: no world and no press ends a tick** throws worlds with wild numbers at the rules. A world can come from somebody with a changed game, and a sum that does not fit into its type would end your program.

When your own game has another world, keep all three and change what they build. The first one looks for the blue of the second player: `blue(..) > 50` is "their disc is there".

## 6. When Blood says no

It stops at the first thing it does not like, says where, and mostly how to put it right.

| It says | You wrote | Write |
|---|---|---|
| `.clone()` on a type parameter needs `std.Clone` in its bounds | `let r = w.runners[0]`, or `for r in w.runners` | `w.runners[0].points += 1`, `for r in mut w.runners { r.points += 1 }`, or `for i in 0..w.runners.len()` and `w.runners[i]`. A thing with a mark is never copied |
| this call needs `std.sys.Clock`, which the enclosing definition does not hold | the time in a rule | count ticks in the world, 60 are a second |
| the same with `std.sys.Random` | chance from outside in a rule | `w.rng.below(6)`: the world has its own chance |
| Runner: a change to a copy would be lost without a word | a struct in the world without a mark | `mark: net.Mark` in it, and `mark: net.Mark.new()` where you make one |
| seen: two equal maps can have different orders | a `Map` in the world, here with the name `seen` | a `Vec`, and let things name each other by their number in it |
| expected `i32`, found `u64` | two kinds of numbers in one sum | `.to_i32()`, `.to_u64()`. Lists count in `u64`, places on the picture are `i32` |
| untyped_literal | `let points = 0` | `let points: u32 = 0`, or `0u32` |

Some mistakes show only when they happen, and then they end the program of everybody, because everybody runs the same tick: a `u32` or `u64` that goes below zero, a place in a list that is not there, a sum that does not fit into its type, a division by zero. So let every tick begin as this one does: first the right length for every list, then every number into its bounds.

## 7. Make it yours

Change something, raise the number in `net.game("mine", 1)` in both places, `main.blood` and `mine_tests.blood`, and build again. All of these changes together stand in `games\stars_more`, with a test for each rule.

**A button.** Whoever holds the space bar runs twice as fast. In `Pad` another field `run: bool`; in `frame`, where the pad is made, `run: hands.button`; in the tests `run: false`; and in `tick`:

```
let fast = if pad.run { 2 } else { 1 }
w.runners[i].x += pad.x.to_i32() / 50 * fast
w.runners[i].y += pad.y.to_i32() / 50 * fast
```

**An end.** Whoever has ten begins a new round for all, at the end of the loop in `tick`:

```
if w.runners[i].points >= 10 { for r in mut w.runners { r.points = 0 } }
```

**Eight players.** `x: 40 + i * 30` and `0..8i32` in `World.new`, twice 8 instead of 4 in `tick`, eight colours in `frame`, `net.play(World.new(), seats: 8)`, and eight seats in the tests.

**A sound.** What is heard once is a cue. The rules push it, the picture plays it, and it comes once, also when a tick runs again:

```
@derive(Copy, Eq, net.Cue) pub enum Cue { Caught { who: u8 } }
/// A tenth of a second that grows quieter: 880 waves and 48,000 numbers a second.
fn beep() -> Vec<i16> { [(((n * 1_760 / 48_000) % 2 * 2 - 1) * (4_800 - n)).to_i16() for n in 0..4_800i32] }
```

`Cue` takes the place of `()` in `net.Rules<Pad, ()>`, `Vec<()>` and `net.Room<World, Pad, ()>`, and `_cues` becomes `cues`. In `tick`: `cues.push(.Caught { who: i.to_u8() })`. In `Game` another field, `pub mixer: screen.Mixer = screen.Mixer.new([beep()])`. In `frame`, behind `room.step`, the own star loud and those of the others soft:

```
for c in room.cues() { match c { .Caught { who } => g.mixer.play(0, if who.to_u64() == room.me() { 256 } else { 90 }) } }
let silence: Vec<i16> = Vec.filled(screen.Screen.hungry() * 2, 0)
screen.Screen.sound(g.mixer.mix(silence))
```

**What else there is.** Each file says above every function what it does.

| | | Where |
|---|---|---|
| **The hands** | `x`, `y` from -127 to 127, to the right and down; `button`; pressed since the last picture: `up`, `down`, `left`, `right`, `yes` (Enter, or the button), `back` and `menu` (Escape); `taps`, `mouse`, `fingers`; `text` that was pasted | `screen/screen.blood` |
| **The picture** | 0, 0 is the top left corner. At least 320 by 180 dots, a little more if the window has another shape: `g.picture.wide`, `high`. `begin`, `dot`, `bar`, `frame`, `disc`, `ring`, `line`, `tint` for shadows, `write`, `write_middle`, `width` of a text, `stamp` for small drawings made of digits | `screen/picture.blood`, `screen/letters.blood` |
| **The sound** | `Mixer.play(sound, loud, side, pace)`: 256 is as it was made, `side` from -256 to 256 | `screen/mixer.blood` |
| **The room** | `world`, `cues`, `sure` for what must not be a guess; `me` for the own seat; `players`, `status`, `trouble`; `invite`, `admit`, `seek`, `join`, `leave`, `kick`, `ban`; `doors`, `friends`, `matches` | `net/room.blood` |
| **A larger example** | bots, menus, music, a shaking picture, corrections that nobody sees | [`floe`](../floe) |

## Blood in short

```
let points: u32 = 0                  // a name; it may change: points += 1
let list: Vec<i32> = []              // list.push(3), list.len(), list[0], for n in list { }, for n in mut list { n += 1 }
[n * 2 for n in 0..10u64 if n != 3]  // a list out of another one; 0..10 ends with 9
if a > 0 { 1 } else { 2 }            // is a value; so is the last line of a function
fn far(a: i32, b: i32) -> i32 { (a - b).abs() }
fn World.move_on(mut w: World) { }   // called as w.move_on(); mut: it changes w
struct Star { x: i32, y: i32 }       // Star { x: 1, y: 2 }, star.x
enum Kind { Gold, Bomb { size: u32 } }
match kind { .Gold => 1, .Bomb { size } => size }
if seats[i] is .Here(pad) { }        // only if it is that, and pad is what is in it
let .Here(pad) = seats[i] else { continue }
"$points points, ${points + 1} next" // a text with values in it
std.num.min(a, b)                    // also max, clamp(n, least, most)
dbg(points)                          // prints it while you look for a mistake
test "a name" { assert far(1, 3) == 2 }
```

- `pub` is for other packages. Without it a name is for this package. There is no `import`: write `screen.ink(..)`, the package's name in front.
- A number that is written alone takes the type that is wanted where it stands; if nothing there says which, write `0u32`. Everything else is turned by hand: `.to_i32()`.
- All of Blood: `.tools\blood-0.0.26\share\blood\skill\SKILL.md`, the folder `references` beside it, and `std.sig`, which has every function of the library.

## A repository of your own

Your game can stay in `games`. To keep it apart, put this repository into a folder of yours:

```
C:\games\my-game\workspace.blood
C:\games\my-game\mine\
C:\games\my-game\mine_pc\
C:\games\my-game\blood-net\      this repository
```

`workspace.blood`:

```
Workspace {
    toolchain: "0.0.26"
    members: ["mine", "mine_pc", "blood-net/net", "blood-net/udp", "blood-net/screen", "blood-net/window"]
}
```

Then the commands begin with `.\blood-net\b`, in the folder `my-game`: `.\blood-net\b build mine.pc.main -o out\mine.exe`.

How friends elsewhere get into your match, how it becomes a page, and what Steam needs: [Going on](going-on.md).
