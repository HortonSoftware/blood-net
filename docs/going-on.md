# Going on

You have a game in `games\mine` and a program in `games\mine_pc`, as [Your first game](first-game.md) made them. The game stays as it is on this whole page. Only what stands around it changes.

## Friends elsewhere

A program names its ways to other players in `main`. This one has all of them. Put both files into `games\mine_pc` in place of the first ones:

```blood
/// The game for friends elsewhere: over Steam, from a browser, by address. It names `steam.session`, so it holds no test.
Package {
    name: "mine.pc"
    version: "0.1.0"
    entry: "mine.pc.main"
    caps: [.Clock, .Env, .Fs, .Net, .Process, .Random, .Scheduler, .Stdio]
    deps: [
        Dep { name: "net" }, Dep { name: "steam", allow_ffi: true }, Dep { name: "steam.session", allow_ffi: true }, Dep { name: "udp" }, Dep { name: "web" }
        Dep { name: "tls.awslc", source: .Blood, allow_ffi: true, caps: [.Fs, .Random] }, Dep { name: "web.wires", caps: [.Clock, .Fs, .Net, .Process, .Random, .Scheduler] }, Dep { name: "window", allow_ffi: true }, Dep { name: "mine" }
    ]
    ffi: Ffi { windows: Link { ld_flags: ["-Wl,/SUBSYSTEM:WINDOWS"] } }
}
```

```blood
/// Mine on a PC, with every way to other players. The window stands inside of the ways: Steam's session has to be open before the window's
/// picture is made, or its overlay does not find it.
namespace mine.pc

/// Where pages lie, and where people with a code find each other: the address of your meeting server. This one is on this PC.
const MEETING: str = "http://127.0.0.1:8787"
/// The number that Valve has given your game. 480 is the one that everybody may use for trying things out.
const APP: u32 = 480

pub fn main() needs { std.sys.Env, std.sys.Stdio } {
    provide {
        std.sys.Host, std.sys.Threads.Live, std.tasks.PoolTasks, net.Shelf.Folder(net.folder("mine")), net.Ways.None
        udp.Live(udp.asked_port(), ""), tls.awslc.Sys, tls.awslc.Live, web.wires.Live(0, ""), web.Live(web.at(MEETING))
        steam.session.Real(steam.session.leave()), steam.Valve, steam.Live(APP), net.Lines(net.game("mine", mine.RULES))
    } { provide { window.Windows, window.Live("Mine") } { mine.play() } }
}
```

The two layers `tls.awslc` are AWS-LC, the TLS with which the program talks to your meeting server. Blood fetches it with the first build and links it in, so nobody has to install anything.

It has no black window beside it any more. If it ends by itself, `start out\mine.exe -RedirectStandardError out\why.txt` writes down what went wrong.

`room.invite()` opens the door on all ways at once, `room.doors()` has one line for each, and `room.join(..)` takes any of the links. All ways lead into the same match. A way that does not work says so at its door and disturbs nothing else. After a `ban(seat)` the link and the address are new ones, because whoever is out knows the old ones. Send the new one to friends who have not come yet.

| Way | Who can come | What it takes |
|---|---|---|
| **Address** | somebody with the same program | You start with `out\mine.exe --port 4433`. In one home that is all. From elsewhere somebody has to open UDP port 4433 in your router for this PC, and you put your public address in front of the link: `203.0.113.7:4433/ABCDEFGHJK`. The first Enter may copy this address, because it is there at once. Press Enter once more for the link of the page |
| **Link** | anybody, in a browser or in the program, with a link or the ten letters | a meeting server that both can reach |
| **Steam** | friends on Steam | Steam, and Valve's file beside the program |

Somebody who came by address has a line to that PC and to the others who came the same way, but none to those who are here over Steam alone. If that PC crashes, the two sides have lost each other: of three on Steam and one by address two are left together. That is not more than half, so they stand still until one of them presses "Play on without them". After a goodbye they play on at once. Where everybody reaches the same meeting server, all have a line to each other.

Windows may ask once whether the program may be reached through its firewall. Whoever said no is not asked again: in "Windows Defender Firewall with Advanced Security", under Inbound Rules, delete the two rules with the program's name, and start it once more. Whoever only goes to others needs no port.

**The meeting server** introduces people to each other, hands out the page of your game, and carries the packets of those whom nothing else connects. It takes no part in a match. The next chapter builds and starts it.

It listens on `127.0.0.1:8787` and speaks plain http, so for now only this PC reaches it. For friends it runs on a machine with a public name, behind a web server or a tunnel on that same machine which speaks https (TLS 1.3) to the outside and hands everything on to port 8787, WebSockets too. The certificate has to come from Let's Encrypt, Google Trust Services or SSL.com: those the game knows on every PC. Then that name stands in `MEETING`: `https://play.example.org`. Stop it and start it as you like: links stay good, because it keeps its secret, in `--keep FOLDER` if you give one. With `--stun stun.example.org:3478`, the name of a STUN server, two homes can often find a line of their own; without it their packets go through your server.

## Your game as a page

1. Copy the folder `games\stars_page` to `games\mine_page`. In its three files write `mine` for `stars` and `Mine` for `Stars`. If your game has a `Cue`, it takes the place of `()` in `exports.blood`: `mine.Cue`. If it has a save, `mine.load()` takes the place of `mine.World.new()` there, and in `leave` `mine.save(k.room.sure())` stands before `(move k).end()`.
2. Build it, put its parts into one folder, and let the meeting server hand them out. The first line and what is copied belong to the folder of this repository. If your game has a repository of its own, go into `blood-net` for the first line, `cd blood-net`, `.\b run floe.tools.main -- page`, `cd ..`, and write `blood-net\` in front of `page`, `web` and `out\page` in the lines with `copy`:

```
.\b run floe.tools.main -- page
.\b build --release --target wasm32-unknown-unknown --emit cdylib --opt=z mine.page -o out\mine\mine.wasm
copy games\mine_page\index.html out\mine
copy page\page.js out\mine
copy web\page\web.js out\mine
copy out\page\notices.txt out\mine
.\b build meeting.server.main -o out\meeting.exe
out\meeting.exe --folder out\mine
```

It says where the page is. The server reads the files when it starts, so start it again after a new build. Build only with `.\b`: it sets a switch without which Blood computes some loops differently in a browser. `--opt=z` halves what a phone has to load. The first line writes `notices.txt`, which says whose work is in the page. It goes along with every page that others can reach.

- **Whoever opens the link is in the match.** Enter invites here as well. A browser lets a page copy only while a key goes down, and the link comes a moment later: the foot says when to press a key once more.
- **A phone has no keys.** The left thumb is the stick. The game has that from `screen.Touch`, in three places: `touch` in `Game`, `read` before `step`, `paint` before `show`. The right thumb is a button, `thumb.2`. From a phone nobody can invite in the small game.
- **Held upright**, a phone shows the same picture smaller, and the thumbs may lie below it.
- **Sound** begins with the first press or tap. Browsers want it so.
- **A page that nobody sees** goes on playing and gives the room to somebody else.
- **The browser** has to be Chrome or Edge from 108 on, Firefox from 101 on, or Safari from 16 on. Nobody has tried it in Firefox and Safari yet.

## Steam

The program above has Steam in it. Without Steam, or without Valve's file, it runs as well, and the door says why nobody can come in that way. For the rest a person has to do some things, in this order:

1. Get Valve's SDK 1.61 with an account for developers, and accept Valve's terms. Put `redistributable_bin\win64\steam_api64.dll` from it beside your program, into `out`. It is not in this repository, and it is not yours to pass on except with a game on Steam.
2. Try it with the number 480, which Valve lends to everybody. It takes two people on two PCs with two accounts who are friends on Steam. Friends see that they play "Spacewar". On your PC: `tools\steam\first.cmd mine.exe`. On the other one three files in a folder are enough, `out\steam-first.exe`, `out\mine.exe` and `out\steam_api64.dll`, and there `.\steam-first.exe --steam --start mine.exe`. Both ask before they open a session.
3. Get a number for your game. It costs 100 USD. Put it into `APP`.
4. On Valve's pages for your game switch on "Use launch command line". Without it Steam warns a friend who presses "Join Game" while your game is closed.
5. Achievements get their names on the same pages. `steam.Own.unlock("NAME")` gives one. The game does not know Steam, so it asks a small service of its own: see `Prize` in [`floe/game.blood`](../floe/game.blood) and [`floe/pc/main.blood`](../floe/pc/main.blood). Give one only for what stands in `room.sure()`, which nobody can take back.

## A room without a player

A program on a machine that is always on can hold matches. [`floe/house/main.blood`](../floe/house/main.blood) is all of it. Copy `floe\house` to `games\mine_house`, and in both files write

| for | |
|---|---|
| `floe.house` | `mine.house` |
| `Dep { name: "floe", caps: [.Clock, .Env, .Fs, .Random, .Scheduler, .Stdio] }` | `Dep { name: "mine" }` |
| `floe.rules.World.new(net.Net.now())`, `floe.rules.Pad` | `mine.World.new()`, `mine.Pad` |
| `floe.SEATS`, `floe.RULES` | `mine.SEATS`, `mine.RULES` |
| `"floe"`, `"Floe"` | `"mine"`, `"Mine"` |
| `480`, twice | the number that Valve has given your game, once it has one |

Then:

```
.\b build mine.house.main -o out\mine-server.exe
out\mine-server.exe --rooms 4 --port 4433 --address 203.0.113.7 --meeting https://play.example.org --folder out\server
```

It prints a line for each room and each way, such as `room 1  Address: 203.0.113.7:4433/ABCDEFGHJK`. These links are what you give to people. Each room takes two UDP ports, from the one that you name upwards. A room that everybody has left begins again with its first world. One that falls over, or stands still for ten seconds, is started afresh and prints its links once more. The one over the meeting server is still good. The other ones are new, so give those out again. Whoever was playing when it fell over plays on without it, and has to leave and open the link once more to meet those who come now. When somebody is banned the room gets new links as well, and prints them: with the old one over the meeting server they could come back. Only when nobody else is there does the room begin again with its old links and without the ban, so ask in every step, as below. By address this server lets in everybody, so there a ban holds only for the copy of the game that they had. Nobody who plays can send somebody out here, because that is up to the host, and the host is this program. What it shall do about somebody who spoils the match is a rule of your own. It goes beside `room.step`: `for seat in [p.seat for p in room.players() if is_unwanted(p)] { room.ban(seat) }`, where `p.id` and `p.name` say who they are. Ctrl+C says goodbye to everybody, and their matches go on among them.

Each room keeps its key in the folder behind `--folder`. By it players know your server again, so give it to nobody, and keep it out of Git.

With `--steam` as well, and Valve's file beside the program, people come in over Steam too. It asks once before it opens a session, and keeps your yes in the same folder, in the file `steam-yes`: whoever starts a server there from then on is not asked.

## Every machine has to compute the same

All machines run your rules, and nothing but the presses goes over the line. So the same world and the same presses have to give the same next world, on every machine. Blood refuses most of what would break that: the clock, chance from outside, files, the network, a `Map` in the world, a change that is made to a copy. What is left for you:

1. **Raise `RULES` with every change of a rule.** Two versions that compute differently cannot meet then.
2. **Chance** comes out of `rng` in the world. Every match of the small game begins with the same stars. For another one each time, give the first world a number from outside: `net.play(World.new(net.Net.now()))`, and `std.rand.seeded(seed)` in it.
3. **Fractions are fine**, `f32` and `f64`: twelve million results of `sin`, `cos`, `sqrt`, `atan2`, `exp` and `pow` were the same to the last bit on a PC, in both kinds of builds and in WebAssembly. A phone has not been tried. Never look at the bits of a number that is none (`0.0 / 0.0`), and never ask on what the game runs (`std.os.target()`). `std.num.clamp` lets such a number through. This does not: `if x >= low && x <= high { x } else if x > high { high } else { low }`.
4. **`room.trouble()`** tells you if two machines ever differ: the tick, and which number in the world. Show it while you build.
5. **Test the rules.** All machines run the same ones, so no match ever finds a wrong rule. A test does.

## When somebody goes

| What happens | What the others see | What your game does |
|---|---|---|
| Somebody leaves, or closes the game | they are gone from `players()`, and their seat is `.Empty` for at least one tick, also if somebody new takes it at once | clears away what was theirs |
| Somebody's line is down, or their game does not call `step` for a while, because a level loads | `here` is `false`, their seat is `.Away` after a second. They come back to the same seat | what your rules say: leave them standing, or let a bot play |
| The one who held the room leaves | nothing | nothing |
| The game that held the room crashes, and more than half of the players are left | hardly anything: up to a fifth of a second there and back the picture stands still for a few hundredths of a second, at a third for about a third. With somebody farther away it can be seconds | nothing |
| The same, and only half of them or fewer are left: one of two, or two of four when two vanished within a second | the match stands still, and after a second `room.status()` is `.Retrying`: from here nobody can tell whether the others play on without them. If the line comes back, so does the match | offer "Play on without them", and call `room.play_on()`. The small game does it with Enter |

## Giving it away

- `.\b build` makes the version for others. Beside the program go `LICENSE` and `THIRD_PARTY.md` of this repository, `THIRD-PARTY-NOTICES.md` and `UNICODE-LICENSE.txt` of `.tools\blood-0.0.30`, and for Steam Valve's file.
- A program with an icon and a name: `windows: Windows { icon: "mine.ico", product: "Mine", description: "Mine", copyright: "Your name" }` in its `package.blood`.
- It needs a processor with AVX2. For PCs without it type `$env:BLOOD_CPU = "generic"` before you build.
- Nobody has signed it, so Windows warns whoever starts it for the first time.
- In [a repository of your own](first-game.md#a-repository-of-your-own) all ways need more of this repository. Take the list of `members` and the `grants` from its `workspace.blood`, put `blood-net/` in front of each member, and copy its `package.lock` beside yours.
