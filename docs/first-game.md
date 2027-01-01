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

Make the folder `games\mine` and put three files into it. Every folder in `games` that has a `package.blood` belongs to the repository by itself. If you want another name, write it wherever `mine` and `Mine` stand on this page.

**`games\mine\package.blood`** says what the package is called and which others it uses:

```blood
/// The game. It knows no machine: the programs beside it bring one.
Package { name: "mine", version: "0.1.0", deps: [Dep { name: "net" }, Dep { name: "screen" }], test_deps: [Dep { name: "udp" }] }
```

**`games\mine\mine.blood`** is the whole game:

```blood
/// Mine: two to four players run after a star.
namespace mine

/// How many can play, at most eight, and the number of these rules. Every program of the game takes both from here. Raise the second one with every change of a rule.
pub const SEATS: u64 = 4
pub const RULES: u32 = 1

/// What one player holds down. Nothing else travels between the machines.
@derive(Copy, Default, net.Pad) pub struct Pad { x: i8, y: i8 }
/// The world. Every machine has the same one.
@derive(net.World) pub struct Runner { @net.World(smooth: 40) x: i32, @net.World(smooth: 40) y: i32, points: u32, mark: net.Mark = net.Mark.new() }
@derive(net.World) pub struct World { runners: Vec<Runner>, star: u32, rng: std.rand.Rng }
pub fn World.new() -> World {
    World { runners: [Runner { x: 320 * (i.to_i32() + 1) / (SEATS.to_i32() + 1), y: 90, points: 0 } for i in 0..SEATS], star: 4_340, rng: std.rand.seeded(1) }
}
fn World.star_at(w: World) -> (i32, i32) { (20 + (w.star % 280).to_i32(), 20 + (w.star / 280 % 130).to_i32()) } // any number is a place on the field

/// The rules: what happens in one sixtieth of a second. A world can come from somebody else's machine, so first every number goes into its bounds.
impl net.Rules<Pad, ()> for World {
    fn tick(mut w: World, seats: [net.Seat<Pad>], mut _cues: Vec<()>) {
        if w.runners.len() != SEATS { w = World.new() }
        for r in mut w.runners { r.x = std.num.clamp(r.x, 10, 310); r.y = std.num.clamp(r.y, 10, 170) }
        for i in 0..SEATS {
            if seats[i] is .Empty { w.runners[i].points = 0; continue } // whoever comes next begins with none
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
pub struct Game { pub picture: screen.Picture = screen.Picture.new(), pub touch: screen.Touch = screen.Touch.new(), pub inviting: bool = false }
/// One picture, sixty times a second: the hands go into the room, and its world comes out and is painted.
pub fn Game.frame(mut g: Game, mut room: net.Room<World, Pad, ()>) needs { net.Net, screen.Screen } {
    let (hands, view) = (screen.Screen.hands(), screen.View { wide: 320, high: 180, ..screen.Screen.view() }) // every screen shows these dots as large as it can
    let thumb = g.touch.read(hands.fingers, view) // on a phone the left thumb is the stick
    room.step(Pad { x: std.num.clamp(hands.x + thumb.0, -127, 127).to_i8(), y: std.num.clamp(hands.y + thumb.1, -127, 127).to_i8() })
    // Enter. The space bar and a gamepad's A say yes as well, but they are the button.
    if hands.yes && !hands.button { if room.status() is .Retrying { room.play_on() } else { room.invite(); g.inviting = true } }
    if hands.back { room.leave(); g.inviting = false } // Escape
    if hands.text != "" { room.join(hands.text.trim()); g.inviting = false } // what was pasted
    // The first link goes into the clipboard as soon as there is one. Until then the foot says how that way stands. Steam invites in a window of its own.
    let ask = if view.touch { "" } else { "Enter: invite   Ctrl+V: join" } // a phone has no such keys: there one comes in by a link
    let hint = ask.clone()
    for d in room.doors() {
        if !g.inviting || d.way == "Steam" { continue }
        g.inviting = d.link == "" || screen.Screen.copy(d.link) is .Failed
        if g.inviting && hint == ask { hint = if d.link == "" { d.state.clone() } else { "Press a key: it copies the link" } }
    }
    let w = room.world()
    let colours: [u32; 8] = [0xE4572E, 0x2B7FD4, 0x3FA34D, 0xD25FB0, 0x7A5AC8, 0x1F9E9E, 0xB8860B, 0x5C6470] // one for each seat
    g.picture.begin(view, screen.ink(0xF4F1E8))
    g.picture.disc(w.star_at().0, w.star_at().1, 4, screen.ink(0xF5B700))
    for i in room.players().map({ p => p.seat }) {
        g.picture.disc(w.runners[i].x, w.runners[i].y, 8, screen.ink(colours[i]))
        g.picture.write_middle("${w.runners[i].points}", w.runners[i].x, w.runners[i].y - 3, screen.ink(0xFFFFFF))
    }
    let foot = match room.status() { .Alone => hint, .Retrying => "The line is down. Enter: play on without them", s => if s is .Open && g.inviting { hint } else { "$s" } }
    g.picture.write_middle(g.picture.cut(foot, 312), 160, 168, screen.ink(0x333333))
    g.picture.write(room.trouble(), 4, 4, screen.ink(0xE4572E)) // what two machines have computed differently: never anything, if the rules are clean
    if view.touch { g.touch.paint(mut g.picture, screen.ink(0x333333)) }
    screen.Screen.show(g.picture)
}
pub fn play() needs { net.Net, screen.Screen, std.tasks.Tasks } {
    net.play(World.new(), seats: SEATS) { mut room => let g = Game {}; while screen.Screen.next() { g.frame(mut room) } }
}
```

From the top:

- **`SEATS`** and **`RULES`**: only games in which both are the same can meet.
- **`Pad`** is what one player holds down: whole numbers and `bool`s, at most 128 bits. It goes out sixty times a second, so a lost packet loses nothing.
- **`World`** is everything that the rules read and change. It holds numbers, `bool`s, texts, `Vec`s, `Option`s, and structs and enums of these. Each struct of yours gets the line `mark: net.Mark = net.Mark.new()`: with it Blood refuses code that changes a copy by mistake. `World` itself needs the line only if nothing in it has a mark. Here its runners have one; a world of numbers and plain lists, such as a board, gets the line too. It never does harm. A list of plain numbers, such as the cells of a board, has no mark: put `@net.World(value: true)` in front of it, and change it only through the world, `w.cells[3] = 1`. `smooth: 40` makes an `i32` or `f32` move evenly on every screen. 40 is the longest way that is still shown as a movement, in the number's own unit; a longer one is a jump. Take ten to fifteen times what the thing goes in one tick: then a wrong guess is put right smoothly too. The runner here goes 2, and 4 with the button of part 7: that makes 40. If a place counts in sixteenths of a dot, 40 dots are `smooth: 640`.
- **`tick`** is the rules: one sixtieth of a second, for all players at once. `seats[i]` is `.Here(pad)` for somebody who plays, `.Away` for somebody whose line is down or whose program has done something else for more than a second, `.Empty` for nobody; `!(seats[i] is .Empty)` asks whether anybody has it. Between two people a seat is `.Empty` for at least one tick: that is the moment to clear away what the last one left. The rules do not say who has just come. For a match that begins anew as soon as two are there, keep a `bool` in the world that says how it was in the tick before, and compare.
- **`Game.frame`** is one picture. Ask `hands` once in it and hand the answer on, because a press is told only once. `room.step(pad)` takes in what came and runs the ticks that are due. `room.world()` is what you paint. Painting never changes the world.
- **`room`** is the match. `invite` opens the door to people who were invited, and `doors` then has a link for them. `join` takes a link. `leave` goes out and plays on alone. `play_on` goes on without people whose line is down. Somebody new gets the lowest free seat, and a program that has just started sits on seat 0. So in a first match the one who invites has seat 0 and the one who joins seat 1. Later that can be otherwise, because whoever leaves keeps the number of their seat. Who opened the match has `host` in `room.players()`, and once they have left, somebody who is still there has it.

**`games\mine\mine_tests.blood`** lets the PC try it. Take it as it is; part 5 says what it does:

```blood
/// What the PC can try by itself: two players in one program, over real sockets, whom nobody sees or hears, and two tests that every game has about its rules.
namespace mine

fn player(stage: view Shared<Mutex<screen.Stage>>, port: u16) needs { std.tasks.Tasks, std.sys.Clock, std.sys.Random, std.sys.Net } {
    provide { net.Shelf.Forget, net.Ways.None, udp.Live(port, "127.0.0.1"), net.Lines(net.game("mine", RULES)), screen.Acted(stage.share()) } { play() }
}
/// What this player does from now on: the stick and the button stay as they are until something else comes, everything else counts once.
fn does(stage: view Shared<Mutex<screen.Stage>>, move h: screen.Hands) { stage.with_mutex { mut s => s.hands.push(h) } }
/// What this player has copied, "" before that.
fn link(stage: view Shared<Mutex<screen.Stage>>) -> str { stage.with_mutex { mut s => if s.copied.len() > 0 { s.copied[0].clone() } else { "" } } }
/// The picture of this player, without the line at its foot, which says something else to each of them.
fn field(stage: view Shared<Mutex<screen.Stage>>) -> Vec<u32> { stage.with_mutex { mut s => if s.dots.len() < 160 * 320 { [] } else { s.dots[0..160 * 320].to_vec() } } }
/// The same as one number.
fn sum(stage: view Shared<Mutex<screen.Stage>>) -> u64 { let all: u64 = 7; for dot in field(stage) { all = (all * 31 + dot.to_u64()) % 4_294_967_291 }; all }
/// How much there is of the second player's disc.
fn blue(stage: view Shared<Mutex<screen.Stage>>) -> u64 { [d for d in field(stage) if d == screen.ink(0x2B7FD4)].len() }
/// Asks for ten seconds, again and again, whether it has come to that.
fn soon(there: () -> bool from { there }) -> bool needs { std.sys.Clock } {
    std.test.wait_until(std.time.seconds(10), std.time.millis(10), there)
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
    provide { std.sys.Host, std.tasks.PoolTasks } {
        let port = free_port()
        scope {
            let first = fork { player(one, port) }
            let second = fork { player(two, 0) }
            does(one, screen.Hands { yes: true }) // Enter: invite, and copy the link
            let invited = soon { => link(one) != "" }
            does(two, screen.Hands { text: link(one) }) // Ctrl+V: join
            let met = soon { => blue(one) > 50 && blue(two) > 50 }
            let before = sum(one)
            does(two, screen.Hands { x: 127 }) // the arrow to the right, until the other one sees it
            let moved = met && soon { => sum(one) != before }
            does(two, screen.Hands {})
            // Where something always moves, two programs never show the same at one moment. So it counts what each of them has shown.
            let (ones, twos): (Vec<u64>, Vec<u64>) = ([], [])
            let same = met && soon { => ones.push(sum(one)); twos.push(sum(two)); twos.contains(ones[ones.len() - 1]) || ones.contains(twos[twos.len() - 1]) }
            one.with_mutex { mut s => s.open = false }
            two.with_mutex { mut s => s.open = false }
            (move first).join_ok()
            (move second).join_ok()
            assert invited && met && same && moved
        }
    }
}

/// The seats in one tick: two people press something, and nobody has the others.
fn table(one: Pad, two: Pad) -> Vec<net.Seat<Pad>> {
    let seats: Vec<net.Seat<Pad>> = Vec.filled(SEATS, .Empty)
    seats[0] = .Here(one)
    seats[1] = .Here(two)
    seats
}
// Run it as `.\b test --engine vm --tag rules`: then Blood refuses it if the rules take the time, chance or anything else from outside.
@tag("rules") test "rules: a tick takes nothing but its world and the presses" {
    let w = World.new()
    for _ in 0..600 { w.tick(table(Pad { x: 100, y: 100 }, Pad { x: 0, y: -100 }), mut []) }
    assert w.runners[0].y > 160 && w.runners[1].y < 20
}
// A world can come from somebody else's machine, with any number in it, and a sum that does not fit into its type would end this program. So this
// writes wild numbers over the bytes of a match that runs, again and again. It knows no field: it fits every game as it is.
test "rules: no world and no press ends a tick" (seed: u64, mut t: std.Tape) {
    let w = World.new()
    for _ in 0..200 {
        let (bytes, at): (Vec<u8>, u64) = ([], 0)
        net.World.write(w, mut bytes)
        assert bytes.len() <= 524_288 // the room takes no larger world
        let (inner, last): (u8, u8) = match t.pick(4) { 0 => (0, 128), 1 => (255, 127), 2 => (0, 0), _ => (255, 255) } // the smallest and the largest number of a type, 0 and -1
        let (from, many): (u64, u64) = (t.pick(bytes.len()), 1 << t.pick(4))
        for i in from..std.num.min(from + many, bytes.len()) { bytes[i] = if i + 1 == from + many { last } else { inner } }
        w = net.World.read<World>(bytes, mut at) ?? net.World.fresh(w) // what is no world never comes this far
        // On each seat, by chance, is nobody, somebody whose line is down, or somebody who presses anything.
        let seats: Vec<net.Seat<Pad>> = [match t.pick(8) { 0 => .Empty, 1 => .Away, _ => .Here(press(mut t)) } for _ in 0..SEATS]
        for _ in 0..10 { w.tick(seats, mut []) }
    }
}
/// Anything that a pad can hold.
fn press(mut t: std.Tape) -> Pad { let at: u64 = 0; net.Pad.read(Pad.default(), [t.pick(256).to_u8() for _ in 0..20], mut at) ?? Pad.default() }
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
        udp.Live(4433, "127.0.0.1"), net.Lines(net.game("mine", mine.RULES)), window.Windows, window.Live("Mine")
    } { mine.play() }
}
```

`udp.Live(4433, "127.0.0.1")` is the way for other programs on this PC. `net.game("mine", mine.RULES)` is the name of your game and the number of its rules.

`.\b build` wants the full name of `main`, `mine.pc.main`; `.\b test` wants the folder, `games/mine`. So does `.\b check games/mine`: it reads only your game and what it uses, and says quickly whether Blood takes it.

## 4. Two players

```
.\b build mine.pc.main -o out\mine.exe
start out\mine.exe
start out\mine.exe
```

The first build takes some minutes and ends with `ok: built`. A warning about `xinput.lib` above it means nothing.

1. Two windows open, and each plays alone. The black window beside each belongs to it: leave it open.
2. Click the **first** window and press Enter. Its foot says "Others can come in.", and the link is in the clipboard. Only the first one can invite, because it has the port 4433. In the second one the foot would say "The port 4433 is not free. Try another one."
3. Click the second window and press Ctrl+V. Its foot says "You are in the match.", and both windows show two discs.
4. Walk with the arrows. Only the window that you clicked last listens to the keys.
5. Close the first window. The second one plays on, because the first said goodbye. Escape goes out of a match without closing the window.

A gamepad steers as well, but it cannot invite: its A is the button.

Close both before you build again: Windows does not replace a program that runs.

If a game ever ends by itself, start it once more as `out\mine.exe`, without `start`: then PowerShell shows what went wrong.

If `out\mine.exe` is missing although the build said nothing, Windows Defender may have taken it away, wrongly. Build it again. If that happens once more, allow it under Windows Security, Virus & threat protection, Protection history.

## 5. Let the PC try it

```
.\b test games/mine
```

The last line counts: `passed=3 failed=0` (more with tests of your own). What it calls `refused` did not even start, and why stands above. `cached` is what has not changed since it last passed: it is not played again. One test alone: `.\b test games/mine -k "two players"`.

- **two players meet, and both see the same** plays what you did in part 4, with two players in one program, real packets and no window. Nobody sees or hears it.
- **rules: a tick takes nothing but its world and the presses** plays ten seconds. Type `.\b test games/mine --engine vm --tag rules` as well: then Blood refuses rules that take the time, chance or anything else from outside, also where the first check cannot see it.
- **rules: no world and no press ends a tick** writes wild numbers into matches that run, and on each seat is, by chance, a player, `.Away` or nobody. A world can come from somebody with a changed game, and a sum that does not fit into its type would end your program. If it fails, Blood writes a very long line of numbers, by which it finds the same match again. Do not read it: type `.\b test games/mine --engine native`, that names the line of your game. With `--seeds 0:300` behind it, it tries 300 matches instead of eight, and skips all tests without a `seed`.

Keep all three in your own game. The last one fits every game as it is. In the first one `blue(..) > 50` is "the disc of the second player is there", and `x: 127` is what that player then does: take something that your game knows. If anything in your game moves by itself, a clock for example, `sum(one) != before` is true although nobody has pressed anything. Then count what only this press brings, as `blue` counts dots: the tiles in that player's colour, for example. The test compares the two pictures above the foot, so paint nothing there that only one of the two sees. In the second one, change what is pressed and what must have come of it.

**To see what the two see**, without a window, put this into the tests, and `keep(one, "one")` and `keep(two, "two")` in front of the line with `one.with_mutex { mut s => s.open = false }`. When the test is through, `out\one.png` and `out\two.png` are the last picture of each:

```
/// The last picture of this player as a file in `out`, each dot three by three.
fn keep(stage: view Shared<Mutex<screen.Stage>>, name: str) needs { std.sys.Fs } {
    let _ = try std.sys.Fs.make_dir_all("out")
    let _ = try std.sys.Fs.write("out/$name.png", stage.with_mutex { mut s => screen.png(s.dots, s.wide, 3) })
}
```

## 6. When Blood says no

It stops at the first thing it does not like, says where, and mostly how to put it right.

| It says | You wrote | Write |
|---|---|---|
| `.clone()` on a type parameter needs `std.Clone` in its bounds | `let r = w.runners[0]`, or `for r in w.runners` | `w.runners[0].points += 1`, `for r in mut w.runners { r.points += 1 }`, or `for i in 0..w.runners.len()` and `w.runners[i]`. A thing with a mark is never copied |
| this call needs `std.sys.Clock`, which the enclosing definition does not hold | the time in a rule | count ticks in the world, 60 are a second |
| the same with `std.sys.Random` | chance from outside in a rule | `w.rng.below(6)`: the world has its own chance |
| Runner: a change to a copy would be lost without a word | a struct in the world without a mark | `mark: net.Mark = net.Mark.new()` in it |
| no impl of `net.World` for `mine.Runner` | a struct in the world without its first line | `@derive(net.World)` above it |
| cells: a world keeps lists, not arrays | `cells: [u8; 9]` in the world | `@net.World(value: true) cells: Vec<u8>` |
| home: give what is in it names | `home: (i32, i32)` in the world | `home: Spot`, and `@derive(net.World) @net.World(value: true) pub struct Spot { x: i32, y: i32 }` |
| seen: two equal maps can have different orders | a `Map` in the world, here with the name `seen` | a `Vec`, and let things name each other by their number in it |
| missing_struct_field: run | a new field in `Pad`, `Runner` or `World` | the field wherever one is made: Blood lists the places, in the tests too |
| x: a pad holds whole numbers and `bool`s | a fraction or an enum in the pad | a stick as two `i8`, an angle as a `u16`, a choice as a `u8` |
| expected `i32`, found `u64` | two kinds of numbers in one sum | `.to_i32()`, `.to_u64()`. Lists count in `u64`, places on the picture are `i32` |
| untyped_literal | `let points = 0` | `let points: u32 = 0`, or `0u32` |
| expected `()`, found another type | the rules have a `Cue` now, and `frame` or `play` does not know it | the same three types everywhere: `net.Rules<Pad, Cue>`, `Vec<Cue>`, `net.Room<World, Pad, Cue>` |
| cannot mutate or move `room` while view `w` borrows it | `let w = room.world()`, and `room.step(..)` or `room.leave()` below it | take the world after them |

Some mistakes show only when they happen, and then they end the program of everybody, because everybody runs the same tick: a `u32` or `u64` that goes below zero, a sum that does not fit into its type (both are `blood trap: integer_overflow`), a place in a list that is not there (`bounds_check`), a division by zero. Blood names the file and the line; in a test it does so with `--engine native`. So let every tick begin as this one does: first the right length for every list, then every number into its bounds.

## 7. Make it yours

Change something, raise `RULES` in `mine.blood`, and build again. What stands in a frame of its own below is in `games\stars_more` as well, all of it at once, with a test for each rule.

**A button.** Whoever holds the space bar runs twice as fast. In `Pad` another field `run: bool`; in `frame`, where the pad is made, `run: hands.button || thumb.2`, so that on a phone the right thumb does it; in the tests `run: false`; and in `tick`, in place of the two lines that move the runner:

```
let fast = if pad.run { 2 } else { 1 }
w.runners[i].x += pad.x.to_i32() / 50 * fast
w.runners[i].y += pad.y.to_i32() / 50 * fast
```

That is a button that is held down. For what happens once with each press, such as a jump, let the runner remember how the button was before: with `held: bool` in `Runner` it jumps `if pad.run && !w.runners[i].held`, and `w.runners[i].held = pad.run` stands behind that.

**An end.** Whoever has ten begins a new round for all, at the end of the loop in `tick`:

```
if w.runners[i].points >= 10 { for r in mut w.runners { r.points = 0 } }
```

To show first who has won, keep a number of ticks in the world that counts down, and let `tick` do nothing else until it is 0. What you clear away for an `.Empty` seat, here `for i in 0..SEATS { if seats[i] is .Empty { w.runners[i].points = 0 } }`, stands above that early `return`: a seat may be `.Empty` for one tick only, and otherwise the next player gets what the last one left. To begin all of it anew write `w = World { rng: w.rng.clone(), ..World.new() }`: with `World.new()` alone every round would have the same chance.

**Eight players.** Write 8 for 4 at `SEATS`. Everything else goes by it.

**Things that come and go**, such as balls, keep their places. Begin with a list of all of them, each with `alive: false`. A new one takes the first free place, `for b in mut w.balls { if !b.alive { b.x = 160; b.alive = true; break } }`, and whoever is gone gets `alive: false` again. If you take one out of the middle instead, all behind it get another number, and on the screen one glides to the place of the next.

**A sound.** What is heard once is a cue. The rules push it, the picture plays it, and it comes once, also when a tick runs again:

```
@derive(Copy, Eq, net.Cue) pub enum Cue { Caught { who: u8 } }
/// A tenth of a second that grows quieter: 880 waves and 48,000 numbers a second.
fn beep() -> Vec<i16> { [(((n * 1_760 / 48_000) % 2 * 2 - 1) * (4_800 - n)).to_i16() for n in 0..4_800i32] }
```

`Cue` takes the place of `()` in `net.Rules<Pad, ()>`, `Vec<()>` and `net.Room<World, Pad, ()>`, and `_cues` becomes `cues`. In `tick`: `cues.push(.Caught { who: i.to_u8() })`. A function of your own that pushes cues, `fn World.catch_star(mut w: World, i: u64, mut cues: Vec<Cue>)`, is called `w.catch_star(i, mut cues)`. In `Game` another field, `pub mixer: screen.Mixer = screen.Mixer.new([beep()])`. In `frame`, behind `room.step`, the own star loud and those of the others soft:

```
for c in room.cues() { match c { .Caught { who } => g.mixer.play(0, if who.to_u64() == room.me() { 256 } else { 90 }) } }
g.mixer.send()
```

A test gives `tick` a list of its own and compares: `let cues: Vec<Cue> = []`, `w.tick(seats, mut cues)`, `assert cues == [.Caught { who: 0 }]`.

**A press that happens once**, such as a move in a board game. What `step` gets is held down: between two ticks only the last one counts. A click, `up` or Enter that goes straight into the pad is lost now and then. So hold it down until the world that is sure has it, together with a number that says for which world it was meant. Here whoever clicks puts the star there. In `Pad` `put: u16, after: u8`; in `World` `puts: u8`, which counts such clicks; in `Game` `pub put: u16 = 0, pub after: u8 = 0`. In `tick`, behind the two lines that move the runner:

```
if pad.put != 0 && pad.after == w.puts { w.star = pad.put.to_u32() - 1; w.puts = w.puts % 200 + 1 }
```

In `frame`, before `step`, and then `put: g.put, after: g.after` in the pad:

```
if room.sure().puts != g.after || room.status() is .Joining { g.put = 0 }
for (x, y) in hands.taps { if x >= 20 && x < 300 && y >= 20 && y < 150 { g.put = ((y - 20) * 280 + x - 19).to_u16(); g.after = room.sure().puts } }
```

The first line lets go: everybody has it, or somebody else was faster, or this player is on the way into another match. In a board game the number of stones on the board does the same as `puts`. There `tick` looks only at the seat whose turn it is, and while that one is `.Away` it returns at once: the match waits for them. Here too, what you clear away for an `.Empty` seat stands above that `return`.

**A save.** The game begins with the world that was kept last, and keeps the new one when its window closes:

```
/// Keeps a world until the next start, behind a number that says what it is made of. Give it `room.sure()`, which nobody can take back.
pub fn save(w: World) needs { net.Shelf } {
    let bytes: Vec<u8> = []
    net.World.write(net.World.shape<World>(), mut bytes)
    net.World.write(w, mut bytes)
    let _ = net.Shelf.put("save", bytes)
}
/// The world that was kept last. A new one if there is none, or if a world had other fields then.
pub fn load() -> World needs { net.Shelf } {
    let (bytes, at): (Vec<u8>, u64) = (net.Shelf.get("save"), 0)
    if (net.World.read<u64>(bytes, mut at) ?? 0) != net.World.shape<World>() { return World.new() }
    net.World.read<World>(bytes, mut at) ?? World.new()
}
pub fn play() needs { net.Net, net.Shelf, screen.Screen, std.tasks.Tasks } {
    net.play(load(), seats: SEATS) { mut room => let g = Game {}; while screen.Screen.next() { g.frame(mut room) }; save(room.sure()) }
}
```

A name such as "save" is made of lower-case letters and `-`; what begins with `net-` belongs to the library. More than 65,536 bytes are not taken. If the world has other fields since then, `load` gives a new one.

**What else there is.** The files say more about each.

| | |
|---|---|
| **The hands**, `screen/screen.blood` | How things stand: `x`, `y` from -127 to 127, to the right and down; `button`; `fingers`. What came since the last picture: `up`, `down`, `left`, `right`, `yes` (Enter, or the button), `back` and `menu` (Escape); `taps`, the places `(x, y)` of clicks; `mouse`, `.Some((x, y))` if it moved; `text` that was pasted |
| **The picture**, `screen/picture.blood`, `screen/letters.blood` | 0, 0 is the top left corner, and every number is an `i32`. `dot(x, y, ink)`, `bar(x, y, wide, high, ink)`, `frame` for the edge of a bar, `line(x, y, to_x, to_y, ink)`, `disc(x, y, radius, ink)`, `ring(x, y, radius, thick, ink)`, `tint(x, y, wide, high, ink, part)` for shadows: 256 covers. `write(text, x, y, ink)` and `write_middle`; with a 2 behind the ink the letters are twice as large; `width(text)`; `cut(text, wide)`, as much of it as fits. `stamp(screen.Art.read(".1.\n111"), x, y, inks)`: a small drawing, each digit one of the `inks` |
| **Its size** | This game paints 320 by 180 dots for every screen. To fill each one, give `begin` what `Screen.view()` says, and paint by `g.picture.wide` and `high`: at least 320 by 180, on a phone held upright 180 by 320 |
| **A stick for phones**, `screen/touch.blood` | `read` makes `x`, `y` and a button out of `fingers`, `paint` shows both |
| **The sound**, `screen/mixer.blood` | `Mixer.new([one, two])`, `play(0, loud, side, pace)`: 256 is as it was made, `side` goes from -256 to 256. `send()` once in every picture |
| **The room**, `net/room.blood` | `world()`, `cues()`, and `sure()` for what must not be a guess. `me()`, the own seat; `players()`, each with `seat`, `here`, `host` for the one who opened the match, and `name`, which only Steam knows. `status()`: `.Alone`; `.Open`, the door is open and nobody else is here yet; `.Joined`, somebody else is in the match, for the host as well; `.Seeking`, `.Joining`, `.Retrying` or `.Out(why)`; and in a text a sentence for the player. `trouble()`. `invite()`, `join(link)`, `leave()`, `play_on()`. With Steam `seek()` goes to any open match, or opens this one to everybody. Only the host can say who may come without an invitation, `admit(.Friends)`, `admit(.Everybody)` or `admit(.Nobody)`, and send somebody out, `kick(seat)` or, for good, `ban(seat)`. `doors()`, each with `way`, `open`, `state` and `link`. `friends()` and `matches()`, each with a `place` for `join`: ask in every picture while you show them |
| **A player in a test**, `screen/stage.blood` | `Stage`: `hands`, what this player does next, one after the other; `dots`, `wide` and `high`, the last picture; `copied`; `open`, and `false` closes the game; `view`, another size or a phone |
| **A larger example**, [`floe`](../floe) | bots, menus, music, a shaking picture |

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
match kind { .Gold => 1, .Bomb { size } => size }   // .Bomb { size: _ } if the size does not matter
if seats[i] is .Here(pad) { }        // only if it is that, and pad is what is in it
let .Here(pad) = seats[i] else { continue }
while a > 0 { a -= 1 }               // also loop { }, break, continue, return
"$points points, ${points + 1} next" // a text with values in it
std.num.min(a, b)                    // also max, clamp(n, least, most)
let _ = dbg(points)                  // prints it, in a test that fails and in a program built with --dev
test "a name" { assert far(1, 3) == 2 }
```

- `pub` is for other packages. Without it a name is for this package. There is no `import`: write `screen.ink(..)`, the package's name in front.
- A number that is written alone takes the type that is wanted where it stands; if nothing there says which, write `0u32`. A fraction is an `f32` and always has a dot: `2.0`. Everything else is turned by hand: `.to_i32()`, `.to_f32()`. What does not fit is cut off without a word, `300i32.to_i8()` is 44, so clamp it first. For fractions there are `std.f32.sqrt(x)`, `sin`, `cos`, `atan2(y, x)` and more. Rules may use them; what to mind is in [Going on](going-on.md#every-machine-has-to-compute-the-same).
- All of Blood: `.tools\blood-0.0.30\share\blood\skill\SKILL.md`, the folder `references` beside it, and `std.sig`, which has every function of the library.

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
    toolchain: "0.0.30"
    members: ["mine", "mine_pc", "blood-net/net", "blood-net/udp", "blood-net/screen", "blood-net/window"]
}
```

Then the commands begin with `.\blood-net\b`, in the folder `my-game`: `.\blood-net\b build mine.pc.main -o out\mine.exe`.

How friends elsewhere get into your match, how it becomes a page, and what Steam needs: [Going on](going-on.md).
