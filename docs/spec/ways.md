# Ways to other players

Everything below the room: the service `net.Net`, and Steam, browsers, plain UDP and WebTransport under it, with the programs that belong to them. The room itself is in [room.md](room.md), the game in [game.md](game.md), how one works here and what proves what in [checks.md](checks.md). Written for Blood 0.0.30.

**How to read it.** A claim that carries weight says how it is known: *(measured)*, *(read: where)* or *(assumed)*. Everything without a mark is a decision. Every signature stands in its file with a comment; only `net.Net` stands here as well. Where this text and a file differ in a name or a signature, the file is right. Where they differ in a rule, one of the two has a fault. Numbers and sentences in quotes are exact: code and tests use them as they stand here.

**Parts.** [0 The whole](#0-the-whole) · [1 The seam](#1-the-seam) · [2 Steam](#2-steam) · [3 The stand-in for Steam](#3-the-stand-in-for-steam) · [4 Browsers](#4-browsers) · [5 Plain UDP](#5-plain-udp) · [6 WebTransport](#6-webtransport) · [7 The server program](#7-the-server-program) · [8 Strangers](#8-strangers) · [9 Tests](#9-tests) · [10 Packages and notices](#10-packages-and-notices) · [11 Open questions](#11-open-questions)

Whoever changes one way, or writes a second one that plays with it, needs parts 0, 1 and 8 and the part of that way.

## 0 The whole

A room speaks to one service, `net.Net`. One layer stands behind it, `net.Lines`. It makes one *peer* out of all *lines* to the same start of a game. Under it stand the ways, one above the other. Each keeps its own lines and hands every call down as well.

```
room  ->  net.Net  =  net.Lines  ->  net.Ways  =  steam.Live  ->  web.Live  ->  udp.Live  ->  net.Ways.None
                                                      |              |              |
                                                 steam.Client     web.Pipes    std.sys.Net
```

Every way has two halves. The lower one touches the outside and decides nothing: `steam.Valve`, `web.wires.Live`, `web.page.Pipes`, `std.sys.Net`. The upper one decides everything and is what the tests run: `steam.Live`, `steam.Serve`, `web.Live`, `udp.Live`. A stand-in only ever replaces the lower half.

| Package | What it is | In a game on a PC | In a page | In a server |
|---|---|---|---|---|
| `net` (`ways.blood`, `why.blood`, `below.blood`, `lines.blood`, `shelf.blood`, `keys.blood`) | the seam, the lines, keys, what is kept | yes | yes | yes |
| `steam`, `steam.valve` | Steam as a way, achievements, Valve's functions | yes | no | if asked for |
| `steam.session` | the four calls that open and close a real session | only in the package of the program | no | only in the package of the program |
| `steam.first` | the program for the first real session | - | - | - |
| `web` | browsers as a way | yes | yes | yes |
| `web.page` with `web.js` | the browser's half | no | yes | no |
| `web.wires` | the same half out of sockets, TLS and WebRTC | yes | no | yes |
| `webtransport` | pages that come in over WebTransport | inside `web.wires` | no | inside `web.wires` |
| `udp` | plain UDP as a way, and the one UDP socket | yes | no | yes |
| `meeting`, `meeting.server` | the meeting server: its rules, and the program | - | - | - |
| `house` | what makes a server program out of a room | no | no | yes |
| `trial`, `trial.page`, `trial.program` | the ways without a game, for tests | - | - | - |
| `pretend` | made-up Steam, browsers, clock and chance | - | - | - |
| `vendor/rtc`, `vendor/p256` | a WebRTC data channel without a browser | inside `web.wires` | no | inside `web.wires` |

A game on a PC. Blood sorts the layers of one `provide` by itself. Only one order matters: the window stands in a `provide` of its own inside of Steam's, because its picture has to be made after Steam's session is open.

```blood
/// A game on a PC.
pub fn main() needs { std.sys.Env, std.sys.Stdio } {
    provide {
        std.sys.Host, std.sys.Threads.Live, std.tasks.PoolTasks, net.Shelf.Folder(net.folder("floe")), net.Ways.None
        udp.Live(udp.asked_port(), "")
        tls.awslc.Sys, tls.awslc.Live, web.wires.Live(0, ""), web.Live(web.at("https://play.example.org"))
        steam.session.Real(steam.session.leave()), steam.Valve, steam.Live(480)
        net.Lines(net.game("floe", 3))
    } { provide { window.Windows, window.Live("Floe") } { floe.play() } }
}
```

A page. The browser calls exported functions, so the layers are made anew in every call, and what lasts lies in two shares: what `net.game` and what `web.at` give. `trial/page` is the shortest whole page.

```blood
linear struct Kept { ways: Shared<Mutex<net.Table>>, web: Shared<Mutex<web.Desk>>, .. }

@export("frame")
pub fn frame(page: u64) {
    let .Some(k) = std.hot.try_box_take<Kept>(page) else { return () }
    provide { web.page.Js, web.page.Browser, net.Ways.None, web.Live(k.web.share()), net.Lines(k.ways.share()) } { one(..) }
    if std.hot.try_box_put(page, move k) is .Some(back) { (move back).end() }
}
```

A server: the parent, or one room (`floe/house/main.blood`).

```blood
pub fn main() -> u8 needs { net.Ways, std.sys.Env, std.sys.Stdio } {
    let plan = match house.plan(std.os.args()) { .Ok(p) => p, .Err(why) => { std.sys.Stdio.eprintln(why); return 2 } }
    provide { std.sys.Host, std.sys.Threads.Live, std.tasks.PoolTasks, house.Console.Live, house.Windows } {
        let leave = steam.session.leave_in(plan.folder) // asked once, before the rooms start
        if plan.room == 0 { return house.keep(plan, 480) }
        provide {
            net.Shelf.Folder(plan.own_folder())
            udp.Live(plan.own_port(), plan.address)
            tls.awslc.Sys, tls.awslc.Live, web.wires.Live(plan.page_port(), plan.address), web.Live(web.at(plan.meeting))
            steam.session.Real(leave), steam.Valve, steam.Serve(480, "Floe")
            net.Lines(net.game("floe", 3))
        } { house.hold(plan) { mut life => play(mut life) } }
    }
    0
}
/// One match after the other. The whole body stands at `house.hold`.
fn play(mut life: house.Life) needs { house.Console, net.Net, std.sys.Clock, std.tasks.Tasks } { .. }
```

`house.Console.Live` stands in the outer `provide`, so it ends after the ways: until then Windows ends nobody in the middle of a goodbye.

Rules for every way:

1. **Nothing waits.** Every function returns at once. `Client.start` may hold up its caller for a moment, so it runs while nothing is locked ([Starting](#starting-and-ending)). Only the end of the program takes its time: 100 ms with Steam, and up to half a second for the goodbyes on browsers' lines. It waits for no look-up of a name *(measured: gone 51 ms after the last line of `main` at the latest, in the middle of a look-up of 8 s)*.
2. **Two threads.** The room's second thread goes on while the game is busy. So any two functions of `net.Net` may run at the same time. Each layer keeps all it knows in one `Mutex`. Calls go only downwards, so two threads cannot block each other for good.
3. **Time and chance come only from `std.sys.Clock` and `std.sys.Random`.** Sending comes only from the lower half.
4. **Whatever comes from outside is checked before it is used.** A sum that overflows, an index out of range and a slice past the end each end the program. Every function that reads bytes or text gives `.None` or `false` for anything it does not know. That holds for `Hello.read`, `Badge.read`, `Ask.read`, `Answer.read`, `udp.Word.read`, `card_of`, `sdp_of`, `code_in`, `place_in`, `wish_in`, every `read` in `steam.valve` and `Seal.unwrap`.
5. **What fails in one way is told at its door and stays there.** A way in trouble answers `send` with `false`, tells `Shut` for its lines, and hands calls down as before.
6. **In `main` the braces of `provide` hold the call of a named function.** So `main` shows the ways at one glance, and what runs on them stands below.
7. **A layer with a parameter or with state starts no thread that uses what the layer was given.** `blood check` refuses it: "a dedicated thread cannot reach a layer with state" *(measured)*. The way out: the thread gets a layer of its own, as `web.wires.Live` gives its thread `Dns.Live` and `TlsRoots.Live`. A made-up `Dns` under that layer is therefore never asked.

## 1 The seam

### The service

This block is `net/ways.blood`, and it stands word for word in [room.md](room.md) as well. All three change together.

```blood
/// No packet of a room is larger. Every way carries this much in one piece, with all that it wraps around it.
pub const PACKET: u64 = 1_100

/// One start of a game on some machine. Compare it and hand it back, nothing else. No number is ever given twice.
@derive(Copy, Eq, Show)
pub struct Peer { pub id: u64 }

/// What a program notes for the next one that this player starts here, about the last match in which they had company: its number, the number of the room
/// in which the program stood last, its place and its life there as a number names them, and who else may go on from there, one life for each place. The
/// ways keep it and read nothing in it. `game` 0: nothing is noted.
@derive(Copy, Eq, Show)
pub struct Past { pub game: u64 = 0, pub num: u64 = 0, pub me: u64 = 0, pub with: u64 = 0 }

/// Who somebody is, by the word of the ways and never of a packet.
pub struct Who {
    /// The number of this start of their program. Another start is another number, also on the same PC. The upper 32 bits come from the
    /// player's key, which one running program has at a time: whoever comes back with the same ones has started the game again on the
    /// same PC, and what ran there before is gone for good.
    pub start: u64 = 0
    /// All that is proven, the strongest first: "steam:7656..." or "key:" and 64 hex letters. Theirs tomorrow too. A seat
    /// belongs to whoever proves one of these. Empty: nobody vouches for them.
    pub ids: Vec<str> = []
    /// What Steam calls them, as their own machine tells it: at most 32 characters, no line breaks, and nobody vouches for it. ""
    /// for everybody who comes another way: nobody types a name.
    pub name: str = ""
    /// "steam:..." of the one whose copy of the game this is, if Steam said that it is borrowed; else "".
    pub owner: str = ""
    /// Whether they are where this player wants to go: since the last `dial` they have named a place that is tried for it, or their line leads to
    /// the address that was asked for. Without a `dial` nobody is.
    pub there: bool = false
    /// Only in what `who(.None)` says, else 0: a number drawn for this start that nobody else ever hears. What a program draws from it nobody can guess.
    pub secret: u64 = 0
    /// Only in what `who(.None)` says, else empty: what the program before this start has noted last.
    pub past: Past = Past {}
}

/// Who may come in without having been invited.
@derive(Copy, Eq, Show)
pub enum Guests {
    /// Nobody at all, and nobody is told that there is a room. A game for one, or a match that has begun without late joiners.
    Nobody
    /// Whoever got an invitation, the link or the code.
    Invited
    /// Friends of anybody in the room, too.
    Friends
    /// Everybody, and the match stands in the list of open matches.
    Everybody
}

/// What stands at the door of a room. Every machine of a match puts up the same one: the room tells them all.
pub struct Sign {
    pub guests: Guests = .Nobody
    pub seats: u64 = 1
    /// How many of them have somebody. A server that has heard none of its guests for ten seconds says 0: it begins again for whoever comes. Their ids stay in `seated`.
    pub taken: u64 = 1
    /// The ids of everybody who has a seat, also of those who are away. A way keeps a line to each of them that it can reach
    /// and lets them back in without an invitation.
    pub seated: Vec<str> = []
    /// The ids of the program without a player that opened this match, as long as it has its chair here, whoever holds the room now. It belongs here like
    /// whoever has a seat, and takes none.
    pub house: Vec<str> = []
    /// The ids of people who may not come in, and of owners whose copy may not.
    pub banned: Vec<str> = []
    /// The machine that holds the room. `.None`: this one.
    pub host: Option<Peer> = .None
    /// This player looks for any open match. See "Quick match".
    pub seek: bool = false
    /// The last `dial` got no answer, neither yes nor no, and its player still wants to go there. A way that can asks on by itself.
    pub waits: bool = false
    /// For the list of open matches, at most 32 characters.
    pub name: str = ""
    /// What friends read in Steam under "View game info", such as "Round 3 of 5".
    pub words: str = ""
}
/// Whether whoever has proven this id belongs to this match: they have a seat, or are its program without a player.
pub fn Sign.includes(s: Sign, id: str) -> bool { s.seated.contains(id) || s.house.contains(id) }

/// What comes in.
@derive(Copy, Eq, Show)
pub enum News {
    /// They can be spoken to now, for the first time or again.
    Came(Peer)
    /// A packet of theirs. Its bytes are in `into`.
    Packet(Peer)
    /// No line to them stands any more. The ways are at it; `Came` tells when they are back.
    Lost(Peer)
    /// They are gone for good. This number does not come again. `Peer { id: 0 }` is nobody who came: somebody of this match to whom no line stands has said for ten seconds
    /// that they do not let this player in.
    Left(Peer, Why)
    /// The place of the last `dial` did not let this player in.
    Refused(Why)
    /// This machine may be stopped at any moment, or no longer: a page was hidden or shown.
    Hidden(bool)
}

/// One way in, for the player's eyes.
@derive(Eq, Show)
pub struct Door {
    /// "Steam", "Link", "Address".
    pub way: str
    /// Whether others can come in over it now.
    pub open: bool
    /// How it stands, as one sentence.
    pub state: str
    /// What `Room.join` takes on another machine, ready to be sent to somebody; "" while there is none.
    pub link: str = ""
}

/// Somebody whom this player knows, by the word of a way.
@derive(Eq, Show)
pub struct Friend {
    pub id: str
    pub name: str
    pub online: bool
    /// Where they can be joined now, for `Room.join`; "" if nowhere.
    pub place: str = ""
}

/// An open match that a way knows of. All but the place is what its players say.
@derive(Eq, Show)
pub struct Found { pub place: str, pub name: str, pub seats: u64, pub taken: u64 }

/// The clock and all other players. Nothing in here waits and nothing fails: what goes wrong is told by `next` and `doors`.
/// Two threads may call it at once.
pub shareable service Net default Net.Alone {
    /// Nanoseconds on a clock that never goes back.
    fn now() -> u64;
    /// Puts up the sign. Again whenever anything in it has changed; the same once more is harmless.
    fn open(sign: Sign);
    /// Sets out for another match: a link, a code, or what `wish` gave. The ways try until somebody there `Came`, or tell
    /// `Refused`. The lines of the present match stand until the room calls `part`. `false`: this is no place at all.
    fn dial(place: str) -> bool;
    /// Where this player wants to go: an accepted invitation, "Join Game", or what the program was started with. Once each.
    /// "": nowhere. Their own door has to open: it was open when their page was loaded anew, or nobody is at home where their link
    /// leads, and now they are.
    fn wish() -> Option<str>;
    /// Says goodbye to everybody and closes every door and line. Harmless twice.
    fn shut(why: Why);
    /// One packet of at most `PACKET` bytes, on every line that stands. It may get lost, doubled or late, never damaged.
    /// `false`: no line took it. That is no fault, the room says everything again.
    fn send(to: Peer, bytes: [u8]) -> bool;
    /// The next thing that came in, `.None` when there is nothing more for now.
    fn next(mut into: Vec<u8>) -> Option<News>;
    /// Tells them why and closes every line to them. They do not come back as this peer.
    fn part(peer: Peer, why: Why);
    /// `.None` asks for this player. A number that is not there, or not any more, is nobody: an empty `Who`, with start 0.
    fn who(peer: Option<Peer>) -> Who;
    /// Keeps this for the next start of the program here, in place of what was noted before. When it comes back it is written down, even if the program ends
    /// in the next moment. `false`: it could not be written, and the next start will find what was there before.
    fn note(past: Past) -> bool;
    fn doors() -> Vec<Door>;
    /// Invites one friend, by their id. "": opens the window in which Steam lets this player pick.
    fn invite(friend: str);
    /// Friends who are online, for a game that draws its own list. Those who can be joined first, then by name.
    fn friends() -> Vec<Friend>;
    /// Open matches. Asking for them keeps the list fresh: new every 5 seconds while somebody asks.
    fn rooms() -> Vec<Found>;
}

/// No way in or out: a game for one, and tests of a single room.
pub layer Net.Alone: Net needs { std.sys.Clock } {
    fn now() -> u64 { std.sys.Clock.now() }
    fn open(_sign: Sign) {}
    fn dial(_place: str) -> bool { false }
    fn wish() -> Option<str> { .None }
    fn shut(_why: Why) {}
    fn send(_to: Peer, _bytes: [u8]) -> bool { false }
    fn next(mut _into: Vec<u8>) -> Option<News> { .None }
    fn part(_peer: Peer, _why: Why) {}
    fn who(_peer: Option<Peer>) -> Who { Who {} }
    fn note(_past: Past) -> bool { true }
    fn doors() -> Vec<Door> { [] }
    fn invite(_friend: str) {}
    fn friends() -> Vec<Friend> { [] }
    fn rooms() -> Vec<Found> { [] }
}
```

What the comments do not say:

- **`open`**: every machine of a match calls it, with the same sign, whenever the sign has changed. A way compares it with the last one and does only what is new. So whoever becomes the host changes nothing about the doors. `Sign.host` is `.None` on the machine that holds the room.
- **`dial`** closes nothing. The present match runs on beside it, and nobody there notices. **The next `open` ends it**: with the sign of the new match once this player is in it, or with the old one again after a refusal. So a room puts up no sign in between ([Where a match can be found](#where-a-match-can-be-found)).
- **Places.** The three kinds look different, so at most one way knows a text: `steam:...` ([Steam](#2-steam)), `web:CODE`, the full link or a typed code ([Browsers](#4-browsers)), an address with a port ([Plain UDP](#5-plain-udp)).
- **After `dial`** comes either `Came` from somebody there, or `Refused` once. At the latest after 35 s over Steam, 20 s over the meeting server, or 35 s if the page stood still meanwhile, 5 s over UDP. Somebody there who has a line to this machine already does not come again: so a room knocks at everybody who does not sit in its match. A new `dial` ends the one before without a word. A `dial` to the place where this machine is already, also to the address that led into this match, gives `Refused(.NoAnswer)` at once. A real silence takes 2 s at least, so a room can tell the two apart.
- **`Refused`** is only told for the place of the last `dial`. Refusals at places that `net.Lines` tried by itself stay inside.
- **`next`** gives one thing at a time. The caller asks until `.None`. In one call at most 1,024 tidings are looked at; the rest waits for the next call.
- **`send`** makes no queue anywhere. A packet that a line cannot take now is left out, and the room says everything again.
- **`part`** closes for good and tells nothing back. The same person may come again as another peer, unless they are banned. With `Goodbye` it says that this machine leaves their match. A room says it to everybody of a match that it leaves, after its last words.
- **`who`** may know more later: a name, a second id, the owner of a borrowed copy, and whether they are `there`. Ask again once a second.
- **`who(peer).there`** says who may answer for the place of the last `dial`. Their greeting has named one of the places that are tried for it, or the room or lobby into which that way has got (after a ban a room has another link, and with a ticket the old one still leads there), or a way has met them at the address that was asked for: `Proof.place`, which plain UDP fills in for an address and Steam for a server. Once so, it stays so until the next `dial` or `open`, because whoever sets out themselves names no places any more. Everybody else only stands at the door, and a room takes no answer from them ([Strangers](#8-strangers)).
- **`shut`** leaves every place. After it all functions but `now`, `wish`, `who`, `doors`, `friends` and `rooms` do nothing until the next `open` or `dial`. It also ends this start: `who(.None).start` is another number from then on, because a room that was closed has forgotten what it promised. To everybody else the next room of this program is somebody new. News that still wait are thrown away and every peer is forgotten, without a `Left`: whoever comes to the next room is told with `Came`, under another number.
- **`Hidden(true)`** says that this machine may be stopped. A page behind another tab goes on by the beat of a worker ([Hidden pages](#hidden-pages)), but a phone stops it whenever it likes.

### Why

`net/why.blood`: 18 reasons with their numbers, 0 to 17, and for each the sentence for the one to whom it happens. A number that this version does not know is a goodbye.

The numbers travel in `BYE`, as Steam's end reason (1,000 + number), in `NO` of the meeting server, and in `OK` and `CLOSE` of plain UDP. So none ever gets a second meaning.

### The service under it

`net/below.blood` has `Line`, `Tiding`, `Proof` and the service `Ways`, and what each function does. It is for whoever adds a way. A game and a room see none of it.

A way promises besides:

- `Open(line)` comes once for a line, when both directions work and the other end is proven. `Shut` comes at most once and only after `Open`. Nothing comes after `Shut` or after our own `close`.
- A line stays with one start of one program. If the other side starts again, that is a new line.
- `renew` makes a second line beside the first. If the way is making one already, nothing happens. It never closes the old one for it: `net.Lines` does.
- **Whoever has a seat is never given up.** A way goes on trying to get a line to each id in `Sign.seated` that it can reach, also after `Left`. As long as it has none, at most 5 s lie between two tries. The match may stand still because of a router that starts again, and it has to go on when that is over.
- It makes a place of its own only when this machine holds the room, and it is in none and on its way into none. To any other place it goes only by `dial`.
- **From a `dial` that it takes until the next `open`, its sign is that of another match.** So it makes no place, writes nothing into the one that it is in, and asks no bans. After a `dial` of its own `net.Lines` calls `open` at once.
- One of its own things and one from below come in turn, so that a way that is flooded does not starve those under it (`next_of` in each way).
- `wish`, `proof`, `places`, `doors`, `friends`, `rooms` give their own first, then those from below. So the doors stand in the order Steam, Link, Address.

### Many lines, one peer

`net/lines.blood`. `net.Lines(net.game("floe", 3))` makes one `Net` out of all ways, and stands over every one of them. `net.game` takes the name of the game and the number of its rules: two games meet only if both agree. It needs `Ways`, `Shelf`, `std.sys.Clock` and `std.sys.Random`. A page keeps its own share of what `net.game` gives from one call to the next and hands in `kept.table.share()`.

`Lines` keeps no lock while it asks the ways for news, because Steam's start may take a moment. Two tidings can then be looked at in the wrong order. That does no harm: a tiding of a line that is not known is dropped, and a line that never greets is closed after 5 s. A line that leads to this program itself is closed with `Busy`.

**The first byte on a line.**

| Byte | What | Then |
|---|---|---|
| 0 | a packet of the room | 1 to 1,100 bytes, untouched. A longer one is dropped |
| 1 | HELLO | see below, at most 602 bytes |
| 2 | BYE | one byte, the number of a `Why`. A BYE of any other length is dropped |
| 16 to 31 | the way's own words | never handed up |

Anything else is dropped.

**HELLO.** Little-endian. Texts are one byte for the length and then UTF-8.

| At | Bytes | What |
|---|---|---|
| 0 | 1 | 1 |
| 1 | 1 | `GREETING` = 1, the version of this table |
| 2 | 1 | `mine`: the number of this greeting. It starts with 1 and goes up by one when anything after byte 3 changes. After 255 comes 1. It is one number for the whole program, the same on every line. Of two the newer one is 1 to 127 steps ahead |
| 3 | 1 | `yours`: the newest greeting of the other side that was taken on this line; 0: none |
| 4 | 8 | `start`: the number of this start of the program, another one after each `shut`; never 0. Lower 32 bits: drawn. Upper 32 bits: the first four bytes of the player's public key (`net-key`), little-endian. So the room can tell the same PC, started again, from a second PC of the same person ([room.md](room.md) 6.8) |
| 12 | 4 | the number of the game's rules |
| 16 | 1 + up to 32 | the game's name |
| then | 1 + up to 64 | the player's name |
| then | 1, and up to 3 times 1 + up to 80 | ids that this program says are its own |
| then | 1, and up to 3 times 1 + up to 80 | where its match can be found; none while a `dial` is under way |

Too long, cut short, bytes left over, no UTF-8, `mine` or `start` 0, more than three ids or places, another version: not a greeting, dropped. Whoever writes one cuts names at a letter, and leaves out an id or a place of more than 80 bytes. A name is cut to 32 characters by whoever reads it, and characters below 32 become spaces.

**Greeting.** When a line opens, HELLO goes out at once, then every 100 ms for 2 s, then once a second until it is confirmed. It is confirmed when a HELLO comes back with our number in `yours`, or when a packet of the room comes: nobody sends one before they took our greeting. A HELLO that tells something new, or that does not know our number yet, is answered with ours, at most every 100 ms. If name, ids or places change, the number goes up and it all begins again. A line on which nothing has gone out for 1 s gets a HELLO, so every line carries a word a second.

**What is checked**, in this order, when a greeting is taken. The first that fails ends the line with BYE and the reason. If this player is on the way there and nobody else at that place passes within 3 s, `Refused` tells the first of the reasons. So one wrong version in a lobby keeps nobody out.

1. The same game name. Otherwise `OtherGame` for both.
2. The same number of rules. The one with the smaller number hears `OlderGame`, the other one `NewerGame`. Each side finds out by itself.
3. Nobody in `Sign.banned`: not an id that the way proved, not an id in the greeting, and not the owner if Steam has named one by then. Otherwise `Banned`.

**A ban holds at once for whoever comes, and after 3 s for a line that stands.** Then `net.Lines` closes it with `Banned`. Until then the room tells them why: it says `NO` for two seconds and parts from them after that. An owner who becomes known later stands in `Who.owner`, and the room sends them out.

**Which lines belong together.** Two lines are the same peer if all of this holds: the greetings carry the same `start`; the id proven on the first stands in the second one's greeting; and the id proven on the second stands in the first one's greeting. If one of these is missing they are two peers. A `start` alone proves nothing: anybody who heard it could repeat it. If only one of the two proofs fits, the line waits up to 2 s for a newer greeting, because an id may just have changed. Two peers that turn out later to be one start are joined.

A machine may get another id while it runs: a player whose Steam is signed in to another account, or a server whose number at Steam changes ([Under another number](#under-another-number)). Then its greeting names the one before as well, and the way proves both on the new line. The last one that it gives is the one by which this side has known the machine, and it counts here.

`Who.ids` holds only what a way has proven, `steam:` first. Ids from a greeting are used for the check above and against bans, and never shown to the room.

**`Came`** is told when a greeting of theirs was taken and one of ours was confirmed, whichever: a newer one that is still on its way holds nothing up. From then on both sides take packets. It comes again after `Lost`, with the same peer.

**Everything goes out on every line.** `send` puts the packet on each line of the peer that is greeted. A line is left out only when its way says no. Nothing is chosen, nothing is switched, and a packet that comes twice goes to the room twice: the room knows what it has. Two PCs can have five lines: two over Steam, one through the meeting server, one over WebRTC, one over UDP. A page has at most three to anybody. The cost is small: a player sends about 2 KB/s to each other one on each line *(measured)*.

**Silence.** A line's silence is counted in the steps of whoever counts: each call of `next` adds the time since the last call, but at most 100 ms. A program that stood still for a minute has therefore not heard a minute of silence.

| Silence | What happens |
|---|---|
| 3 s on a line | `Ways.renew(line)`, and again every 5 s as long as it stays silent |
| 3 s on every line of a peer, or all are shut | `Lost` |
| something is heard again | `Came` |
| 60 s on one line while others carry on | that line is closed. Plain UDP never tells that a line is dead, and everything would go to an old address too, to the end of the match |
| 60 s on every line of a peer | all are closed, `Left(peer, .Silent)` |

When the new line is greeted, the old one is closed after 10 more seconds of silence. The room looks for a new host after 0.4 s by its own counting and does not wait for any of this.

**Goodbye.** `part` and `shut` say BYE three times at once on every line and then close it. Whoever takes a BYE closes every line to that peer, and tells `Left(peer, why)` if the room knows them, whatever the reason in it is. A way that tells `Shut(line, why)` is taken for the same, but for three reasons: `Silent`, `WayDown` and `Busy` say nothing about the person there, and end this one line. So a line that is dead or one too many is closed with `Silent`. The way on whose line a BYE came hears its reason with `close`, or `Goodbye` for one of these three: over the meeting server it asks on after somebody who has left, and not after somebody who does not let this player in.

**Limits.** At most 16 lines that have not greeted yet, 5 s for each. The oldest goes for a new one, with `Busy`. Lines whose proven id stands in `Sign.seated` or `Sign.house` do not count among the 16 and are never the one that goes, so a flood of new lines does not keep out a player who is just coming back. At most 128 lines in all. Of one line 1,000 packets a second are taken, twice as many at once; the rest is dropped. A room sends 240 at most: three pieces of a world and a packet in each step.

**Strangers share one small allowance.** Of all peers together that do not sit in this match (below) and cannot be the one for whom this player has set out, 120 packets a second are taken, and from each of them ten; the rest is dropped. The one can be, while a `dial` is under way, whoever names no place, or one that is tried, or came over the way of the address that was asked for. Greetings do not count. A room keeps to it: it says no more than nine things a second to somebody who is in another match ([room.md](room.md) 4.2), or its own words would push out its knock. Without this a crowd of strangers fills the 256 packets that a room fetches in a step, and the presses of the players come too late.

### Where a match can be found

A match has at most one Steam lobby and one room of the meeting server. `net.Lines` keeps both in `places`, and it alone tells the ways where to be. So everybody in a match gets into both, as far as their program can, and any two that share a way have a line.

| What happens | What `net.Lines` does |
|---|---|
| This machine holds the room | It takes over what `Ways.places()` says, ten times a second: the ways make a lobby and a room by themselves. A place to which it was sent, and that it has not reached yet, stays |
| The machine that `Sign.host` names was heard within the last second. It has had another place in its greeting for 3 s, or named it at most 1 s after it let this player in | `Ways.dial` for it, `Ways.leave` for the old one of the same kind, and `Ways.open` with the sign that stands. Nobody else's greeting counts |
| A way refuses such a place, or gives it up later | It is no place of the match for this machine. 30 s later it is asked for again, if the host still names it |
| `part(peer, .Goodbye)` goes to somebody who sits in this match (below), or this machine's sign has nobody else in it. Or somebody who sits in it has sent this machine away: `Removed`, `Banned`, `Elsewhere` | It has left the match: `Ways.leave` for both, as soon as its sign has nobody else in it, now or with the next `open` |
| `part(peer, .Goodbye)` goes to somebody who does not sit in this match and names one of these places | They are places of the match before: `Ways.leave` for both at once |
| `dial` of a player | Two matches run side by side until the next `open`. Meanwhile the first three lines of this table wait |

**Why 3 s.** A host that goes to another match puts up its new sign at once and says goodbye to the old match up to half a second later. In between its greeting names the new places, and nobody shall follow it there.

What `net/lines.blood` does step by step:

- **`dial`.** `Ways.knows` says which place the text means; none: `false`. This player is there already, or their match has this address and whoever was met there still has a line: `Refused(.NoAnswer)`. The same place as the `dial` under way: nothing. Else `Ways.leave` for what the last `dial` tried, and `Ways.dial`. Before that whoever stands at the door and belongs to a third match hears `NotInvited`: the room would take their no for the answer of the new one. **The address of the present match is never left** as long as this player is in it, also not when they ask for it once more or a `dial` came to nothing. Else the way forgets a server without a player, and nobody calls it when the network is back *(measured)*.
- **The next `open` ends it.** With a host who was not in the match before it has led into theirs: `Ways.leave` for every place and address of the old match. Of what was tried, what the host names belongs to the match now. A room that was asked for by a code of before goes by the one that the way names. Of a kind that the host does not name it is the one that somebody else of that match names; else the one where this machine has got in (`Ways.places()`), if the host was met there or names another place that was tried. And the address, if the host can be there. `Ways.leave` for the rest. With any other sign it has not: `Ways.leave` for what was tried, also if that has got another code since, `Ways.dial` for the places of this match again, and then `Ways.open` with its sign.
- **Somebody sits in this match** if they are `Sign.host`, or if one of their proven ids stands in `Sign.seated` or `Sign.house`. So a server without a player belongs to its match also while a player's machine holds the room, because the server stood still or its network was bad for a moment.
- Every `Refused` that the room hears comes with the way back and with `Ways.open` for the sign that stands.
- **A `dial` ends by itself** after 36 s, or after 6 s at the address of the present match, if no way has said anything.
- **A guest leaves a place where only strangers are.** If for 3 s nobody but people without a seat, who are not where the host is, have named it, it is no place of this match. One that the host has named stays until the host names another one.
- **Whoever leaves and can tell nobody leaves the places as well**: their sign has nobody else in it, and of the others none was known to the room. Otherwise their lobby and their room would lead others to nobody.

While a `dial` is under way:

- **This machine's greeting names no places.** Otherwise two who are on the way into the same match would lead each other to where they come from.
- **Only the greeting of whoever is `there` counts.** Of what it names, each kind of place that was not tried yet is tried as well, but never one of the present match. The host may be a page although the invitation led into a lobby. A place that nobody names any more is left again. Whoever only calls this player leads them nowhere. Somebody who names a third match is told to the room only after 5 s.
- **Only whoever is there can end it.** Another version of the game or a goodbye counts if their greeting names a place that is tried, or if the way has met them at the address that was asked for. A stranger at this player's own door ends nothing. A line on which nobody greets for 5 s counts too, over UDP only at that address: over the other ways nothing tells where it leads.
- **A way that did not get in is asked no more, but its reason is kept.** As long as somebody from there has a line, the room still waits for their answer. When that line goes, the player reads the reason: whoever a crowd has pushed out of the room of the meeting server hears `Busy` after 3 s, and not `NoAnswer` after half a minute.
- **Nobody is asked whether this match has banned them.** Whoever was thrown out here may hold the other one. The room gives them no seat here all the same.

**Whoever belongs nowhere is let go.** A peer that does not sit in this match and names none of these places for 30 s gets BYE with `NotInvited`, and the room hears `Left(peer, .NotInvited)`. Not while a `dial` is under way. That is for people who were refused and stay at the line.

Silence does not count for these 30 s, they begin anew afterwards: the page of whoever has just set out for this match may stand still before the room has answered. With `NotInvited` they would stay outside when it wakes up. Whoever has not been heard for 60 s has left, `Silent`.

**Back after a crash.** While somebody else has a seat, `net.Lines` writes the time, the places and an address into `net-last` on the shelf: at every change, and once a minute. The address is the one that led into this match, as long as whoever let this player in there has a line. Else it is the one to which a line of plain UDP goes: that of whoever holds the match, and on the machine that holds it that of the first in `Sign.seated`, who is the next to hold it. Without a line it stays as it was. So a player who hosts by address and has dialled nobody is back after a crash as well: they need no word there, because they have a seat, and the calls of the others to them keep the way through their routers open. It does so after it has given back its lock, so that no packet waits for a slow disk. `shut`, leaving, and a match in which nobody else has a seat any more empty it. So a program that finds something there, at most 5 minutes old, was ended without a goodbye the last time, and its seat is still kept. Three seconds after the start it calls `Ways.dial` for the first of them by itself, and tells nobody. When a greeting of somebody there is taken, it gives that place as a wish, and the room's `dial` finds the way made already. First come the places where this machine itself was, then the address, then the others. `Refused`, or nobody within the 35 s: `Ways.leave`, and the next one. Meanwhile the ways do not see the sign of a player alone behind a shut door: with it they would leave the place that is being tried. So whoever only started the game never reads a refusal. How the old program stood in the match is in `net-was` (below): the room needs it where too few are left. It tries none if by then the ways had a wish of their own, the player has dialled or opened the door, or `Sign.seated` does not name this player: a server stays where it is.

### What is kept on a machine

`net/shelf.blood`. The service `Shelf` has `get(name)`, `put(name, bytes)` and `keep(name, bytes)`, at most 65,536 bytes for an entry. `put` writes a new file and gives it the name of the old one, so there is always a whole one. `keep` is for what must not be an older one after the PC itself has gone down: it writes in place, and comes back once the disk says that it has the bytes. What is half written when the power goes has to say so itself. In a game it is `net.Shelf.Folder(net.folder("floe"))`, files in this player's own folder; in a test `net.Shelf.Forget`. A game keeps its save here as well (`Room.sure`). A name is lower-case letters and "-".

The same file has `net.draw(n)`, random bytes, and the code that people read aloud and type: `net.new_code()` makes one, `net.code_in(typed)` reads it, also in lower case, with spaces and with "-". Ten letters out of 23 (without I, L and O) and the digits 2 to 9: 820 million million of them.

| Entry | Bytes | What |
|---|---|---|
| `net-key` | 32 | proves who this player is. The upper half of `Who.start` comes from it, over every way |
| `net-ticket` | 10 + 32, or one more | the code of the match's room on the meeting server and the ticket for it, so that a page that was loaded again gets back in. After a `dial` the new one is written only once it has led in. It is written, too, while nobody holds the way's lock, and before the call that changed it is over: the page may be gone in the next moment. One byte more: others had a seat in that match, so its room is not that of this player alone |
| `net-last` | text | `1767052800 steam:109775241000000001 web:ABCDEFGHJK 203.0.113.7:4433`: when it was written, in seconds since 1970, and where the match can be found |
| `net-was` | text | `305419896 8208 17 16385 5809376302298485491`: how this program stood in its last match with company, for the next one that is started here. The match, the number, its place and life, who else may go on ([room.md, 6.8](room.md#68-when-too-few-are-left-a-new-match)), and a sum over the four (`mixed` as in room.md 3.4, begun with 21). Written with `keep` whenever one of them changes. Without a right sum nothing is noted |
| `net-secret` | 32 | only of the meeting server |

A game takes any other name, and its own never begins with `net-`. Else its save would be written over once a minute, or its player would be a stranger everywhere after the next start.

Banned people are remembered by the game, by their `Player.id`. In a page all of them go to `localStorage`, and in a second tab to `sessionStorage`. A browser writes that down when it likes, and `keep` cannot hurry it ([The page's JavaScript](#the-pages-javascript)).

A lock file, `in-use`, belongs to the first program that opens the folder. A second one beside it is another player with a key for this one time. All its ways get the same key, because what it puts there stays until it ends: a room knows somebody by their key ([room.md](room.md) 3.1). If the first one crashes, the system lets go of the lock.

What is there and cannot be read just now, because a scanner or a backup has the file, is not written over. `get` gives nothing then, and what is put under that name lasts until the program ends. So for one time this player is a stranger, or starts a game without their save, and the next time everything is there again. Written over is only what is missing, too long, or a key of the wrong length.

### Keys

For ways where no Steam says who somebody is: the meeting server and plain UDP.

`net/keys.blood`. `net.new_keys()` takes this player's key from the shelf or makes one. A program shows a `Badge` of itself, 128 bytes: the lasting key (32), the key of this start (32), and the signature of the first over the second (64). `Keys.seal(theirs)` makes the secret of the two, `Keys.wrap` seals, `Seal.unwrap` opens.

- **What lasts:** an Ed25519 key. It stays on the PC or in the browser: `net-key` is its seed, 32 bytes. Its public half is who the player is: `key:` and 64 hex letters.
- **What lives as long as the program:** an X25519 key. Its public half is signed by the lasting key over `blood-net badge 1` and the 32 bytes.
- **The secret of two programs:** X25519 of both, then HKDF-Extract with SHA-256. Salt: `blood-net seal 1`, then both whole badges, 128 bytes each, first the one whose key of this start is smaller, compared byte by byte from the front. What comes out is the key of two HMAC-SHA-256, over `up` and over `down`: two keys, one for each direction. The one whose badge comes first sends with `up`. With only the two keys of the starts in the salt somebody on the way could sign another player's start with a key of their own, swap the badge, and be taken for that player (the test "nobody on the way puts their own name on somebody else's line").
- **A sealed packet:** a count (8, little-endian), the sealed content, a tag (16). ChaCha20-Poly1305 without further data; the nonce is 4 zero bytes and the 8 of the count. The count begins with 1, and one with 0 does not open. It is one count for all lines of one `Keys`, so it never comes twice under one key, and whoever takes packets sees gaps in it.
- **Repeats:** a window of 1,024 counts. Older ones and repeated ones do not open. No sum in this check may overflow: the count comes from a stranger. `count + LATE` would end the program for a count near 2^64.
- **Who stands behind it:** all of this is in `std.crypto` (`ed25519_*`, `x25519_*`, `hkdf_sha256_extract`, `hmac_sha256`, `chacha20_poly1305_*`). Nobody has audited it *(read: Blood's guide)*. It is for games among friends.

Each way calls `new_keys()` for itself. Both get the same lasting key and different keys for this start, so no two ways count under one secret. A way remembers the starts it has met, up to 1,024. Only the last 16 stay whole, and those that it still needs; of the others it keeps the SHA-256 of the badge and the newest count, 40 bytes, so that nothing opens a second time when they come back and a server does not grow with everybody who was there once.

## 2 Steam

SDK 1.61. Valve's functions are named here as `Interface.Function`: `Matchmaking.CreateLobby` is `SteamAPI_ISteamMatchmaking_CreateLobby`. Valve's numbers stand here for reading only. In the code they are always Valve's own names, `steam.valve.k_EResultOK`, `steam.valve.LobbyEnter.NUMBER`, `steam.valve.LobbyEnter.size(p)`: `b run records.main` compares those with Valve's headers, and nothing compares a number that somebody typed.

**Nothing in this part has met the real Steam.** What Valve's pages and headers say is marked as read; what is marked as measured was seen in other programs. Delays without a mark are assumed. The program in [The first real session](#the-first-real-session) replaces the first of them by measured ones.

### The pieces

| File | What |
|---|---|
| `steam/valve/{functions,structs,consts}.blood` | Valve's declarations |
| `steam/valve/letters.blood` | fetches Valve's news and copies it |
| `steam/client.blood` | the services `Client` and `Opener`, with every signature and what it promises |
| `steam/real.blood` | `steam.Valve`: `Client` by Valve's functions |
| `steam/aloud.blood` | what Steam says, in lines for a person at a terminal, see [What a person reads at the terminal](#what-a-person-reads-at-the-terminal) |
| `steam/live.blood` | `steam.Live(app)`: the way for a player, and `steam.Own` |
| `steam/serve.blood` | `steam.Serve(app, title)`: the way for a server |
| `steam/tokens.blood` | by what both of them know somebody again, see [Under another number](#under-another-number) |
| `steam/look.blood` | what the first real session looks at. A test runs it over the stand-in |
| `steam/session/` | the four calls that open and close a session, and the terminal |
| `steam/first/` | the program of the first real session |

`Client` is the only door to Steam: Valve's functions one by one, as far as the library uses them, in Blood's own types. Nothing in it decides anything. In a game `steam.Valve` stands behind it, in a test `pretend.Steam`. Two things that are easy to miss:

- `Client.word` hands out what Steam tells, each thing once. `Created`, `Entered` and `Listed` come twice: as the answer to our call, with its number in `call`, and as news with `call` 0 *(read: Valve's header)*. Which of the two is first [is open](#11-open-questions). So a word with `call` 0 never counts as the answer to a call whose number is still 0 here.
- A server says `Client.sign_in(title)` right after `start`. Without it it never gets a number. A player is signed in already and never says it.

`Word.Other` counts records that nobody here reads. A record that `steam.knows` and that comes as `Other` has another size than in our declarations: the first real session fails on it.

| | What | It needs |
|---|---|---|
| `steam.Live(app: u32)` | `net.Ways` and `steam.Own` for a player, from the start of the `provide` block to its end. No Steam, no relay, Steam closed in mid-match: the door says so and all else goes on | `net.Ways`, `Client`, `std.sys.Clock`, `std.sys.Random` |
| `steam.Serve(app: u32, title: str)` | `net.Ways` for a server. `title` is what Steam shows as the game's name | `net.Ways`, `Client`, `std.sys.Clock`, `std.sys.Random` |
| `steam.Own.unlock(achievement)` | all that a game wants of Steam besides other players. A build without Steam, such as the one for browsers, says `steam.Own.None` | |
| `steam.place_in(text)` | `steam:DIGITS` for a lobby, `steam:DIGITS/WORD` for a server, by the kind of number that Steam gave it. No zeros in front, and nothing else is a place | |
| `steam.wish_in(text)` | the place that a friend's text or a command line asks for: the first word behind a `+connect_lobby` or a `+join` that is a lobby, a server, or `web:` and a code of ten letters | |

### Starting and ending

`steam.Live` starts the session while the `provide` block of `main` is built, before there is a window: Steam's own window lies over the game only if the picture was made after that *(assumed, Valve's advice)*. In `Client.start`, in this order; the first thing that is not as it has to be ends it:

| | Call | If not |
|---|---|---|
| 1 | `LoadLibraryExA("steam_api64.dll", 0, 0x200)`: looks only beside the program | `NoFile` |
| 2 | `GetProcAddress` for the ten names that carry a version, `NAMES` in `real.blood` | `WrongFile` |
| 3 | `Opener.may()`: did Steam start this program, or did a person say yes? | `ByHand`, also if Steam does not run: whoever starts it then reads the same again |
| 4 | for a player `SteamAPI_IsSteamRunning()`. It opens nothing *(read)*. A server does not ask | `NotRunning` |
| 5 | `Opener.open(role)`, for a player `SteamAPI_InitFlat` | 1 `Refused`, 2 `NotRunning`, 3 `TooOld` |
| 6 | `SteamAPI_ManualDispatch_Init()`, `SteamAPI_GetHSteamPipe()`, for a server `SteamGameServer_GetHSteamPipe()` | |
| 7 | The accessors, for a player: `SteamAPI_SteamUtils_v010`, `SteamAPI_SteamNetworkingUtils_SteamAPI_v004`, `SteamAPI_SteamNetworkingSockets_SteamAPI_v012`, `SteamAPI_SteamMatchmaking_v009`, `SteamAPI_SteamFriends_v017`, `SteamAPI_SteamUser_v023`, `SteamAPI_SteamUserStats_v013`, `SteamAPI_SteamApps_v008`. For a server: `SteamAPI_SteamGameServerUtils_v010`, the same NetworkingUtils, `SteamAPI_SteamGameServerNetworkingSockets_SteamAPI_v012`, `SteamAPI_SteamGameServer_v015` | one gives nothing: `TooOld`. The file has them all, step 2 has seen that; it is the Steam behind it that lacks one, and `InitFlat` "does not verify ISteam* interfaces are supported by the user's client" *(read: Valve's header steam_api.h)* |
| 8 | `Utils.GetAppID()` is the game's number | `OtherGame` |
| 9 | `NetworkingUtils.SetGlobalConfigValueInt32` for `SendRateMin` and `SendRateMax`, both 524,288 | |
| 10 | `NetworkingUtils.InitRelayNetworkAccess()` | |
| 11 | `NetworkingSockets.CreateListenSocketP2P(0, 0, none)`, `NetworkingSockets.CreatePollGroup()` | 0: `Refused` |

From step 6 on a "no" also closes the session again with `Opener.close`.

The door has one sentence for a no, and `Refused` stands for many things: Steam does not know the number of the game, nobody is signed in, other rights, no licence, no ear in step 11. So `Client.why` has what there is to know behind the last no: Valve's own answer and its text, up to 1,024 letters *(read: Valve's header)*, or what steps 7, 8 and 11 found. No player reads that, but whoever runs the program does.

- Without step 1 and 2 the program ends at the first call: exception 0xc06d007e, exit code 101 *(measured)*.
- `SteamAPI_InitFlat` says no if Steam does not run, if it does not know the game's number, if Steam runs under other rights than the game, or if the account does not own the game *(read)*. The number is known when Steam itself starts the game, or from a file `steam_appid.txt` in the working folder. That file never goes to players.
- How long step 5 takes is open. So it never runs while the desk is locked: until it is through everybody else is answered as without Steam.
- `SteamAPI_RestartAppIfNecessary` is not used.

**News.** Each `next` first empties `Client.word`, then `Client.receive`, at most 500 of each in one go. So Steam is asked 60 times a second, by whichever thread turns the room; Valve wants more than 10 *(read)*. No C code calls into Blood: `ManualDispatch_RunFrame`, `GetNextCallback`, copy, `FreeLastCallback`, and `GetAPICallResult` for the answers to our own calls.

**Ending.** `shut` does 1 to 5, the end of the `provide` block all of them:

1. If nobody else is in the lobby: `Matchmaking.SetLobbyJoinable(lobby, false)`. If others are in it, the match goes on and its door stays open.
2. Every line: `NetworkingSockets.CloseConnection(line, 1000 + why.number(), "", true)`. `net.Lines` has said BYE three times before.
3. `Friends.ClearRichPresence()`.
4. `Matchmaking.LeaveLobby` for the lobby and for every stray.
5. `User.CancelAuthTicket` for each ticket we gave, `User.EndAuthSession` for each we checked.
6. 100 ms of sleep, the only one in all ways, so that the goodbyes leave this PC.
7. `Client.stop()`: messages that nobody read go back with `Release`, then `CloseListenSocket`, `DestroyPollGroup`, `Opener.close`.

After `stop` no function of Valve's is called. A game in which one was crashed at closing *(measured)*.

### A PC without Steam

Nothing pops up and nothing is asked. The game plays, the other ways work, and the door says why.

| `NoSteam` | Sentence at the door | Looked at again |
|---|---|---|
| `ByHand` | Start the game from Steam to play with friends there. | no |
| `NoFile` | This copy of the game came without Steam. | no |
| `WrongFile` | The file steam_api64.dll beside the game is of another version. | no |
| `NotRunning` | Steam is not running. Start it and it will be found. | every 5 s |
| `Refused` | Steam does not open this game for this account. | no. After `NotRunning` or `Closed` it does not count: a Steam that has only just been started runs already and says no until somebody is signed in to it *(assumed)*. The row before stays, and 5 s later it is asked again. After a minute of that it is a no: this sentence stands at the door, and Steam is asked once a minute until it says yes or is closed. The same for a server |
| `TooOld` | Steam is too old for this game. Let it update, then start the game again. Also when Steam opens the game and then lacks an interface | no |
| `OtherGame` | Steam takes this for another game. | no |
| `Closed` | Steam was closed. The match goes on without it. | every 5 s |

"Looked at again" is `Client.is_running()`, which opens nothing. If it says yes, a whole new start follows. A server tries the start itself. Where Steam is not looked at again a `dial` ends at once with `Refused(.WayDown)`.

### The door

The first line that fits is the door. `open` is true only in the last three.

| State | Sentence |
|---|---|
| no session | the one above |
| the session is being opened, or for the first 30 s a server has no number yet | Steam is getting ready. |
| Steam is not signed in | Steam is offline. Nobody new can join over it until it is back. |
| the relay is not ready for the first 30 s | Steam is getting ready. |
| the relay is still not ready | Steam's network cannot be reached. The game keeps trying. |
| no sign yet, or `guests` is `Nobody` | Nobody can join just now. |
| Steam refused to make the lobby with result 25 or 84 | Steam wants a short break. The game tries again. |
| it refused with 15 | Steam does not let this account open a match yet. |
| no lobby yet, or its data is not written yet | Steam is opening the match. |
| `taken` is not below `seats` | The match is full. |
| `Invited` | Whoever you invite can join. On a server: Whoever has the link can join. |
| `Friends` | Friends can join. |
| `Everybody` | Everybody can join. |

If Steam's window cannot open, the last three go on with: " Steam's window is off. Invite from the list in the game."

`open` means that a friend who presses the button now gets in. `link` is `steam:LOBBY`, in a server's match `steam:SERVER/WORD`, and "" before there is one. It is "" as well while a `dial` is under way: the lobby is that of the other match then, and a room does not go where its own door leads.

### Waiting for the relay

All lines go over Valve's network. News `SteamRelayNetworkStatus_t` (1281) tells its state: 100 is ready, 1 to 3 on the way, below 0 trouble. It takes a few seconds *(read)*; 1 s in a game and 4 to 6 s in a probe *(measured)*. The lobby is made meanwhile. Calls wait until the relay is ready.

**Nobody looks again for a relay that has failed, unless the program does something that needs it:** asks how it stands, calls or is called *(read: steamnetworkingtypes.h)*. We call nobody without it, so once a second, as long as it is not ready, we ask with `NetworkingUtils.GetRelayNetworkStatus`. After how long Steam gives one up is open.

Whose address may be seen by whom is the players' own setting in Steam. We leave it as it is *(read: `P2P_Transport_ICE_Enable` -1)*.

### Making a lobby

The lobby is the door of a match, never the match. A lobby that is gone, or Steam that is gone, ends no line and no match.

A machine makes one if it holds the room (`Sign.host` is `.None`), `guests` is not `Nobody`, it is in no lobby and on its way into none, an `open` has come since the last `dial`, and Steam is signed in.

1. `Matchmaking.CreateLobby(kind, places)`. `Invited` is private (0), `Friends` friends only (1), `Everybody` public (2). When the sign changes later: `SetLobbyType`. `Nobody` is private too, and stays joinable. After `SetLobbyJoinable(false)` nobody gets in, invited or not *(read)*, also nobody who has a seat and has started their game again, and for them the lobby is the only way back. So it is the room that turns away everybody else, and it knows why ([room.md](room.md#51-at-the-door)). Whoever sits alone all at once writes nothing here for the first 5 s if somebody who sat with them is in the lobby: if it was they who left, it is the lobby of those who stay, and they are out of it in a moment. Later than that it is they who have sent the others out, and one of those has not gone.
2. Two answers come, in either order: `LobbyCreated_t` (513, `result` 1) as the answer to the call, `LobbyEnter_t` (504, `answer` 1) by itself. 0.2 s.
3. `SetLobbyData` four times, then the status. A new lobby is joinable by itself *(read)*.

| What goes wrong | Then |
|---|---|
| result 2, 3, 16 or another | again after 1, 2, 4, 8 and then every 15 s |
| result 25, 84 (too many), 15 (this account may not) | again after 60 s; the door says so |
| no answer for 10 s | asked again; if the first one still comes, it is a stray |
| `shut`, `leave`, `dial` or `Nobody` while the answer is on its way | it is a stray |

**Strays.** A lobby that lets us in although nobody wants it any more is left at once. Only a first one that comes late is taken if one is still waited for. Steam has no way to take a request back *(read)*. A player may be in one normal lobby at a time *(read)*, so the own one is left before another is joined.

**The match is held by somebody without Steam**, a page for example. Then its Steam players make no lobby. They call each other by the ids in `Sign.seated`, and new friends come in over the text in the status, `+join web:CODE`.

**Private is not locked.** With an old game number such as 480 anybody who knows the number of a private lobby gets in *(read)*. That is as good as a code of 64 bits. Who plays is decided by the room.

### Lobby data and places

| Key | Value |
|---|---|
| `tag` | the game and its rules, `floe 3` |
| `seats` | digits |
| `seek` | `1`: whoever holds the match looks for company themselves, so they may go elsewhere. `0`: they stay |
| `taken` | digits |
| `name` | `Sign.name` |

Only the member whom Steam calls the owner of the lobby may write *(read)*. Every machine has the same sign, so each one looks whether it is the owner now and then writes what differs from what it last wrote, each thing at most once a second. Which of them Steam picks makes no difference, as long as that one plays: see [The host leaves](#the-host-leaves). `Matchmaking.GetLobbyOwner` is asked after every `LobbyChatUpdate_t` (506) and after entering, because Steam does not tell of a new owner in every case *(read)*.

**Places** (`SetLobbyMemberLimit`) = members in the lobby now + (`seats` - `taken`) + people in `seated` with a `steam:` id who are not in the lobby. At most 250. So browsers and people by address take places away, whoever lost the connection finds one, and in a full match Steam itself says "full" to the next one.

> Four seats. Ann alone: 1 + 3 = 4. Ben comes over Steam: 2 + 2 = 4. A browser comes: 2 + 1 = 3. Ben's PC crashes and the seat waits: 1 + 1 + 1 = 3.

Nobody waits for a lobby's data to come in: others have seen it empty for a while *(measured)*. The greeting on the line decides about game and version. The data is for the search.

### Inviting

`Net.invite("")`, for Steam's own window:

- `Utils.IsOverlayEnabled()` is false in the first moments *(read)*. It is asked for up to 3 s.
- In a lobby: `Friends.ActivateGameOverlayInviteDialog(lobby)`. In a server's match or in one that has only a link: `Friends.ActivateGameOverlayInviteDialogConnectString(text)` with the text of the status.
- No lobby yet: the wish is kept for 10 s and carried out when it stands.
- Still no window after 3 s: nothing happens and the door says it. Steam's window may also stay away without a word if Steam did not start the game *(measured)*. So a game always offers its own list too.

`Net.invite("steam:7656...")`, for one friend: `Matchmaking.InviteUserToLobby(lobby, friend)`, or `Friends.InviteUserToGame(friend, text)`. Their Steam shows it in the chat with this player.

**The friends list.** `Friends.GetFriendCount(4)`, `GetFriendByIndex(i, 4)`, then for each one `GetFriendPersonaName`, `GetFriendPersonaState` (0 is offline: left out), `GetFriendGamePlayed` and `GetFriendRichPresence(friend, "connect")`. `place` is `steam:LOBBY` if they play this game in a lobby that we may see, else what `wish_in` finds in their text, else "". The list is made new at most once a second.

### An accepted invitation, and Join Game

All of these end in one text that `Net.wish` hands out once. The room then calls `Net.dial` with it.

| What happens | What arrives | The wish |
|---|---|---|
| The game runs. A friend's invitation into their lobby is accepted, or "Join Game" is pressed on a friend who is in one | `GameLobbyJoinRequested_t` (333) | `steam:LOBBY` |
| The game runs. The same with a text | `GameRichPresenceJoinRequested_t` (337) | `wish_in(text)` |
| The game runs, and Steam starts it once more | `NewUrlLaunchParameters_t` (1014), then `Apps.GetLaunchCommandLine` | `wish_in(text)` |
| The game was closed. "Use launch command line" is switched on for it on Valve's site | the text is in `Apps.GetLaunchCommandLine(room for 1,024 letters)` | `wish_in(text)` |
| The game was closed. The switch is off | Steam warns the player, then the text is on the ordinary command line, `GetCommandLineA` | `wish_in(text)` |

*(read)*. `Client.launch_text()` gives both command lines with a space between the first time, later only Steam's.

- `wish_in` splits at spaces. `+connect_lobby 109775241000000001` becomes `steam:109775241000000001`, `+join web:ABCDEFGHJK` becomes `web:ABCDEFGHJK`. The first that fits counts. **Anybody can make a link that starts a friend's game with any text** *(read)*. So nothing else in it is looked at, and an address never comes out of it.
- The same wish within 5 s is dropped: Steam may tell of one click in two ways. If the first one has led nowhere by then, or this player has left again, only within 1 s.
- **A click on somebody who is where this machine is already is a wish too**. After "Play on without them" the two halves of a match are in one lobby again, and "Join Game" on the other one is the way back. The way cannot tell the halves apart. The room can, and does nothing if there is only one match, or if this player plays with somebody there ([room.md](room.md) 5.1): then the click may have meant them.
- Steam keeps the text of the start, and it is told of more than once. So for the place where this machine is already it is no wish, nor is what the search has found.
- A third friend who comes by an invitation while both halves are in the lobby is let in by whichever answers first. "Join Game" on the other one then leads there only once they are alone.
- **A wish from the start waits for Steam.** `dial` keeps it until the session stands, Steam is signed in and the relay is ready, all within its 35 s. Otherwise the invitation that started the game is lost here *(measured)*.
- "Join Game" with the game closed needs a game number of one's own. With 480 Steam starts Valve's example *(read, partly inferred)*.

### Getting in

`dial("steam:LOBBY")`:

1. Wait until Steam is signed in and the relay is ready. Leave the own lobby, if there is one: `LeaveLobby`. The lines to the people in it stay, and the match goes on.
2. `Matchmaking.JoinLobby(lobby)`. The answer is `LobbyEnter_t`, 0.15 s:

| `answer` | Then |
|---|---|
| 1 | in |
| 2 there is none | `NoSuchRoom` |
| 3 not allowed, 10 and 11 blocked by a member or a member blocked by us | `NotInvited` |
| 4 full | once more after 3 s, then `Full`. Whoever has just come by the link sits in the lobby too, and its owner makes one more place only a moment later |
| 6 banned | `Banned` |
| 7 and 9 an account with limits | `Limited` |
| 5 trouble, another one, or nothing for 10 s | once more after 2 s, then `NoAnswer` |
| 15 too often | once more after 5 s, then `Busy` |

3. `GetNumLobbyMembers`, `GetLobbyMemberByIndex`. **Nobody else is in it a second later: leave, `NoSuchRoom`.** Steam sometimes lets somebody in just as the last one leaves *(read)*, and two players who accept each other's invitation in the same moment both leave their own lobby. The second is there because Steam may name the others a moment after its yes; as soon as it does they are called.
4. Call everybody in it.
5. The first line that stands is told as `Open`, one to a server when the server speaks on it. The greeting decides about game, version and bans, the room about a seat.
6. Everybody there has said no: `Refused` with the first of the reasons. No reason of this kind are `Silent`, `WayDown`, `Busy` and `Goodbye`, nor `NotInvited` from a player (below): these are called again. No line after 35 s: leave, `Refused` with what somebody there has said, `Busy` too, else `.NoAnswer`. The first connection of a pair has taken up to half a minute in real play *(measured)*.

**Back again.** After a refusal `net.Lines` dials the old lobby once more. Answer 2 means that nobody else was in it. Then whoever holds the room makes a new one.

`leave("steam:LOBBY")`: `LeaveLobby`, and nobody is called any more only because they are in it. If the answer to `JoinLobby` is still on its way, it becomes a stray.

`dial("steam:SERVER/WORD")` begins with 4: it calls the server, says the word and sends a ticket ([A server](#a-server-with-tickets)). If a line to it stands already, nothing happens.

### Who has a line to whom, and by what proof

There is no difference between host and guest, or between two guests. On each machine:

> **Wanted** = the members of our lobby, and everybody in `Sign.seated` with a `steam:` id. Without this player, without anybody in `Sign.banned`, and only people (kind 1 of a Steam number, `(id >> 52) & 15`).

- **Calling.** `NetworkingSockets.ConnectP2P(identity of the other, 0, 0, none)`, then `SetConnectionPollGroup`. Whoever comes into a lobby calls everybody in it as soon as Steam names them. Everybody else who is wanted and has no line is called after 3 s if they have not called by then. In a match without a lobby two have nobody who comes in: there the one with the smaller number calls at once, the other after 3 s. A server is always called at once.
- **Answering.** An incoming call is news 1221 with state 1 for a line that we did not make. Steam has proven who calls: the line is encrypted and the id on it is signed by Steam *(read)*. Wanted: `AcceptConnection` (1 is taken, 29 is taken before, all else is closed), then `SetConnectionPollGroup`. A server is wanted while this machine belongs to it, and one that calls under a number that nobody here knows may be the same one ([A server with tickets](#a-server-with-tickets)). In `banned`: closed at once with `Banned`. Neither: they have 5 s, because the news that they are in the lobby may come later than their call (up to 2.5 s); then closed with `NotInvited`. At most 16 wait like this; for one more, the one that has waited the longest goes, with `Busy`. Whoever is wanted never waits.
- Valve wants an answer "within a second or two" *(read)*. A game that is loading still answers, because the room's second thread asks the ways.
- **Again.** A line that breaks or never came to stand is called again by both, 1, 2, 4 and then always 5 s after the last try has ended. For people with a seat as long as they have it, for others until 35 s are over. One try ends after 10 s by itself *(read: Steam's `TimeoutInitial`)*; we end it after 11.
- **Two lines are enough.** If both call at the same moment, both lines stand and both carry everything. An older line is closed, with `Silent`, when two newer ones to the same person have stood for a second: by then both sides have greeted on them. So both keep the newest, and between them they cannot end all, as two PCs could of which one has just woken. A call from somebody who is wanted is always taken, so a player who starts again gets in at once although their dead lines are still there. Of more than eight lines to one person the oldest goes. Nobody else can do that to them: their id is proven.
- Never a line to oneself: it brought the Steam client down twice *(measured)*.

What news 1221 means for a line:

| State | What we do |
|---|---|
| 1 connecting, 2 finding a route | wait, or answer as above |
| 3 connected | `Open(line)`. Not on a player's line to a server: that is `Open` when the first thing comes on it that is none of the way's own words, because a server speaks only to somebody whom it has let in ([A server with tickets](#a-server-with-tickets)) |
| 4 closed by them, 5 broken | `CloseConnection(line, 0, "", false)`, then `Shut(line, why)` if it was told before |

Every line is closed by us exactly once, also one that never stood. Steam keeps it for ever otherwise *(read)*. News about a line that we closed is ignored. The reason: 1,000 to 1,255 is `Why.from(reason - 1000)`; 4001 and 5003 are `Silent`; all others `WayDown`. `NotInvited` from a player is no refusal: their Steam has not told them yet that we are in the lobby, and they are called again. From a server it is one.

### In front of a line

`NetworkingSockets.SendMessageToConnection(line, bytes, n, 5, number)`: unreliable, no delay. **Before that `GetConnectionRealTimeStatus`: if more than 8,800 bytes wait, the packet is left out** and `send` says `false`. Also for every answer but 1 (25 is "too much waits", 3 and 11 "no line").

Why: Valve's flag promises that a packet which cannot leave soon is dropped. In Valve's open library that part is missing, and such packets waited up to 2.1 s *(measured)*. Whether Steam's own file does the same is open. 8,800 bytes are two steps of the most that a room sends to one player: three pieces of a world and a packet, 4,404 bytes. At our 524,288 bytes a second they are gone in 17 ms. Valve's rate stays between its lowest and highest value and does not feel its way *(read)*, so both are set alike.

This rule stands above the seam, in `Desk.send`, so that a test reaches it. No lanes and no `SendMessages`: that function takes other parameters since SDK 1.65 under the same name *(measured)*.

Coming in: `ReceiveMessagesOnPollGroup(group, 64 at a time)`. Each message is copied and given back at once with `Release`. More than 1,101 bytes that are not a ticket are dropped.

**The way's own words on a line**, always sent surely (flag 8):

| First byte | What | From whom |
|---|---|---|
| 16 | a ticket, please | whoever holds the room, or a server |
| 17 | a ticket, up to 4,096 bytes | the one who was asked; to a server without being asked |
| 18 | the 10 letters of a server's word | whoever calls a server, or is called by it |
| 19 | 16 bytes that this program says to the other one and to nobody else ([Under another number](#under-another-number)) | everybody, once on every line. A server only to somebody whom it has let in or called, a player to no server but their own |

### What friends see

| Key | Text | Shown |
|---|---|---|
| `status` | `Sign.words` | while there is a sign, whatever `guests` says. Friends read it under "View game info" |
| `steam_display` | `#words` | the same. Steam shows it beside the player's name, but only if the text `"#words" "%status%"` lies on Valve's site for the number of the game. With 480 it stays invisible *(read: Valve's page on `SetRichPresence`)* |
| `connect` | in a lobby `+connect_lobby LOBBY`; in a server's match `+join steam:SERVER/WORD`; else, if the way for browsers is in a place, `+join web:CODE` | only for `Friends` and `Everybody` |

`Friends.SetRichPresence(key, value)`, 256 letters at most, only what has changed. An empty text takes a key away. `connect` makes the button "Join Game" appear *(read)*. Every member has it, not only the host.

**It is cleared by everybody who leaves**: `Friends.ClearRichPresence()` in `shut`, in `leave`, when another lobby is dialled, and at the end of the program. It comes back with the next `open`. When `guests` becomes `Nobody` or `Invited`, only `connect` goes. The step that puts it up again looks at the sign, not at whether we are the host.

### Somebody falls silent

After 3 s without a word `net.Lines` asks for a second line (`renew`): one call of ours beside the old line. Steam ends the old one after 10 s (4001 or 5003) and we tell `Shut(.Silent)`. Meanwhile the room plays on without them and keeps their seat. As long as they have it we go on calling, and they call us as soon as they are back: over the lobby if their program still runs, over `dial` if it was started again. After 60 s without any line `net.Lines` says `Left(.Silent)`.

When a line breaks, nothing about the lobby is changed but its places.

### The host leaves

Steam's lobby lives as long as one member is in it *(read)*, and Steam picks another owner. That is nobody's cue for anything: who holds the room is decided among the machines by the room. Each machine asks `GetLobbyOwner` again after 506, and whoever is the owner now writes data, kind and places. Nobody makes a new lobby while they are in one, but for one case.

**An owner who does not play.** Steam may pick somebody who only sits in the lobby, also somebody banned. They could shut its door, or leave old data standing. So if the owner has had no seat for 30 s (their `steam:` id is not in `Sign.seated`), or stands in `Sign.banned`, the machine that holds the match leaves this lobby and makes a new one. The others follow its greeting ([Where a match can be found](#where-a-match-can-be-found)).

If the last Steam player leaves, the lobby is gone. If the room's holder is on Steam, in no lobby, and the sign lets guests in, they make a new one. The same after a server has gone ([A server with tickets](#a-server-with-tickets)).

### Steam closes, goes offline, comes back

| News | What we do |
|---|---|
| `SteamShutdown_t` (704), `IPCFailure_t` (117) | Everything of Steam's is void. `Shut(.WayDown)` for every line, `Client.stop()`, the door: Closed. All other lines of the match go on. Every 5 s `is_running()`; then a whole new start, back into the lobby that this machine belongs to, and a call to everybody wanted |
| `SteamServersDisconnected_t` (103), `SteamServerConnectFailure_t` (102) | Lines stay and are used as long as they carry. No lobby is made or joined, no call goes out. The door says offline. Steam comes back by itself, mostly within 10 s, seldom after 5 minutes *(read)* |
| `SteamServersConnected_t` (101) | `GetNumLobbyMembers`: if the lobby has lost us, join it again |
| `LobbyKicked_t` (512) | This player has lost the connection to Steam *(read: Valve's header 1.65, "can occur if a user loses connection to Steam")*. After 101 join the lobby again; if 101 was there already, after 1, 2, 4 .. 15 s |
| the lobby is gone (answer 2) | the holder of the room makes a new one; the others learn its number from the holder's greeting |

A match never ends because of any of these.

**Sleep.** `AppResumingFromSuspend_t` (736), or more than 2 s between two calls of `Desk.next`: every line counts as quiet, one call each to everybody wanted, and the lobby is checked as after 101. How the others see it is silence.

### Under another number

Somebody can be back with another number of Steam's: a player whose Steam was signed in to another account meanwhile, or a server after a break ([A server with tickets](#a-server-with-tickets)). To the others they have to stay who they are. Where Steam is the only way, nothing else says it, and with a number that nobody knows they would be somebody new who claims the chair of another: the match would stand still for them for ever.

- On every line a program says 16 bytes (19): the first of an HMAC-SHA-256 of the other one's number, under a secret that it draws when it starts. Nobody else ever computes them, so another program may make them in another way. Each of the others gets different ones, and the same ones on every line. Nobody else can say them, and what somebody was told is of no use to them with any of the others.
- Whoever hears the bytes of one number from another one knows who it is, and `Ways.proof` gives both ([Which lines belong together](#many-lines-one-peer)). They count for a number only as long as it says them: whoever comes later with the account that somebody had before has a program of their own and says others.
- In its own greeting a program names the number before beside the present one.

So the match goes on for them once Steam is back and the lobby has let them in again. Where another way carries it too, it never stops. Both numbers stand in their ids from then on, and a ban holds for both. All this ends with the program: whoever starts it again under yet another account is somebody new to us, unless the key of another way says who they are.

For a chair only the present number counts ([room.md](room.md) 5.3). So whoever comes into the same match with the account that somebody had before is somebody else, gets a seat of their own, and puts nobody out.

### Kick and ban

Steam has no call that puts somebody out of a lobby *(read)*.

- **Kick**: the room tells them, and their screen says "You were removed from this match." Their program leaves the lobby. Two seconds later the machine that holds the room calls `part(peer, .Removed)`, and what is left of the line ends with 1005. They may come back.
- **Ban**: the room puts their ids into `Sign.banned`, so every machine has them. From then on each machine refuses their calls with 1006 and never calls them. Lines that stand end 3 s later, after the room has told them. They may still sit in the lobby. That gives them nothing: no line, and `places` counts them. If Steam makes them its owner, the match gets a new lobby ([The host leaves](#the-host-leaves)).
- **A borrowed copy.** Steam lets friends and family play on somebody else's copy. A ban must also hold for whoever comes back with another account and the same copy. So the machine that holds the room asks every newcomer on Steam for a ticket (16). They answer with `User.GetAuthSessionTicket(room for 4,096 bytes, the asker's identity)` as soon as news `GetAuthSessionTicketResponse_t` (163) says that it may be used (0.3 s). The asker calls `User.BeginAuthSession(ticket, who)`; 0 means that Steam looks at it. News `ValidateAuthTicketResponse_t` (143) then tells an answer and whose copy it is, sometimes much later *(read)*. If that is somebody else, `Who.owner` becomes `steam:OWNER`. A ban remembers both: the player's ids and the owner's.
- The owner is known only after that answer. Until then a banned owner's borrower may be inside for a moment. The room asks `who` once a second, finds the owner there and sends them out.

| Answer in 143 | In a match among players | On a server |
|---|---|---|
| 0 good | the owner is noted | the same |
| 2 no licence, 3 banned by Valve, 4 plays elsewhere, 8 not valid, 9 banned by the publisher, 10 made for somebody else | the line ends, `NotProven`, and for 10 s they are not let in again | the same |
| 1 not connected, 5 no answer from Valve | asked again after 10 s, three times, then they stay without an owner | the same, and they are let in |
| 6 taken back, 7 used before | the same as 1 and 5 | asked again as well, but it lets nobody in who is not in yet |

Answers of `BeginAuthSession` other than 0 and 2 (asked before) count as "not valid". The ticket goes over the newest line to somebody. When the line ends: `EndAuthSession` here, `CancelAuthTicket` there. A match among friends goes on while Steam cannot answer.

### Open matches and quick match

`Everybody` makes the lobby public. The search, on every machine that asks:

1. `Matchmaking.AddRequestLobbyListStringFilter("tag", tag, equal)`, `AddRequestLobbyListFilterSlotsAvailable(1)`, `AddRequestLobbyListDistanceFilter(reach)`, `AddRequestLobbyListResultCountFilter(50)`. Steam forgets them after each search *(read)*.
2. `RequestLobbyList()`. The answer `LobbyMatchList_t` (510) has only the count. 0.3 to 5 s, at most 20 s; never a full lobby *(read)*.
3. `GetLobbyByIndex(i)`, `GetLobbyData` for the five keys. **`tag` is compared once more**: game 480 is shared with some 100,000 strangers *(read)*. `seats` and `taken` are 1 to 3 digits, 1 to 250, `taken` below `seats`; else the lobby is left out.

One search at a time. `Net.rooms()` starts one every 5 s while somebody has asked within the last 5 s, over the whole world (3), and gives what the last one found, nearest first.

**Quick match** is `Sign.seek`. Nobody waits in a menu: the player's own public match runs at once, with bots.

- While `taken` is 1, a search every 5 s. The first two in this region (`k_ELobbyDistanceFilterDefault`), the next two farther (`Far`), then everywhere (`Worldwide`).
- The best is the match with the most people. Ours is worth one. A match with 2 or more is taken. Next comes somebody who is alone and has only opened their door (`seek` is not `1`): they stay where they are. **Of matches with one person each who all seek, the one with the smallest lobby number stays and the others move**, so that they do not change places for ever. Nobody moves while somebody else is in their lobby.
- "Moves" is a wish, `steam:LOBBY`. The room dials it like an invitation.
- A lobby that refused is left out for 60 s. The list may be some seconds old, so this is normal *(read)*.
- When somebody comes in, or `seek` is off, or this player sets out for a place, whichever way it belongs to, the search ends, and what it has found counts no more. The next sign says whether it goes on.

### A server with tickets

`steam.Serve(app, title)` signs in as a game server of its own, without an account.

1. `Opener.open(.Server)` is `SteamInternal_GameServer_Init_V2(0, 0, 65535, 2, "1.0.0.0", names, text)`: no port for Valve's server list, and people are checked by ticket. Then steps 6 to 11 of [Starting](#starting-and-ending). Before it Valve's library has to know the number of the game *(read: Valve's page on servers)*. With `--steam` the parent starts every room with `SteamAppId` and `SteamGameId` around it, both the number of the game: `house.keep(plan, 480)`. No file, so none goes along by mistake.
2. `GameServer.SetProduct` and `SetGameDescription` with `title`, `SetDedicatedServer(true)`, then `LogOnAnonymous()`. These three must come before it *(read: Valve's header)*.
3. 101: the server has a number (`GameServer.GetSteamID`) and the door opens with the link `steam:NUMBER/WORD`. 102 and 103 as for a player. The word is a code from `net.new_code`, drawn at the start.

The server's list in Steam's own window is not used. Without `--steam` the door says "This server was started without --steam."

**Who gets in.** Anybody may call. The line is accepted, and within 5 s must bring the word (18) and a ticket (17). On its side `Open` is told only when the word is right, `GameServer.BeginAuthSession` has said 0, and Steam's answer 143 is there and good; if it does not come within 5 s, also without it. So a ban on the owner of a borrowed copy holds before anybody is in. Its greeting goes out with that, and it is the yes for the player: until then nothing comes on the line but the way's own words, and the player's program tells no `Open` and greets nobody. Else its 5 s for a greeting would be over before Steam has answered. That first packet may be lost to the player, the greeting is said again. The word is not needed if `guests` is `Everybody` or if they are in `seated`. Wrong or no word: `NotInvited`. No good ticket: `NotProven`. At most 32 wait at once. For one more, the one goes, with `Busy`, that has waited the longest without the word: nobody can hold all the places, and whoever has shown the word is not thrown out for somebody who has not. Two lines to one person are enough here as well, and eight are the most. The answer 143 may still end the line later, as in the table above.

**Another number.** A server has no account, and Valve calls its number anonymous *(read: Valve's header)*. Whether it keeps the number over a break of its network [is open](#11-open-questions). If not, a guest whose line is gone calls somebody who is not there any more. So then the server calls, and is known by [what it has said](#under-another-number) and not by its number:

- At every 101 it asks for its number. Is that another one, it calls everybody in `seated`, each again and again until they have had a line under the new one. Two tries lie 1, 2, 4 and then always 5 s apart. At no other time does a server call anybody. After a long break it can do so only because its room has kept the seats meanwhile, for up to five minutes ([room.md](room.md) 6.8).
- Whoever belongs to a server and has the 16 bytes (19) from it takes the call of any other server and gives it 11 s to say them. Are they right, this player belongs to the new number from then on, also for "Join Game", and shows the word and a ticket for it as on every line. Are they wrong: `NotInvited`. Of each strange server one line is taken and 16 in all; for one more the oldest goes, with `Busy`. So strangers do not keep the right one out.
- The room does not notice: the new line belongs to the machine that it knows ([Which lines belong together](#many-lines-one-peer)).

The door has another link from then on, and the server's terminal says so. The old one leads nowhere: `NoSuchRoom`.

**Guests of one server** have no lobby. They find each other through `Sign.seated` and call each other directly ([Calling](#who-has-a-line-to-whom-and-by-what-proof)).

**A server that has gone**. Its guests play on, and then their match needs a door of its own. So whoever holds the room lets go of the server: at once after its goodbye, else when for a minute no line to it has stood while one to another player of the match has. They make a lobby as anywhere else, and the others follow their greeting. That the room still keeps the server's chair says nothing, because after a crash nobody gives it up. Whoever has a line to nobody of the match goes on calling the server for as long as the match lasts: either their own network is away, or they were alone with it, and they find their match only there.

A server can come back after its guests have let go of it. Then there are two matches, theirs and that of the server, and nobody is led to the wrong one: the doors of the players and what their friends see name the lobby.

- It was stopped and started again: it has another word, and mostly another number. The old link says `NotInvited` or `NoSuchRoom`.
- Only its network was away, so number and word are the same. It keeps the seats of the old match until five minutes are over, counts nobody in, and gets nobody back. Whoever opens its old link asks for 6 s; then it begins again with them ([room.md](room.md) 6.8). It calls its old guests only if its number is another one, and they do not take that call, because they belong to no server any more.

A server needs Steam's own library on its PC. Where Steam is not installed, Valve gives it out as "Steamworks SDK Redist" *(assumed)*.

### Achievements

`steam.Own.unlock(name)`: `UserStats.SetAchievement(name)`, then `UserStats.StoreStats()`. Once per name and start. If Steam says no, because it does not have this player's list yet, again every 5 s, twelve times. The names are made on Valve's site; game 480 has `ACH_WIN_ONE_GAME`. The game calls it only for what the room calls settled, never for a guess. In a page and in a build without Steam `steam.Own.None` stands there and does nothing.

### What a person reads at the terminal

When a first match over the real Steam does not come about, somebody has to find out why, and it is not the one who sits there. So a game that `steam-first` has started writes one line for each answer of Steam's that decided something, with the seconds since its start, and its player hands them on:

```
Steam 0.4 s  session: open
Steam 0.4 s  Steam: online
Steam 1.9 s  relay: 100
Steam 2.2 s  new lobby: made, ..6840
Steam 2.2 s  lobby ..6840: in
Steam 2.3 s  people in lobby ..6840: 1
Steam 41.7 s  people in lobby ..6840: 2
Steam 42.0 s  line ..7203: called by ..5730
Steam 42.4 s  line ..7203: stands, with ..5730
Steam 97.8 s  line ..7203: broke, 5003, "..."
```

The numbers are examples, and "..." is where Valve's own words stand.

- **Nothing in it says who somebody is.** No name, no code, no text of a friend, no address, and of every number of Steam's only the last four digits. That holds for Valve's own words too, which may have such a number in them.
- Valve's numbers for a no have a word or two behind them where they say something about this game or this PC: 2, 3, 15, 16 and 25. An end that one of us gave has the name of its `Why`.
- What it has just said about the same thing it does not say again: Steam tells much twice.
- A server's console gets one kind of line only: why its Steam could not be opened. A thousand guests would fill it with the others.

`steam/aloud.blood` makes the lines, `steam.Valve` hands them to `Opener.tell`, and `steam.session.Real` writes them if somebody is there to read them: in a game if the name `STEAM_FIRST` stands around it, which only `steam-first --start` sets, in a server after its yes. A game with a window has no terminal and cannot write into the one of the program that started it *(measured)*. So `steam-first` reads what the game writes, and writes it itself.

### The first real session

Only a person can do this. Valve does not want automated accounts *(read)*, and friends see that "Spacewar" is played.

1. From Valve's SDK 1.61, `redistributable_bin\win64\steam_api64.dll` goes into the folder `out` of the repository. It is nobody else's to give away.
2. Steam runs, signed in. One account is enough.
3. The one command: `tools\steam\first.cmd`

If the file is missing it says "Put steam_api64.dll from Valve's SDK 1.61 into the folder out, then start this again." Else it builds `steam.first`, writes `out\steam_appid.txt` with `480`, starts `out\steam-first.exe --steam` in that folder and takes the text file away again. The program says which of the names stand around it that Steam is said to give a game, asks, and goes on only after a typed `yes`:

```
Names around it   SteamAppId no, SteamGameId no, SteamClientLaunch no
This opens a real session with Steam, under the account that is signed in. Its friends see that it plays.
Type yes and Enter to go on. Anything else goes on without Steam.
yes
A session         open after 412 ms, for ..5729, whose name can be read
The relay         ready after 1893 ms
20 lobbies        the slowest after 388 ms, all of them left again
                  "you are in" came before "it is there" 20 times
                  who is in it was known at "you are in" 20 times
                  its data could be read at once 20 times
What Steam said   153 messages, numbers that nobody here knows: [304, 1222, 505]
PASSED. Twice in a row counts: please start it once more, a minute from now.
```

The numbers are examples. It makes 20 friends-only lobbies one after the other, writes the five keys into each, reads them back, leaves each, and ends. It invites and calls nobody, joins nothing, changes no status and unlocks nothing.

It fails with "NOT PASSED: ..." and exit code 1 if Steam does not open, the relay is not ready after 30 s, a lobby takes more than 5 s, a key comes back different, or a record that we read has another size than declared. Behind that stands all that is known by then and may be the reason: Valve's own words for the no, how the relay stands, which records had another size, and that Steam is offline. Of numbers and names the same holds as in the part before. Three examples:

```
NOT PASSED: Steam does not open this game for this account. Valve's answer is 1, "..."
NOT PASSED: the relay was not ready after 30 seconds. It stands at 3, "...". Steam is offline.
NOT PASSED: lobby 1 took more than 5 seconds. These messages have another size than in steam/valve/structs.blood, so nobody reads them: [513].
```

What it prints replaces the assumed values in `pretend.Habits`. **What the real Steam does differently goes into the stand-in first, then into the code.** Then come two people in two homes:

1. **`tools\steam\first.cmd floe.exe`** starts the game after the same `yes`; if it is not in `out` yet, that says how to build it. It runs `steam-first.exe --steam --start floe.exe`, which starts the game with the names around it that Steam gives a game (`SteamAppId`, `SteamGameId`, `SteamClientLaunch`), because the game itself has no terminal to ask at. What Steam says to the game stands in that terminal until the game ends.
2. The second PC needs three files in one folder and nothing else: `steam-first.exe`, `floe.exe` and `steam_api64.dll`. There it is `.\steam-first.exe --steam --start floe.exe`. Both programs name no other file than Windows' own, and `steam-first.exe` runs in such a folder *(measured, without Valve's file)*.
3. Ten minutes over Steam, twice; then an accepted invitation, "Join Game", the host leaving, Steam closed in mid-match. The network of one of the two away for half a minute: the match has to go on by itself.
4. A server: `out\floe-server.exe --rooms 1 --steam --folder out\server` in a terminal, then `yes`. The folder keeps the yes, so it should be one that nobody else starts a server in, and none that goes to others. It prints `room 1  Steam: steam:NUMBER/CODE`, and with this link one of the two gets in.
5. The network of the server away for half a minute. Does it print another number then, and is the player back?

### No test and no agent opens Steam

A session plays under the account that is signed in, and its friends see it. So none is ever opened by a test, a check, a script or an agent.

1. **One small package has the four calls.** `steam.session` holds `SteamAPI_InitFlat`, `SteamAPI_Shutdown`, `SteamInternal_GameServer_Init_V2` and `SteamGameServer_Shutdown`, and nothing else. The symbols that `steam/package.blood` allows leave them out. `blood build` and `blood test` refuse a package that names a symbol which it does not allow; `blood check` says ok *(measured)*. No test on the stand-in can see a mistake in these four. So they and what they take are called as Valve calls them, each on one line, and `b run records.main` compares them with Valve's headers. The names in `NAMES` and `interfaces()` as well.
2. **Only programs name that package**, `steam.first`, `floe.pc`, `floe.house` and `stars.friends`, and they hold no tests. A package that does not list it among its `deps` cannot name it (`undeclared_dep`). The test "only programs can open Steam" reads all manifests and sources.
3. **The program asks for leave.** `Real` opens only with a `Leave`, and only `leave()` and `leave_in()` can make one (`privacy_violation`). It is given if Steam itself started the program (`SteamGameId` and `SteamClientLaunch` are set *(assumed)*), or if the command line has `--steam`, input and output are a terminal, and somebody types `yes`. An agent and a test have no terminal. Nothing in this repository ever types it. A server has to start again without anybody there: `leave_in(folder)` asks once and keeps the answer in the server's own folder, in the file `steam-yes`. The file counts only with `yes` in it: whoever empties or deletes it has taken it back. No script and no test makes it. It is the one road to a session without a person, so it must not get into the repository: git passes it over, and `accept.clean` says no to it.
4. **Tests replace the whole `Client`.** `pretend.Steam` does not know `Opener`.
5. Valve's file is not in the repository, so there is nothing to open Steam with in a fresh copy.

### Building without Valve's files

The programs link against `steam/session/vendor/steam_api64.lib`. It is no file of Valve's: `tools/setup.ps1` makes it from `tools/steam/steam_api64.def`, a list of the names that we declare, with `zig dlltool -m i386:x86-64 -d steam_api64.def -l steam_api64.lib`. `tools/steam/gen` writes the list: `LIBRARY "steam_api64.dll"`, `EXPORTS`, then one name in a line. The .lib is made anew when the list says something else. With `/DELAYLOAD:steam_api64.dll` the program starts without Valve's file *(measured)*. That switch exists for Windows only; elsewhere a build with Steam has to bring Valve's file along *(read)*.

## 3 The stand-in for Steam

`pretend.Steam(valve, me)` replaces `steam.Valve` and nothing else. Everything above it, `steam.Live` and `steam.Serve`, is the code that players run. One `Valve` holds all accounts, lobbies and lines of a test; each program in the test has its own `Steam` over it. It needs `std.sys.Clock` and `pretend.Turns`: `pretend.Clock(town.clock())` gives both. A test in real time provides `pretend.Turns.Uncounted` and raises `habits.patience`.

**Time is made up.** A `Town` runs the programs of a test in turns, one turn each every 16.67 ms of its own clock, and nothing sleeps. So a test of a minute takes a moment, and a run is the same every time.

| `pretend/town.blood`, `pretend/talk.blood`, `pretend/claims.blood` | |
|---|---|
| `Town.new(count)` | programs go by number, from 1. `town.clock()` goes into `pretend.Clock`. `pretend.Dice(seed)` is chance that is the same in every run |
| `town.enter(who)` | the test calls it after the `fork` in which `who` runs |
| `town.wait(ms)` | lets everybody play for so long |
| `town.sleep(who, ms)` | the whole computer of `who` stands still, as when it sleeps. The others play on |
| `town.close(who)`, `town.end()` | the next `Town.turn` of `who` is `false`: their program shall end. The second one ends the town |
| `pretend.talk(town, who, diary)` | a program without a game. It does what the test puts into `todo` of its `Diary`: open, dial, follow the oldest wish, shut, part, invite, be busy. It writes down what it sees: `news`, `got`, `gap`, `who`, `doors`, `friends`, `rooms`, `wishes` |
| `pretend.Claims(id)` | stands right under `net.Lines`, which then writes `id` into its greeting. What the lines below it prove stays true |

The pattern of a test is "two people over Steam hear each other" in `ways/steam_tests.blood`. The other stand-ins of the package are `pretend.Browser` over a `Web` ([Made-up browsers](#made-up-browsers)) and `pretend.Road` over `Roads`, a way that keeps every promise of [the service under it](#the-service-under-it) and has no rules of its own.

### What it imitates

`pretend.Habits` says how it behaves, in milliseconds, each with its usual value and a comment: a test changes the one that it is about. `pretend.Valve` has the switches that a test turns while the programs run, whom each is about, and what it has seen. `accept(who, host)` accepts an invitation or presses "Join Game", `launch(who, text)` starts a game with any text, `shows`, `lobbies` and `lobby` tell what others see, and `clean(who)` says whether they have left nothing behind.

| Manner | Known how | Switch |
|---|---|---|
| The two answers to `create_lobby` come in either order, and also after nobody wants them any more | read; measured | `entered_first`, `create` |
| The relay takes its time, or never comes. One that has failed is looked for again only when somebody asks how it stands, calls or is called | read; after how long it fails is open | `relay`, `gives_up` |
| The window cannot open at first, or never. `start` holds up its caller | read; open | `window`, `start` |
| The members of a lobby are told up to 2.5 s late, and not equally late to everybody. A lobby names the others a moment after its yes | measured; open | `members`, `slow`, `alone` |
| A lobby's data is empty at first. Only its owner may write; everybody else's `set_*` answer `false`. Another owner is picked without a word. A lobby ends with its last member, and somebody may come in just then | read | `data` |
| The search shows what was 3 s ago, also what is gone. Never a full or closed lobby, never a private one or one for friends; strangers' lobbies of game 480 are in it. Those of players in `far` are found only when it looks everywhere | read | `stale`, `far` |
| Twenty lobbies a minute, then result 25. Another no to a new lobby, and answers 1 to 15 on joining | that a limit exists is read, its size assumed | `lobbies`, `no_lobby`, `turned_away`, `blocked`, `limited`, `locked` |
| Packets are lost, doubled, late. These are the usual values | assumed worst case | `lost`, `twice`, `late` |
| A call is only heard while the other side asks for news. A line breaks after 10 s of silence, 4001 or 5003 | read | `silence` |
| Nothing is told when a network is cut. What a computer without one writes to Valve waits too, and all of it comes in the order in which it happened | measured; read | `cut`, `deaf` |
| "No delay" packets wait up to 512 KB, 1 s at full speed, then 25. A line that is `choked` takes 8 full packets, which arrive about a second late, then says 25 | measured with Valve's open library | `room`, `speed`, `choked` |
| An invitation, "Join Game" and the start of a program come as news 333, 337, 1014 or on one of the two command lines. One click is told twice, 333 and 337, if the host shows a `connect` text | read | `wish`, `typed` |
| Steam closes: news 704, every line and lobby void. Only for players: a server needs no running Steam | read | `closed` |
| Steam comes back signed in to another account. A server gets another number each time that it is back, and its lines go on | open | `accounts`, `renumbers` |
| Steam offline: 103, again every 10 s, nothing new works, lines go on | read; that lines go on is open | `offline`, `retry` |
| Whoever is out of reach for 30 s is out of the lobby. They hear nothing if their Steam knew that it was offline; Valve's header says that they are told, Valve's page that they are not. Until then their Steam goes on naming the members | read, and Valve does not agree with itself | `dropped`, `kicked` |
| A ticket is good for one asker and once. Its answer takes 0.3 s or never comes | read | `ticket`, `bad`, `borrowed` |
| An achievement is refused at first | read | `list` |
| Tickets, lobbies, lines and status stay until somebody takes them back | read | |

After our own `close` a `Line { state: 0 }` comes, and up to 64 messages of that line may still be read. Sending on a line that does not stand gives 41 or 11. `members` of a lobby that one has left still gives the old list. News 505 comes with each change of data.

`broken` gets a sentence for each thing that the real Steam does not forgive or that this library forbids itself. Every test ends with "it is empty":

1. A function is called before `start` or after `stop`, or `start` twice without `stop` between.
2. News is not asked for during 100 ms while a session stands and the program has its turns.
3. A line is used after it was closed, closed twice, or never closed.
4. An incoming call is neither taken nor closed within 6 s.
5. Two lobbies for more than 1 s, also when a late answer brought the second one. A lobby is never left.
6. Data, kind, places or joinable are written by somebody who is not the owner. `sign_in` is said by a player.
7. A line to oneself.
8. A message of more than 1,101 bytes that is not a ticket, or a packet sent surely.
9. A status text of more than 256 letters, or a status that stays after the end.
10. A ticket that is never cancelled, a check that is never ended.

**What it does not imitate:** Valve's records (`steam/letters_tests.blood` tests them by their bytes), the look of Steam's window, how a real network behaves in all its ways, and whatever the real sessions will show. One limit that is not in here is enough for every local test to pass and the first real session to fail *(measured)*. So each surprise of a real session becomes a habit here, with a test, before the code is mended.

## 4 Browsers

Browsers can neither be found nor call each other without a server that both know. This is **the meeting server**. Two players of its room always have one line through it, *the relayed line*, and beside it a direct one where that can be had. A game on a PC speaks to it exactly like a page. So a room can be held by a page as well, and people without Steam play over a link.

### The pieces

`web.Live(web.at("https://play.example.org"))` is the way. It needs `net.Ways`, `net.Shelf`, `Pipes`, `std.sys.Clock` and `std.sys.Random`. A page keeps its own share of what `web.at` gives from one call to the next.

`Pipes`, in `web/pipes.blood`, is all that touches the outside, and `Heard` is what comes out of it:

- Sockets to the meeting server go by number: `call`, `hang_up`, `tell`. Never more than two stand at a time.
- So do direct lines: `begin` and `meet` for WebRTC, `reach` and `reachable` for WebTransport, `send`, `drop`.
- No number comes twice. What a number had brought before `hang_up` or `drop` may still come out afterwards, and `web.Live` passes over it.
- `show` puts the code behind the page's address, so that loading the page again leads back into the match.

`web.Live` decides everything and is the same code in a page, in a game on a PC and in a server. `Pipes` is what differs:

| Behind `Pipes` | Where |
|---|---|
| `web.page.Pipes` and `web.js` | in a page |
| `web.wires.Live` | in every other program |
| `pretend.Browser` | in tests |

### A place, a code and a link

`web.at("https://play.example.org")` names the meeting server. It also hands out the page. From it `web.Live` makes the address for the WebSocket: `https://X` becomes `wss://X/meet`, `http://127.0.0.1:P` becomes `ws://127.0.0.1:P/meet`. Another address that begins with `http://` is refused: the door says "The address of the meeting server is not safe."

A page gives `web.at` the address from which it was loaded (`location.origin`) and never another one. Chrome refuses a page from the internet a WebSocket to the player's own PC or home network *(measured)*, but a page may always speak to the server that it came from.

| Text | Meaning |
|---|---|
| `https://play.example.org/#ABCDEFGHJK` | the link of a room: the door's `link`, what players send each other |
| `https://play.example.org/?utm_source=chat#ABCDEFGHJK` | the same, after a chat has put something of its own into it |
| `web:ABCDEFGHJK` | the same as a place, in greetings and in Steam's status |
| `abcde-fghjk`, `ABCDE FGHJK` | the code as somebody types it |

A link to another server is no place: `dial` says `false`. Nor is one to another page of this server. The code is what follows `#`, so the browser never sends it to anybody as part of an address. A page that was opened with something else behind the `#`, a link that has lost a letter for example, gives it as a wish all the same: `dial` says `false`, and the player reads that the code is wrong.

### The meeting server's messages

One WebSocket for each room that a player is in, only binary messages, none above 1,200 bytes. Numbers are little-endian. `web/words.blood` is used by both sides.

| To the server | Bytes |
|---|---|
| 1 ENTER | version 1 (1), badge (128), code (10 letters, or 10 zeros for a new room), ticket (32, or zeros). 172 in all. The first message of a connection, and only the first |
| 2 PASS | member (2), what they get (1 to 1,197). Also to their own number |
| 3 DOOR | 1 open, 0 shut. Then the numbers (2 each) of the members who are in the match, one's own too: whoever has a seat, and its server without a player |
| 4 OUT | member (2), or 0 for nobody |

Whoever leaves a room closes the socket. The next room gets a new one.

| From the server | Bytes |
|---|---|
| 1 ROOM | version 1 (1), your number (2), code (10), your ticket (32), STUN servers as text with spaces between, each `stun:203.0.113.5:3478` |
| 2 NO | the number of a `Why`. The server closes the socket after it |
| 3 MEMBER | number (2), badge (128), 1 if the last DOOR that counted has named them or they have made this room, else 0 |
| 4 GONE | number (2) |
| 5 FROM | member (2), what they passed |

**What is no such message** closes the connection without a word: another kind, bytes missing or left over, letters in the code that no code has, a second ENTER, text instead of bytes. Only the version is looked at before the rest: so a later one may have another ENTER and still hears NO.

After ENTER comes ROOM and then one MEMBER for each who is there, whoever has been there the longest first. The others get MEMBER for the newcomer. It is not said again when its last byte would be another one.

**The keeper** is whoever has been there the longest of those whom the last DOOR named. While none of them is there, it is whoever has made the room, and without them whoever has been there the longest. DOOR and OUT count only from the keeper. Nobody has to know who that is: **every** machine of the match sends DOOR and OUT whenever its sign or the members change, and all of them have the same sign. So while somebody with a seat or whoever has made the room is there, nobody else shuts the door or throws anybody out; what a stranger can do at another moment stands in [part 8](#8-strangers). Whoever has made the room counts because until the first DOOR nobody is named.

**A keeper who sleeps is passed over.** The page of a phone that lies in a pocket says nothing any more, and its browser goes on answering pings. So whoever of those with a seat has said nothing for eight seconds is no keeper as long as another one with a seat has. If none of them has, it is the longest all the same: else a stranger at the door would get the word as soon as the only player looks into their chat. And because nobody hears whom the server listens to, every machine says its DOOR and OUT once more every 2 s while others are there. So a ban by a new host counts at the latest about ten seconds after the last word of the old one.

**No login.** A badge proves nothing to the server but that somebody made it. The proof is between the players: only the owner of a badge can seal a packet that opens for the other side.

**A ticket** is 16 bytes of chance, drawn when somebody comes without a good one, and behind them the first 16 bytes of HMAC-SHA-256 with the server's secret over `blood-net ticket 1`, the code, the key of the badge and that chance. Each new code of a room brings each member a new one with the same chance. A ticket for one code of a room is good with every code that this room has or had, whichever they name. Whoever shows a good one was in this room before. By the chance in it the server knows them again, whatever their new number is: a seat stays theirs, and so does a room that they have made. Everybody in a room sees the badges of the others, but whoever comes with a copy of one is given another ticket.

### Its rules

`meeting.Hall` holds them. Time comes in as a number and everything to send comes out as `Post`, so tests need no socket. After a `Post` with `last` the connection is closed. Only one with `packet`, which another member has passed on, may be left out.

ENTER, in this order. The first that fits is the answer. "Room" is the one that has this code, or with a good ticket also one that had it before its last OUT.

| | Answer |
|---|---|
| another version, theirs smaller or larger | NO `OlderGame` or `NewerGame` |
| the badge is not signed by its own key | NO `NotProven` |
| no code | a new room with a code that no other one has |
| a good ticket, the key is barred here | NO `Banned` |
| a ticket for this very code, no such room | the room is made again under this code. So a match gets over a restart of the server |
| a good ticket, 32 members | as with 16 below |
| a good ticket | in, also when the door is shut or 16 are there. Whoever is there with the same chance in their ticket goes, with NO `Elsewhere`: it is their old self |
| no such room | NO `NoSuchRoom`, a second later. What they say meanwhile is thrown away. Whoever hangs up keeps their connection's place until the second is over |
| the key is barred | NO `Banned` |
| the door is shut | NO `Closed` |
| 16 members | whoever has been there the longest without a seat, and has not made the room, goes with NO `Busy`, and the newcomer is in. Only if there is nobody like that: NO `Full` |
| otherwise | in |

So nobody who connects sixteen times keeps a friend out. And whoever makes their room again after their line has died is not pushed out by a crowd that is quicker than their first DOOR.

**Guessing.** NO ends the connection. So a connection has one try, a wrong code takes it a second, and nobody else notices. The wrong codes of all together are *not* counted: a limit on them would keep out friends with the right one as long as some stranger goes on trying. The length of the code does the work: 31^10, 820 million million. If half of all 4,096 connections hold a room each and the other half guess without a pause, one of them hits one of those rooms every 6 years. With 8 letters it would be every two days *(calculated)*.

- **PASS** goes to that member of the same room, one's own number too, else it is dropped. If 64 KB wait in front of their socket already, it is dropped as well: a late packet is worth nothing.
- **OUT**, for a banned player, 3 s after the ban came into the sign: they hear NO `Banned`, their key is barred for as long as the room lives, and the room gets a new code. Everybody who stays gets ROOM again with the new code and a new ticket. The old link is dead: the banned player knows it and could come back with another key. OUT also reaches one of the last 32 who have just left. **With the number 0** nobody has to go, and the room gets a new code all the same. Every machine asks for that at once when whoever was banned is not in this room: they came over another way, but the link was perhaps sent to all friends. Otherwise it asks 5 s after the ban, if the code is still the one from then. Whoever comes into a match later asks for no code because of the bans that they find there.
- **The codes that a room had before** still lead into it with a good ticket: a phone that slept through a ban comes back to its friends, and not into an empty room with the old code. So does a friend with a seat who taps once more on the link in their chat, which is from before the ban. A room remembers 32 such codes, 32 barred keys and 32 people who left. Then the oldest is forgotten.
- **Numbers of members** go up by one and begin again after 65,535. One that is in use is left out.

| Limit | |
|---|---|
| members of a room | 16: 8 seats, and people on their way in and out. 32 with those who come back with a ticket |
| connections | 4,096. One more is closed at once. A room lives as long as somebody is in it, so there are never more rooms than connections |
| from one connection | 1,500 messages and 512 KB a second, twice as much at once. More is dropped. Four times as much closes it. A ping and a piece of a message count like a message |
| one look at a socket | at most 16 KB, the rest in the next round. Else somebody who sends a heap keeps the others waiting: up to 159 ms, 91 with this limit *(measured)* |
| to one connection | 64 KB may wait. Whoever lets more than 128 KB wait is closed |
| from the start of the connection to ENTER | 5 s. The time in the queue below does not count |
| new badges checked in one round | 16, each a tenth of a millisecond. Whoever is left waits in a queue, first come first served. In a crowd of 4,000 friends with the right code were in after 1.3 s at the latest, and nobody's packets came more than 60 ms late *(measured)* |
| without a sign of life | 45 s. The server sends a ping every 15 s, and browsers answer it by themselves. Time in which the server itself stood still does not count |

What a match of eight needs of this at most: 780 PASS and 430 KB a second, from the machine that holds it, while it sends a whole world to newcomers. A guest sends less than 100 *(calculated from the numbers of the room)*. The server cannot tell visitors apart by address, because all of them come through one tunnel. So every limit is for one connection or for all.

**What it knows, and when it forgets.** In memory: which badges are in which room. A member goes when their socket ends, and a room with its last member, bans and all. Whoever comes back with a ticket makes it again. On disk: only its own secret. It writes no log of codes, keys or addresses. It could not read a packet if it wanted to.

### The meeting server stops and starts

- Every socket ends. Direct lines go on, and so does every match whose players all have one. For the others `Lost` comes after 3 s and the room waits. A direct line that breaks meanwhile can only come back after the server, because cards and links go through it.
- Each player calls again after 1, 2, 4 and then every 5 s, and up to 1 s more by chance, so that not all come at once.
- They show their ticket. The first one makes the room again under the same code and counts as the one who has made it, the others come in, and each knows the others by their badges. Links that were sent out are still good.
- It has forgotten who was barred and who has a seat. Every machine of the match says DOOR again, and OUT for everybody in `Sign.banned` whose badge is there. A server without a player is named like whoever has a seat (`Sign.house`), also if a guest was back before it.
- If it stays away for longer than 60 s, players without any other line to each other are `Left(.Silent)`. The room then does what it does when somebody vanishes.

### The program

```
meeting --folder PAGE [--port 8787] [--keep FOLDER] [--stun HOST:PORT]...
```

One program, one port, on 127.0.0.1 only. Whatever gives it an address for others runs on the same machine: a tunnel or a web server that speaks https to the outside and hands WebSockets on. TLS 1.3 is needed there, Blood's client knows no older one *(read)*.

- `http.BoundServer.run()` holds the main thread: in a `fork` it does not work *(measured)*. It hands out the page and, on `/meet`, gives each finished WebSocket handshake to the second thread. That one goes round every 2 ms, reads the sockets that `Hall.due` names, asks the `Hall`, and sends what comes out. Whoever has said something within the last second is looked at in every round, everybody else every 50 ms: a thousand quiet visitors are 20,000 looks a second and not 500,000. `DetachedConn.into_fd()` gives the socket, which then never blocks. In a round the sockets come first, then patience and silence: words that lie in a socket count as heard.
- After the last word to somebody comes a CLOSE, and the socket stays up to a second longer. If it were closed while something of theirs lies in it unread, the system would take the last word back.
- **The page.** `--folder` holds `index.html`, `page.js`, `web.js`, the `.wasm` and `notices.txt`. They are read once, at the start: a new build needs a new start, and no path from outside ever reaches the disk. Types: `.html` `text/html; charset=utf-8`, `.js` `text/javascript`, `.wasm` `application/wasm`, `.txt` `text/plain; charset=utf-8`. Other files are left out, also those whose name begins with a dot or has more in it than letters, digits, "-", "_" and ".". One that cannot be read is told on stderr, `"page.js" cannot be read. It is left out.` The files go out in pieces of 16 KB without a length, and the connection ends after each. A request may have 100 header lines and 32 KB of them: whatever stands between a browser and this program adds its own. Every answer has `Cache-Control: no-cache` and an `ETag`, the first 16 hex letters of the file's SHA-256 in quotes. `If-None-Match` with the same one gets 304. A `W/` in front does not count, because whoever compresses the page on the way puts one there *(read: Cloudflare)*; the header may hold several with commas between them, or `*` *(read: RFC 9110, 13.1.2)*. So a browser asks each time and never runs an old module next to a new page.
- `/meet` without a whole WebSocket handshake, also one without `Upgrade: websocket`: 400, "This address is for the game."
- **Its secret**, 32 bytes, is made at the first start and kept as `net-secret` in `--keep`, else where this system keeps the data of programs, folder `blood-net-meeting`. On stderr, if that cannot be done: `Nothing could be kept, so after a restart links of running matches lead nowhere. Name a folder with --keep.`
- `--stun` may stand there several times. The names are looked up once, at the start, and players get the addresses. On stderr: `Nobody knows an address for "HOST". It is left out.`
- It prints one line when it is ready, `The page is at http://127.0.0.1:8787/`, and nothing after that. `--port 0` takes any free port; tests read it from this line. Exit code 2: a command line that is wrong, told in a sentence. Exit code 1: `There is no page in "FOLDER".`, or `Port 8787 of 127.0.0.1 is not free.`
- **How much one carries** *(measured, release, on a PC that was busy with other work)*: 100 rooms of four, 72,000 messages a second in and out for 200 s, took 73 to 90 of 100 of one core and 14.4 MB, and none of 14.4 million messages was lost. With nobody there it takes 8.8 MB and at most 0.3 of 100 of a core.

### When a machine is in the room there

- **It goes there** when `dial` names a room there, or when it holds the match itself and `guests` is not `Nobody`.
- **It leaves** on `shut` and `leave`, and when nobody may come in and nobody else is there.
- **Two rooms at a time**, each over a socket of its own: the one of the match, and the one that a player's `dial` asked for. After `leave` the old socket stays until no line runs over it any more, 10 s at most, because the goodbye of the room still has to go out. A third is never opened: if a room is still being left, it goes at once.
- **The relayed lines go with their room.** A direct line belongs to two programs and to no room. It stays until `net.Lines` closes it or it breaks.
- DOOR and OUT go only to the room of the match, never to one that a `dial` is still trying. Both are said when they have changed, once more when somebody has come or gone, and every 2 s while others are there. OUT is also said for somebody who has just gone.
- **After OUT** the server gives the room another code. The way tells it in `places` from then on. The others get it from the server too, and the host's greeting then says the same.
- **Thrown out there although it holds the match**, by somebody with a seat who means harm, or by a stranger while nobody with a seat was there: it opens a new room, and the others follow its greeting.
- **After NO `Elsewhere`** the way leaves that room and forgets its ticket. It comes back only by the player's next `dial`. Else two tabs with one key would throw each other out for ever.
- ENTER goes out as soon as the socket stands. No answer after 5 s: the socket is closed and called again. In a crowd it may take 3 s.
- `dial`: NO is told at once as `Refused` with its reason. `Refused(.NoAnswer)` comes 3 s after this machine is in the room if nobody is there (below), after 15 s if somebody is there and none of them has greeted from home, 6 s after the last word of whoever has, and 1.5 s after their goodbye. Whoever has another version of the game or is banned hears that from the lines, after 3 s, and the way does not ask on. A page may stand still on the way. It says so 35 s after its `dial` by the clock, because after 40 s the room gives up by itself. As soon as somebody there has a line the room does that much sooner, after 30 knocks: ten seconds of its own time. `Refused(.WayDown)`: the server was never reached.
- **The way goes on asking by itself for a room to which its player wanted**, as long as they play alone: after `NoSuchRoom`, when somebody is there who says nothing, and when its socket was down, or was never up, or its page stood still. So it does when the room has given up by itself: after the `leave` for that comes a sign that `waits`. Somebody was there, and their answer was lost with this network or while this page stood still, or their own match stands still. After any other `leave` it does not ask on: the player has pressed "Stop", or somebody there has said no. Every 5 s for 10 minutes, until the next `dial`, or until the sign names somebody else. When the room has given up it leaves whoever is at home there alone for 5 s first: they would be found again at once, nobody could read that nobody has answered, and the lines let go of whoever stands at a door for 30 s without a pause ([What `net.Lines` does](#1-the-seam)). For a phone loses its room, or stands still, while its player looks into the chat *(read: WebKit 247943)*. As soon as somebody greets from home, `wish` gives `web:CODE`, once, and the player has half a minute for it. A mistyped code is asked for 120 times for nothing, and that costs nobody else anything.
- **With each `dial` the way shows the `net-ticket` that is kept**, whatever code is asked for. The link may be from before a ban, and only the server knows that it is the same room. For every other room the ticket is worth nothing. It is one only: whoever has been in somebody else's match meanwhile has the ticket of that one, and finds the shut door of their first match shut on this way, although the room itself would let them in *(seen in drawn evenings)*. It shows none while this very program is in the room of that ticket, because it would throw itself out there. So whoever opens a link from before a ban in the very page that plays in that match reads for five seconds that nobody is there, and plays on.
- **A guest with a seat asks on as long as the match lasts**, every 5 s, also after `Closed` and `Full`. They came over another way or the match has moved, and have no ticket yet. The door of the server stays open until everybody with a seat has been in the room once, also when nobody may come in. The room itself lets in nobody else. A new code after a ban begins that anew: whoever could not reach the server just then has heard of it from the host at most, and has no ticket for it. So only whoever is heard in the room a second later has been there.
- **When the door of a match without others opens, the way shows the `net-ticket` that is kept**, if nobody else ever had a seat in the match that it is from. So the old link is good again, also after the phone has thrown the page away and loaded it anew. After a match with others a door that opens gets a new room. The way never throws a ticket away, only another one takes its place: a page says goodbye also when it is only loaded anew, and whether the browser has still sent that nobody knows. Whoever has no seat any more hears it from the room.
- **A page that is loaded anew while its player waits alone opens the door by itself.** Nobody presses Invite once more: they have sent the link, and take it for good. The address still has the code of this player's own room. That is no way to anybody, so the way gives the empty wish, and the room does what a press on Invite does. Whoever shuts their door has the code taken out of the address, and theirs stays shut.
- **By an old link old friends meet, whoever comes first.** Everybody who was there has a ticket, so the server makes the room anew for the first of them. Whoever has been there for 3 s and has heard nobody who is at home is at home there themselves. Their player reads "Nobody answered.", and the way gives the empty wish. As soon as the door is open this is the room of their match, with this code, and the others set out for them. If several are on the way at once it is the one with the smallest number in the room.
  - That holds only for the last link that this player has opened or typed, only while they play alone, and not once they have shut their door.
  - It does not hold for a link from before a ban, when nobody is at home in the room. Once everybody has gone, a ticket is good only with the code that the room had when it was given, and whoever stayed after the ban has one for the new code. And as long as the room is there, whoever has opened an older code is not at home in it. So each of them sits alone until they open the newest link *(seen in drawn evenings)*. Or they meet somebody whose ticket is still for the old code, because they were away at the ban or were banned: that is a new match, in which nobody is banned.
  - Somebody who is there and has said nothing for 3 s is not nobody. Their page may stand still, and this may be their room. Then nobody takes their place, and the way asks on.
  - Whoever has an open door elsewhere keeps that room, because somebody may have its link. They give it up as soon as somebody is there with whom they can be at home in the other one.
- **Two can be at home in one room and not play together.** Ann's page stood still until the server had let go of her. Meanwhile Ben has opened the link and waits there, and now Ann comes back with her ticket. Whoever plays alone goes to whoever does not, and of two who play alone the one with the larger number goes to the other. If both have others in their match, nothing moves, also if those others are away and only keep their seat. A server without a player is somebody else in the match too. A seat here does not count if its player is at home in another match in this room. If those to whom somebody was sent are gone, or have said nothing for 6 s, the way ends with `NoAnswer`: else nobody would get in by the link meanwhile.
  - Nobody goes who has shut their door, nobody goes to a door that is shut or to somebody whom their own match has banned, and nobody more than once in 10 s. When a way has come to nothing the next one follows 10 s after it, then 20 s, then 40 s, and then a minute: the other one may stand still for long, and the player reads of every way.
  - A word counts only if it came a second after this machine's last sign or later. Whoever says goodbye may have said just before that others play with them.
  - Nobody goes to somebody who came less than 3 s ago. Whoever has slept while their match went on with others knows nothing of that when they come back. They hear it first, and with their next sign everybody in the room hears from them what holds now.
  - The way gives `web:CODE` as a wish. `net.Lines` would answer a `dial` to a place where this player is already with `NoAnswer`, so for one second `places` does not name it. The room stays that of their match until they have a seat in the other one, also after a `leave`. So if nothing comes of it, everything is as before.
- **Only a page needs that.** Phones throw one away without asking. Nobody ends a program without knowing it, and at its next start nothing says that its door was open: to open it all the same would call the meeting server at every start. The next press on Invite gives the same link again. Steam and plain UDP never give an empty wish.
- With others in the room something comes at least once a second. After 2 s of silence the way sends a word to its own number, and if nothing comes for 5 s, the socket is called anew, because a dead one often says nothing.
- **Whoever is alone in the room of their match** sends PASS with one byte to their own number every 10 s, and the server gives it back as FROM like any other. If nothing at all has come for 15 s, the socket is called anew. Else a line that died without a word would stay "open" for the one who waits for friends, and every friend would be told that there is no such match.

**Its door**, "Link", the first line that fits:

| State | `open` | Sentence |
|---|---|---|
| `computes_right()` is false | no | This page was built wrongly and cannot play with others. Its maker has to build it with BLOOD_CPU=-mno-simd128. |
| no address of a meeting server was given | no | The game was started without a meeting server. |
| everybody on the way there could read along | no | The address of the meeting server is not safe. |
| the server said NO to a new room. It is asked again after 60 s | no | the sentence of that reason |
| nobody may come in, or a guest is not in the room of their match | no | Nobody can join just now. |
| no room yet: the first call is under way, or the server has not answered | no | The meeting server is opening the room. |
| the socket does not stand | no | The meeting server cannot be reached. The game keeps trying. |
| `taken` is not below `seats` | no | The match is full. |
| otherwise | yes | Whoever has the link can join. |

`link` is the full link as soon as there is a code. It is the same for `Invited`, `Friends` and `Everybody`: the meeting server has no list of open matches.

### The relayed line

Everything in PASS is sealed with [the keys of the two](#keys): 1,101 bytes of a line become 1,125, and the message has 1,128. The way's own words on it, sealed like everything else:

| First byte | Bytes | What |
|---|---|---|
| 16 HERE | what holds here, added up (1), the sender's number in the room (2) | sent when MEMBER comes, then every 100 ms for 2 s and once a second, until one with the 1 or something else has come. Whoever is at home there says it to everybody there with each new sign, and goes on once a second with everybody who has no seat in their match, or in whose match they have none |
| 17 AGAIN | | please try a direct line anew |
| 18 CARD | number of the try (4), card | for WebRTC |
| 19 REACH | link | for WebTransport, from a program with a public address |

**What holds**, in HERE: 1, something of the other one's has opened here. 2, this room is that of the sender's match. 4, the sender is on the way there, plays alone, and will be at home if nobody else is. Together with the 2 also 8, the sender's match lets the other one in; 16, the sender does not play alone; 32, the other one has no seat in the sender's match.

**The first word of a member has to be a HERE, and with the right number.** Before one has opened with the number inside under which the server has passed it on, nothing else of theirs counts, and a HERE with another number never does. A copy of a badge is easy to have. Without the number somebody could show each of two a copy of the other one's, pass on between them what they seal, and sit there as either of them.

`Open` is told when a HERE with the 1 or anything else of theirs has opened; anything else counts like a HERE with 1 and 2. A HERE without the 1 opens nothing yet: it is answered with a HERE at once, but at most every 100 ms. One more goes out with `Open`. GONE or the end of our own socket: `Shut` with `Silent` or `WayDown`. If the same badge comes again, that is a new line.

**Who is there for somebody on the way.** Two who are both only on their way to this match get no line to each other, and neither is an answer for the other one: that is what the 2 in HERE says. But everybody in the room can say it. So whoever is on the way listens in the first second after MEMBER only to those whom the server has named there, if it has named one of them, and then to everybody. It is a second and not for good because the server cannot always name whoever holds the match: a server without a player has no seat, and after a new start of the meeting server one of its guests may be back first; two friends can make the room of yesterday again with their old tickets before its host is there; and a host whose socket has just broken is back without a seat there until the next DOOR.

**Seals are kept** of the last sixteen badges that this program has met, also after they have left: with a new seal a packet from before would open once more. Of up to 1,024 before those it keeps 40 bytes, as [over plain UDP](#5-plain-udp): the SHA-256 of the badge and the count of the newest packet. Whoever is in a room with this program, has a line or a seat, or a link of its own that is still good (3 minutes) is kept whole in any case, and with them it may be more than sixteen. New badges push out none of them but those with a link alone, and those only when there are 1,024.

`send` is `false` if the socket is down or more than 16 KB wait in front of it.

After `close` of the relayed line nothing more is taken from that member, and no direct line to them is tried, until they come into a room of ours anew or get a seat. With `Silent`, `WayDown` and `Busy`, which say something of the line and nothing of the person, it is only 5 s. Only OUT keeps somebody away for good.

### Direct lines over WebRTC

The relayed line stands first and never goes for a direct one. Both carry everything. So when one of them stands still, the other has brought the packet already: with WebRTC alone 15,080 of 93,600 ticks stood still during a cut of 10 s, with both none *(measured)*. That holds for two people in one home as well.

**Only for whoever plays along**: their key stands in `Sign.seated` or in `Sign.house`, and the room is that of this machine's own match. A direct line tells both ends where the other one is, and each try costs a page a moment of its time. So whoever has only opened the link gets no offer, no card and no link of a server, and none of theirs is answered, looked at before a turn is counted. Whoever is on the way themselves offers and answers nothing until they are in. Everybody has the relayed line meanwhile. In the moment in which somebody gets their seat the one of the two hears of it a little earlier than the other. A card that comes too early is passed over, because it comes again a second later; a link of a server is kept, because the next one comes only after 100 s.

1. Of two, the one with the smaller key offers, compared byte by byte from the front; of two with the same key, such as two tabs, the one whose key of this start is smaller. It begins at once when the relayed line stands and both play along: `Pipes.begin(n, true, stun)`.
2. The browser gathers its addresses for at most a second. `Heard.Card(n)` brings them as a card.
3. CARD goes over the relayed line, again every second, five times at most, until an answer with the same number comes.
4. The other side: `begin(m, false, stun)`, `meet(m, card)`, and its own card as CARD with the same number. Each new number is larger than the one before, but not always by one. An old number is ignored, the same one gets the same answer again. From one member it takes one new number in 10 s, and nine at once, because each takes a line of the 500 that Chrome allows a page. AGAIN counts the same.
5. `meet(n, card)`. `Heard.Open` on both sides: `Open(line)`.
6. Not open after 8 s, or `Heard.Shut`: `drop`, and the next try with the next number after 1, 2, 4, 8, 15, 30, 60 and then every 120 s. A new try has new keys and a new card. AGAIN or `renew` begins one at once, but only if none is under way and the last one came to a line. After a try that failed the pause holds, however often `renew` is asked.

**Trying again is routine.** Somebody who sends a spoiled twin of packets can break a handshake: with a twin of 5 in 100 packets, 96 of 100 lines stood within 2.4 s, with a twin of every packet 38 *(measured)*. The pauses grow so long because Chrome allows a page only 500 lines until it has cleaned up the closed ones *(measured)*. If it refuses, that is one more failed try.

**Between two pages** both ends are the browser's own. A line stood after 1.3 to 1.7 s *(measured)*. **Between a page and a program**, and between two programs, the package `rtc` stands at the end of the program: 41,187 of 41,187 packets in eleven minutes, 3.2 ms there and back in the middle *(measured)*. One line to a member stands at a time. Another one comes only beside a line that is quiet, and 10 s after it stands it takes the older one's place.

**The card.** Between players travels the short card of the package `rtc`, not the browser's long text:

```
1 UFRAG PASSWORD PRINT        PRINT: the SHA-256 of the certificate, 64 hex letters
h 192.168.1.7 50112           a place of the machine itself, at most 12 places in all
h 0f3c...-....local 50112     a made-up name that a browser gives out instead of its address
s 203.0.113.9 50112           how it looks from outside
```

A place over IPv6 and a name in `.local` stay in, although only another browser can use them: `rtc` skips them. `web/card.blood` translates, in Blood, where tests reach it: `web.card_of(sdp)` makes a card, `web.sdp_of(card, offers)` a description for `setRemoteDescription`. Both give `.None` for what they cannot read. Places over TCP and of relays are left out, and what goes beyond 12 places or 1,100 bytes; up to four of the twelve are left for how a machine looks from outside, else a PC with many addresses of its own would tell nobody. A card with an address that belongs to nobody or to many, in whatever way it is written, is refused as a whole.

What `sdp_of` writes, each line ended with CR LF. In an offer `a=setup:actpass` stands instead of `active`. Chrome and Edge take both, also from each other *(measured)*.

```
v=0
o=- 1 1 IN IP4 127.0.0.1
s=-
t=0 0
a=group:BUNDLE 0
m=application 9 UDP/DTLS/SCTP webrtc-datachannel
c=IN IP4 0.0.0.0
a=ice-ufrag:UFRAG
a=ice-pwd:PASSWORD
a=fingerprint:sha-256 AB:CD:..            the 32 bytes of PRINT, in capitals, with colons
a=setup:active
a=mid:0
a=sctp-port:5000
a=max-message-size:262144
a=candidate:1 1 udp 2113937151 192.168.1.7 50112 typ host        one line for each place, the priority one less each time
a=candidate:2 1 udp 1677729534 203.0.113.9 50112 typ srflx raddr 0.0.0.0 rport 0        an s, from 1677729535 downwards
```

**Two homes.** A browser knows only its address at home. A STUN server tells it the outer one. **Without `--stun` a pair in two homes stays on the relayed line, unless one of them has a public address.** With it about 7 of 10 pairs find a direct line *(read)*. None is set by default, because each player's address would go to somebody else's server without anybody having decided it. There is no TURN: the relayed line does that work.

**One home.** Browsers give out made-up names that end in `.local` instead of addresses *(measured)*. Another browser finds them, a program does not. A page still reaches a program, because the program's card has real addresses. If its firewall lets nothing in, the pair stays on the relayed line. Chrome is going to ask its player first, before a page may reach a PC in the same home *(read: Chrome's guide of 18 May 2026, with the switch still off)*. Until they answer, and after a no, the relayed line does it alone.

### Direct lines over WebTransport

For a program with a public address, `web.wires.Live(port, "203.0.113.7")`, mostly a server. Its link is `reachable()` with `?` and a **pass** before the `#`:

```
https://203.0.113.7:4434/ABCDEFGHJK?ABCDEFGHJKMNPQRS#FINGERPRINT
```

**The program:**

1. It says REACH with such a link to everybody who plays along, as soon as their relayed line stands, and again 100 s after the last one, as long as no line of this kind stands to them. When `reachable()` gives another link, or the first one, at once. It looks once a second. It cannot know who is a page, so all of them hear it. AGAIN and `renew` change nothing here.
2. Each link has a new pass: 16 letters, for this member alone, good for 3 minutes.
3. When a page comes in, `Heard.Guest(n)` brings its pass. One that is good names the member, and the line is theirs. **An older line of this kind to them is dropped at once**: a page notices a break after 6 s, the program after 8 to 10 *(measured)*, so for a moment there are two. With any other pass: `drop(n)`.

**The page:**

1. It looks at the link first. One that leads to a name, into a home or nowhere is thrown away. Otherwise any member could make a browser ask its player for permission, or knock at the router beside them. `web.may_reach(own, link)`, in `web/words.blood`, wants an address and no name, and 64 hex digits behind the `#`. Only a page that came from this PC, as in tests, may call this PC.
2. Each link is good for one try, `Pipes.reach(n, link)`. One that comes while a line of this kind stands or a try is under way waits until that has ended, and one from somebody who does not play along until they do. Only the newest waits, and after a goodbye none.
3. Not open after **100 s**, or `Heard.Shut`: `drop`. The next try comes with the next link.

**Why 100 s.** Chrome holds a try back when others have failed, and tells nobody: with n failed ones in the last five minutes for 10 ms · 2^(n-1), at most 60 s, times 0.5 to 1.5 *(read: Chromium; measured)*. That can be 90 s. Whoever gives each try up after 10 s and begins the next one makes it longer and longer: a server was away for 200 s, and the page was back 47 s after it. With one try in 100 s there are three in five minutes, and Chrome waits for less than a tenth of a second. So from one member a page calls one link in 100 s, however many come, and three at once at the most. Meanwhile the other lines carry the match.

A program that gets REACH does nothing: `reach` on a PC says `Shut` at once. WebRTC is tried beside it as always, with its own pauses. More about it in [part 6](#6-webtransport).

### The page's JavaScript

One file, `web/page/web.js`. It decides nothing: Blood calls its functions, and all that happens waits in one list until Blood takes it.

```js
import { lines } from './web.js'
play('floe.wasm', lines)      // page.js, from the game: puts lines({ memory, soon }) among the module's imports
```

`memory()` gives the module's memory as it is now, `soon()` is called when something has come.

The functions stand in `web/page/page.blood`. Text and bytes go over as a place in memory and a length. `web.page.Browser` is all that a page needs besides the ways themselves: `Pipes`, `Clock`, `Random` and `Shelf`.

`web_next` writes the kind (1 byte), the number n of the socket or the line (4) and the bytes, and returns their count; 0: nothing there.

| Kind | | Kind | |
|---|---|---|---|
| 1 | socket n stands | 6 | a packet on line n |
| 2 | socket n is gone | 7 | line n is gone |
| 3 | a message of the meeting server on socket n | 8 | the page was opened with a link, or another one was opened in it |
| 4 | the browser's description for line n | 9 | the page is hidden |
| 5 | line n is open | 10 | the page is seen again |

- **A data channel** is made with `createDataChannel('', { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 })`: no order, no repeats. `send` goes out only on a channel whose own `onopen` has come; that is a moment later than the other end thinks *(measured)*.
- **Nothing queues.** With more than 16,384 bytes in front of a socket or a line, `send` says no.
- **The list** keeps 1,024 packets. When one more comes, the oldest is gone, so a page that did not look for a while finds the newest. After 8,192 lost ones without one look the game behind the list is dead, and everything is closed. Nothing but packets is ever left out.
- **Two tabs are two players**, with a mouse. The first tab takes a lock of the browser (`navigator.locks`, name `blood-net`) and uses `localStorage`. A tab that does not get it within 1 s uses `sessionStorage`: a key of its own, which survives loading the page again. Such a tab takes a lock of its own too, whose name stands in its `sessionStorage`: a tab that somebody copies finds it taken and begins as somebody new. A browser that keeps nothing plays with a key for this one time. All names on both shelves begin with `blood-net `.
- **A page that the browser loads in secret** (`document.prerendering`) takes no lock and calls nobody until somebody looks at it.
- **With fingers the newest tab is the player.** A link that is tapped in a chat opens a new tab, and the old one stays behind it with the lock: the same person would take a second seat, or find their match full. If `matchMedia('(pointer: coarse)').matches`, the tab asks for the lock with `{ steal: true }` and without `signal`. The older one, whose request then ends with `AbortError`, says so to `page.js` with `dispatchEvent(new Event('elsewhere'))`, once the game has looked for the first time. That one does what it does on `pagehide`, shows "Another tab has the game now. Tap to go on here.", and asks for the lock no more until somebody taps it: then it is loaded anew, and takes the lock back.
- **The address** of the page shows the code of the match's room, after a `dial` only once it has led in (`history.replaceState`), so that loading it again leads back. That is told as a link and becomes a wish, an empty one if this player was alone there. When the door shuts and nobody else is there, the address loses the code.
- **Another link in the same tab** changes only what stands behind the `#`. It counts if it is not the page's own code, and if the entry of the history bears no mark (`history.state` is `null`). `page.js` marks its two entries, and the lower one keeps the code that stood there at the first press: Back would lead a guest who has left into that match again, and a host away from their own guests.
- **Clock and chance** are `performance.now()`, `Date.now()` and `crypto.getRandomValues`. The clocks of `std` ask for functions that no browser has; the test "the page's module asks for nothing that the two scripts do not offer" finds that before a player does.
- **No timer for a line.** How long a try may take is decided in Blood, which then calls `web_drop`. That ends a try as well as a line: a page that leaves while Chrome still holds a try back does not come in afterwards.
- **`web_reach`** takes only a link with 64 hex digits behind the `#`. Any other is a line that is gone. **`web_meet`** gets the description twice, as an offer and as an answer, and takes the one that fits.
- **Numbers that are no longer in use** may still come out of the list once. `web.Live` passes over them.
- **The first WebRTC line** since a browser was started holds its page up for most of a second *(measured)*. So `web.js` makes one for nothing and closes it while the game is still being loaded, and not when a friend comes into a game that runs.
- A WebRTC line that the browser does not allow, a server that is not there or a description it does not like is an event and never an exception.

### Hidden pages

*(measured, Chrome 159 and Edge)* Behind another tab a page gets no pictures any more, and its timers come once a second, after five minutes once a minute. A worker keeps its beat of 60 a second. A phone may stop all of it. A page in a frame of another one that was scrolled out of sight gets no pictures either, and its `document.hidden` stays `false` *(measured, Chrome 159)*.

So the page's own script starts a worker that posts every 16 ms, and runs a frame on each beat while nobody sees it: while `document.hidden`, or once no picture was due for 200 ms. `soon()` runs one as well when something comes in. Of a hidden page, which the browser may stop, the way tells the room `Hidden(true)`. What the room makes of that is in [room.md](room.md); to the ways it changes nothing. Tests in a real Chrome hold both down (`ways/browser_tests.blood`).

### A game on a PC reaches the meeting server

`web.wires.Live(0, "")`, out of Blood's own packages. Which TLS it speaks says the program, with a layer for `tls.Tls`. Every program here that reaches others takes AWS-LC, which others have looked through: `tls.awslc.Sys, tls.awslc.Live`. It is C, so `main` has to provide it, and the package names `tls.awslc` with `allow_ffi: true`. Blood fetches it ready-made, compares its SHA-256 and links it in; such a program is 1.7 MB larger and asks for no DLL that a bare Windows lacks *(measured)*. `web.wires` itself names no C, so that whoever takes it need not allow any. Its tests run with `tls.Unaudited`, Blood's own, and so does `floe.whole`, which only talks to 127.0.0.1 without TLS; `trial/program/tls_tests.blood` holds AWS-LC itself. The fifteen tests of `web.wires` that deal with TLS and the meeting server pass with AWS-LC at both ends too *(measured)*.

| Step | With | At most |
|---|---|---|
| 1 look up the name, read this PC's trusted roots | a thread of its own: `std.sys.Dns.resolve`, `tls.TrustStore.system()` | |
| 2 connect, one address after the other. IPv6 and IPv4 take turns, beginning with the kind that the system names first | `Net.connect_start`, `connect_finish` | 3 s each |
| 3 encrypt | `tls.io.Handshake.client_manual`, `advance` | |
| 4 become a WebSocket | `http.WsClient` | |
| 5 talk | `tls.io.Stream.read` and `write`, `http.WsClient.receive`, `has_pending_reply` | |

An address that fails in step 3 or 4 is like one that says nothing: the next one is tried. One that takes the call and then stays silent holds it until the end: with a limit of 3 s there, too, somebody on a very slow network would never get in. After 10 s without step 5: `Down`, and `web.Live` calls again later. `http.WsConn` is not used: in a loop that does not wait it showed none of 900 answers *(measured)*.

- **AWS-LC and the roots.** It reads all roots anew for each address that it begins to encrypt with, in the game's own turn: 5 ms with 117 roots in a test build *(measured)*. And a root that Blood reads and AWS-LC refuses would stop every call on that PC; the player would only see that the server cannot be reached. None is known: those of one PC and the 117 that Blood takes from Mozilla's list all went through *(measured)*.
- **Why the two kinds take turns.** A PC may have an IPv6 address that leads nowhere. With four of them in front of a good IPv4 one no call ever got through: 3 s each, 10 s for all, and every call begins with the first *(measured)*.
- **Step 1 can take seconds.** Without a network Windows gives up after 11 s *(measured)*. Nobody waits for it, not even the end of the program. A look-up that is under way serves the next call to the same server.
- **The end** waits for goodbyes, at most half a second, and then goes.
- **Roots.** Windows lists only the ones that some program has needed so far, 27 on one PC *(measured)*. So eight are brought along as text in `ask.blood`: ISRG Root X1, X2, YE and YR (Let's Encrypt), GTS Root R1 and R4 (Google Trust Services), SSL.com TLS ECC and RSA Root CA 2022, fetched from their makers. YE and YR are not needed yet, because Let's Encrypt still sends a bridge to X1 and X2 along; a game that is given away today has to work when that ends *(read: https://letsencrypt.org/certificates/)*. With them a game knows whoever signs for the tunnels and web servers that people use most: often that is not the owner's choice, and it may change at any renewal *(read: Cloudflare, Caddy)*. A test in `web/wires/wires_tests.blood` compares the SHA-256 of each with that of its maker.
- **One UDP socket** serves WebRTC and WebTransport. The first byte of a packet tells them apart: below 64 WebRTC, 64 to 127 and 192 to 255 WebTransport *(read: RFC 9443; both together on one socket measured)*. It opens with the first direct line, not before: a game for one never asks for the network. With `shown` it opens at the start. If another program still has the port, it tries again every minute. The socket is that of `udp/socket.blood`.
- **Which line a packet belongs to.** The questions and answers that look for a way (first byte below 20) name their line. What is sealed names none, and several lines may lead to one address: a new one beside the old, or one of somebody whose card names an address that is not theirs. Only one line has the key for it. **So every line that knows this address may try it.** If the newest took it alone, any member of the room could end the direct line of two others with one card *(measured)*.
- **A card stays below 1,100 bytes**: at most 3 STUN servers are asked and 8 own addresses are given.
- The package `rtc` knows IPv4 only. Over IPv6 a program has the relayed line.

### The wrong build

Blood's usual build for browsers computes some loops wrongly, because LLVM's vector code for wasm has a fault: 22 of 1,390 random loops, none with `BLOOD_CPU=-mno-simd128` *(measured)*. A page built like that would play with others for a while and then disagree about the world. So `b` always sets it, and a page looks at itself: `web.computes_right()` runs one of the loops that came out wrong and compares it with the same sums made one at a time. If it says no, `web.Live` never calls the meeting server, the door says why, and `dial` ends in `Refused(.Differs)`.

### Made-up browsers

`pretend.Browser(web, me)` replaces `Pipes`. The real `meeting.Hall` runs inside, without sockets. It has the bad manners of the real ones: a description takes up to a second, what came before `drop` still comes out after it, and tries over WebTransport are held back by Chrome's rule above. Its switches stand in `Web`, `pretend/web.blood`. It counts the tries for a direct line and keeps all bytes that went through the server.

## 5 Plain UDP

For a server with a public address, and for people in one house. The caller types or gets an address. Nobody in between knows of it. One small handshake out of `std.crypto` is enough, because both ends run this library.

`udp.Live(port, shown)` is the way. `port` is where others reach this program, 0 for nobody: then it only goes to others. `shown` is the address under which others know this machine, such as `203.0.113.7`, or "" for those that it has in its own network. `udp.asked_port()` gives the number behind `--port` on the command line, or 0, wherever it stands there. The socket is in `udp/socket.blood`: `open_socket`, `receive`, `send`, none of which waits.

### Who can be reached

- **`--port 4433`** on the command line: this program listens there on all addresses of the machine, over IPv4 and IPv6 with one socket (an IPv6 socket that hears IPv4 as well *(measured)*; without IPv6 on the machine an IPv4 one). Only then can others come in. A port that another program has for IPv6 only counts as taken.
- **Without it** the socket opens with the first call to somebody else, on any free port. So an ordinary game listens nowhere, and Windows has no reason to ask about a firewall *(assumed)*.
- **`shown`** `127.0.0.1` or `::1`: bound to that address alone. That is how every test opens sockets.
- A place is `203.0.113.7:4433/ABCDEFGHJK` or `[2001:db8::7]:4433/ABCDEFGHJK`. The word behind the address is a code from `net.new_code`, drawn at each start and with each ban. It may be missing: whoever has a seat needs none. No names, only addresses: looking up a name would wait.

**The door**, "Address":

| State | `open` | Sentence |
|---|---|---|
| no `--port` | no | Nobody can come in by address: the game was started without --port. |
| the port cannot be had: another program has it, or Windows keeps it for itself *(measured)*. It is tried again every 3 s, except while this program has a line or calls somebody | no | The port 4433 is not free. Try another one. |
| `guests` is `Nobody` | no | Nobody can join just now. |
| `taken` is not below `seats` | no | The match is full. |
| the machine tells of no address, and `shown` is none | no | This PC has no address that others could type. |
| it tells only of `127.0.0.1` | yes | This address leads only to this PC. It has no other to show. |
| otherwise | yes | Whoever has the address can join. |

`link` is `ADDRESS:PORT/WORD` with `shown`, or with the first address of this machine in its own network. That is an IPv4 one: `std.sys.Net.local_addrs` tells of no others *(read)*, so a machine with IPv6 alone needs `shown` before it has a link that leads anywhere. Between two homes somebody has to open the port in the router; the game cannot.

### The handshake

| First byte | | Bytes | Content |
|---|---|---|---|
| 128 | HI | 1,200 | version (1), session drawn by the caller (8), their start key (32), zeros |
| 129 | COOKIE | 170 | version, session, cookie (32), badge of the one who is called (128) |
| 130 | SHOW | 204 | version, session, cookie, badge of the caller (128), sealed: 10 bytes that show that they know the word, or 10 zeros |
| 131 | OK | 41 or 42 | session of the caller (8), sealed: session of the one who is called (8). If the caller is not let in, 0 in its place and one byte more, a `Why` |
| 132 | BOX | at most 1,134 | session of the one who gets it (8), sealed: what a line carries |

Version is 1, numbers are little-endian. A packet with another version or another length is none, and gets no answer. The start key is the one in the badge of the caller. **The cookie** is HMAC-SHA-256 with a secret of this program over `blood-net cookie 1`, address, port, session and start key. Nobody else reads it: the caller gives back the 32 bytes that came. **What shows the word** is the first 10 bytes of HMAC-SHA-256 with the word as key, its ten letters as they stand in the address, over `blood-net word 1`, the start key of the caller and the start key of the one who is called. It is not the word itself: at the first call to an address nobody can tell the server's badge from that of somebody in between, who would learn the word.

| | |
|---|---|
| 1 | The caller sends HI, 1,200 bytes, again after 250, 500 and 1,000 ms |
| 2 | The other side answers every HI with COOKIE, 170 bytes, and **remembers nothing** |
| 3 | The caller checks the badge and sends SHOW: the cookie, its own badge, and what shows the word, sealed. Again after 250, 500 and 1,000 ms, each time sealed anew |
| 4 | The other side checks in this order: the cookie, the limits, the seal, the word, the signature of the badge. OK with nothing, or with a `Why` |
| 5 | OK opens: both have a line, both tell `Open`. Everything after that is BOX. A SHOW that comes again from the same address with the same session gets OK again, with the same session of the one who is called, and makes no second line: only our OK was lost |

After 5 s and four packets in a row without an answer: `Refused(.NoAnswer)`. That is after 6.8 s at the latest, and a program that stood still for a while does not say it without having asked. `leave` with the address ends the calls; a line that stands stays.

- **Proof of address.** A cookie is good only from the address and port, for the session and the start key that it was made for, and for 30 to 60 s: its secret changes every 30 s and the one before still counts. Before it came back, nobody gets more than 170 bytes for 1,200.
- **Proof of who they are.** A sealed word opens only if the caller has the secret behind the badge. OK opens only if the other one has theirs. So nobody can stand between two who know each other's keys. At the very first call to an address the caller knows no key: somebody on the way can answer in the other one's place, with a true badge of their own. That is a false match, and they do not learn the word. But they have 10 bytes with which they can try all words at home, 820 million million of them: too many for the length of a match, not for a server that runs on and on. Only the key in the address would end that, and nobody could type such an address.
- **The word** is not asked of people in `Sign.seated`, and of anybody when `guests` is `Everybody`. Nor of a start that has had a seat here, as long as its seal is kept and it is not banned: it may have come by the address of somebody else and never have heard this word, or have forgotten it with the place after five minutes without a line. Otherwise a wrong one gets `NotInvited`, somebody in `Sign.banned` `Banned`, and `Nobody` gives `Closed`. That holds also for whoever had a seat and has left, although the room itself would let them in.
- **A ban makes a new word**, as soon as somebody stands in `Sign.banned` who did not before. The banned player knows the old one, and a second start of the game has another key. The door shows the new link, and the old link is dead for strangers. The last eight words before it still let in a start that was here already, as long as its seal is kept (below): it may have slept through the ban, and nobody can tell it the new word. Not a start that was banned itself: it gets into a later match here only by the word that this one has.
- **Whoever was alone until this sign** has just come into the match. Its bans are from before, and nobody who was banned there ever had the word of this machine. So it stays: a friend may have the address. Whoever had company until then gets a new word, because nobody can tell them from somebody in whose own match the ban was. A friend who has the old address needs the new one.
- **A server without a player stands in `Sign.house`** and belongs here like whoever has a seat: it is called again for as long as the match has it, and the machine that holds the room introduces it to the guests (MEET). Before the first sign of that match has come nobody knows that. So whoever is at a place that this player dialled belongs here too, until `leave`, a goodbye, or five minutes without a line. Only the goodbye of the start that is there now counts: a server that fell over and stands again has the same key, and the line to its old start ends later *(measured)*.
- **A session** is 8 random bytes of each side. A BOX carries the session of the one who receives it, so a line is found without trying keys.
- **A line belongs to one address.** Whoever moves to another network calls again.
- **Quiet** is a line on which nothing has come for 2.5 s, by the clock at the moment of the question. `net.Lines` calls `renew` after 3 s, and before it calls `next`: with the time of the turn before, the way would find the line good and be asked again only 5 s later. A change of network costs 3.2 s of silence *(measured)*.
- **Again.** When a line to somebody with a seat is quiet or gone, both sides call at the address where the other one was last, after 1, 2, 4 and then every 5 s, as long as they have the seat. Neither needs the word. Both have to call, because a router lets in only answers.
- **`NotInvited` on a line** ends nothing either, if it comes from somebody in `Sign.seated` or `Sign.house`. Whoever slept until their seat was given away is let go at the door of the full match after 30 s ([Many lines, one peer](#many-lines-one-peer)). They are called again, and get the next free seat by themselves. That costs the other side one SHOW and one line in half a minute. It ends when the player leaves, or plays on without them.
- **A no to such a call** ends nothing: the other one may not have heard yet who belongs there. But if for ten seconds every answer of somebody in `Sign.seated` or `Sign.house` was a no, the way says so (`Tiding.Barred`), and once more after every ten seconds. `net.Lines` hands it up as `Left` of nobody, unless a `dial` is under way. The room believes it only while nothing comes forward, and only `Banned`, `Removed` and `Elsewhere`. So whoever was banned while their network was away reads "You cannot join this match.", and not for ever that the line is down.
- **The way's own words on a line**, sealed like everything: 16 MEET and 18 INSIDE (below), and 17 CLOSE with one byte, a `Why`: this line ends now. It goes out three times.
- **Two lines at most** between two starts: if both called, both stand and both carry everything; a third one takes the place of the quieter one, which ends with `Silent`.
- **Seals are kept** of the last sixteen starts. One that has a line or is called is kept in any case, and with those it may be more, up to 1,024; whoever comes then hears `Busy`. Of up to 1,024 starts before those, 40 bytes: the SHA-256 of the badge and the count of the newest packet. So a SHOW from before opens nothing, and a server does not grow by 500 bytes with each player who was there once *(measured)*.
- What does not open or fit is dropped without an answer.

Sizes: 1,101 bytes of a line become 1,125 sealed and 1,134 as a BOX. With 28 or 48 bytes of UDP and IP that is 1,182, and it goes through every network whose packets hold 1,200 *(calculated)*.

**Limits.** A SHOW costs us an X25519, 0.065 ms, and with the right word a check of a signature as well, 0.07 to 0.09 ms *(measured)*. From one address 4 a second are looked at; of an IPv6 address the first 48 bits count, because a home gets up to 65,536 of the smaller blocks. From people whom nobody knows 256 a second in all, 17 ms of work; those in `Sign.seated` have 32 a second for themselves. The key of this program itself does not count as one of them, because everybody gets it with the COOKIE. A start whose seal is still kept needs no share. More are dropped; the caller sends again. **New lines have the same limits once more**, counted when the seal has opened, also for a start that was let in before. Else one person with the link could have the host open and close lines until everybody's picture stutters: 5,300 SHOW a second cost it 16 ms in each turn *(measured)*.

**The first byte** of all these packets is 128 to 132. WebRTC begins with 0 to 63, QUIC with 64 to 127 and 192 to 255 *(read: RFC 9443)*. This way has a socket of its own, and could share theirs.

### Guests find each other

Two guests of one host have no line to each other yet, and the host passes nothing on. So the machine that holds the room introduces them: to each of two who are in the match and have a line over this way it sends MEET about the other one, at once and every 15 s, but once a second at most. Else whoever makes line after line would drive it to introduce everybody each time.

| Byte 0 | then |
|---|---|
| 16 MEET, on a line, sealed like everything | 4 or 6 (1), address (16, in the order in which it is written; IPv4 in the first 4, then zeros), port (2, little-endian), lasting key (32). If the host hears both from one public address, also where the other one is inside their network: 4 or 6, address, port (19) |
| 18 INSIDE, the answer to each MEET | where the one who sends it is inside its own network: 4 or 6, address, port (19) |

The address is the one from which the host hears them. Both call it at the same time, from the socket on which they speak to the host, so that both routers have seen a packet go out before one comes in. About 7 of 10 pairs of homes can do that *(read)*; with public addresses it always works.

**Two in one house whose host is elsewhere.** Many routers send nothing back in that comes from behind them, so the address that the host hears leads the two nowhere. They call each other at both addresses. INSIDE goes only to somebody who belongs here and has sent a MEET, and the host hands it on only to those whom it hears from the same public address. So the host learns how a home is numbered, and whoever in the match sends a MEET although they are not the host, and nobody else. The first INSIDE of a line has the host introduce everybody once more at once.

**Whose MEET counts.** `Sign.host` is a number of `net.Lines` and says nothing to a way. So MEET counts from everybody who belongs here, for people whom the room's own list names (`Sign.seated` and `Sign.house`), and at most nine calls for each teller run at once (eight, and the second address of the last one). A liar in the match can make a program knock at nine wrong addresses at once, no more. A MEET about somebody who is reached already is kept for 30 s and used when that line goes quiet: so whoever has just moved is told of before the old line is silent. A pair that finds no line has what it has over other ways. One such pair is a guest in the host's own house and one outside: the host hears the first from an address of its own network, which leads the other nowhere.

### What Blood gives, and the buffer

`std.sys.Net` has sockets for IPv4 and IPv6, `recv_from` and `send_to` that do not wait, and `local_addrs`. Sending costs about 10 microseconds, receiving 1.2 *(measured)*. When the other end has vanished, Windows gives an error for each packet that was sent there. `Socket.receive` skips up to 64 of them, because good packets may wait behind; then it gives `.None`, and the next round asks again.

A socket's buffer holds 64 KB: of 20,000 packets at one blow 656 were kept *(measured)*. The room's threads empty it 60 times a second or more, and eight players send far less than 64 KB in that time. A larger one needs `std.os.set_option`, which every package above would have to allow. No test has lost packets here.

## 6 WebTransport

A page in Chrome 159 and in Edge 159 joins a program written in Blood over WebTransport and plays *(measured)*. This part says how the program's end works, how `web.wires` uses it, and what to do when browsers change. What a page and a program do with such a line stands in [Direct lines over WebTransport](#direct-lines-over-webtransport).

### What there is

- **Blood itself** has no road to it on Windows: its package `quic` calls a C file that has no branch for Windows (issue 3970 of Blood), and `http.h3` knows neither the settings nor the streams of WebTransport *(read)*. Neither is used.
- **`bquic` 0.4.1**, MIT, is QUIC, HTTP/3 and WebTransport written in Blood alone. It is taken as published, unchanged, from Git by its tag (`webtransport/package.blood`).
- **`webtransport`**, ours, holds many pages on one UDP socket. It has no socket, no clock and no chance of its own.

Nobody from outside has looked through `bquic` or Blood's TLS yet *(read: their own words)*. AWS-LC cannot stand in here: `bquic` calls the code of Blood's `tls` directly and asks no `tls.Tls`, and a line over QUIC needs the keys, not a stream.

`webtransport/host.blood`: `Host.new(entropy, wall, word, most)` makes one, `Host.link(place)` is all that a page needs to come in. `take` gets what came from the socket (`is_ours` says which packets), `flush` gives what is to be sent, in every step and after every `send`. `mail` tells who came with which pass (`Came`), their packets, and who left. `drop` ends a line without a word, and that goes out with the next `flush`; `wipe` ends all. The numbers that `mail` gives to guests have gaps: every connection has one, also one that was refused, and such a one stays for up to 5 s.

- **`most` is no number of players.** Chrome gives a line up a second or more before the `Host` does. So whoever comes back is there while their old line still counts. If the `Host` counted players, a full match would turn them away for good *(measured)*. That a match is full says the room alone.
- **`send` keeps little.** What waits goes out before what is fresh. With room for 8 KB 86 old packets came first after 3 s without a road, up to 1.8 s old; with 1,500 bytes, as it is, 14 *(measured)*. More of them is not worth it: the relayed line carries the same ones. And once nothing has come from a player for 40 ms although something is on its way to them, at most 800 bytes are on their way, and `send` says `false`. Else what a broken road has swallowed holds back every fresh packet, for up to 2.5 s after the road is whole again *(measured)*. And everybody is asked once a second whether they are there, because a page that says nothing by itself waits for that. So a fresh packet is there 69 to 113 ms after a break with 25 ms each way, 218 to 238 ms with 60, and no old one before it. If the road also loses 5 of 100 packets it takes up to 0.9 s, far away 1.35 s *(measured)*. Only the engine could mend that rest.
- **No word travels at the end of a line.** Why somebody has to go, the room has said before.
- **`Origin` is not looked at**, although draft 02 asks for it. It is meant to keep a foreign page from using what a player is logged in with. Here nobody is logged in: the pass in the link is the key, and it came over the sealed line.

### The shortest path

From nothing to a page in Chrome on 127.0.0.1:

1. Draw 32 bytes and make a P-256 key and a certificate that signs itself. It begins a day early and is good for less than 14 days: Chrome takes no longer one, and no RSA *(read: Chromium)*.
2. Open a UDP socket on 127.0.0.1, any port. Print `https://127.0.0.1:PORT/`, and the SHA-256 of the certificate.
3. A page from `http://127.0.0.1` calls `new WebTransport(address, { serverCertificateHashes: [{ algorithm: 'sha-256', value }] })`. Only this fingerprint counts, no name and no signer.
4. The server tells its settings (`0x2b603742 = 1` and `H3_DATAGRAM = 1`), Chrome asks with `CONNECT` and `:protocol webtransport`, draft 02, and any 2xx lets it in.
5. A packet is one DATAGRAM frame: a zero byte, then the bytes.
6. `close()` in the page ends the session, but Chrome leaves QUIC without a word. The server ends the connection itself.

### How `web.wires` uses it

It holds one `Host` on the socket that it shares with WebRTC. It gives it what `is_ours` says, calls `flush` in every turn and after every `send`, and hands `Mail` on as `Guest`, `Packet` and `Shut`. A program that was not told its public address gives it nothing, and `reachable()` is "".

| | |
|---|---|
| Who can be called | a program that was given its public address and has that UDP port open to the outside: a server. There is no way through a router |
| Who calls | a page that got the link over the relayed line. Nobody asks the player anything *(measured, with a page from https and a server without a name)* |
| To this PC or a home network | Chrome refuses until the player allows it *(measured)*. So a program without a public address offers no link |
| How long a link is good | 12 days, or until the program ends. After 10 days `web.wires` makes a new `Host` as soon as no page is in, after 11 in any case, and within a minute when the clock was set back by more than a day: a certificate that begins tomorrow lets nobody in. Whoever loses this line has the others, and gets the new link at once |
| Lines at once | 32 (`most`), so that a flood has an end |
| Handshakes at once | 64, 8 of them from one address, 3 s for each |
| Silence | a page that is closed or loaded again has left at once. One that vanished has left after 8 to 10 s |

A page with a content policy has to name the address under `connect-src` *(read)*. Ours has none.

`web.wires` asks once a minute whether it needs a new `Host`. The date is handed in, so a test can let twelve days pass.

### What was measured

- A minute with 60 packets a second each way of 20 to 1,100 bytes: 3,600 of 3,600 came and came back, in five runs. 2 ms there and back in the middle.
- 1,100 bytes fit from the first moment. Chrome itself takes 1,211 and drops longer ones without a word. The other way it is 1,177 at first and 1,429 a moment later.
- With 5 of 100 packets lost each way 514 to 528 of 600 came back, with 10 430 to 466, with 20 only 178 to 341 *(measured)*, because the engine holds packets back and `send` says `false`. So this line never stands alone: the relayed one and WebRTC carry the same packets beside it.
- Chrome gives up a cut line after 7 s and is in again at once; the program notices after 8 s that a browser was killed *(measured)*.
- Eight players cost 28 ms of one core a second and 2.9 MB, 32 players 89 ms and 4.1 MB. A handshake takes 0.4 ms. The program grows by 1.9 MB.
- Behind another tab, in a worker, 600 of 600.
- A megabyte of rubbish drew less than 50 KB of answers. During a flood of 300 first packets a page still joined.

### Other browsers, and what would end it

Firefox should work: it speaks draft 02 and knows fingerprints since 125 *(assumed)*. Safari 26.4 has WebTransport but not draft 02 *(read)*; there `web_reach` fails at once and the page plays over its other lines. Whether the server's second setting is enough for Safari can only be seen on a Mac.

When Chrome drops draft 02, `bquic` has to follow. If it does not, the shortest path above fails with the page's own error, and Chrome's network log (`--log-net-log`) shows which setting it misses: these two are the smallest failing case. No other way depends on this one.

## 7 The server program

A room without a player, on a PC that is always on. The game brings a `main` of a few lines ([The whole](#0-the-whole)); the package `house` does what every server needs.

```
floe-server [--rooms 4] [--port 4433] [--address 203.0.113.7] [--meeting https://play.example.org] [--steam] [--folder FOLDER]
```

`house/house.blood`:

| | |
|---|---|
| `house.plan(std.os.args())` | reads the command line into a `Plan`, or says in a sentence what is wrong with it |
| `plan.own_folder()`, `own_port()`, `page_port()` | what belongs to one room |
| `house.keep(plan, 480)` | the parent: it starts and restarts the rooms. 480 is the number of the game on Steam, given without its name: Blood refuses `app: 480` there |
| `house.hold(plan) { mut life => play(mut life) }` | what a child does: it holds one room as long as it lives. `play` is a function of its own: Blood 0.0.30 refuses `net.play` right inside the block of `hold`. It needs `std.sys.Threads` and `std.sys.Process` as well, for the thread that finds a room standing still |
| `house.Console.Live`, `house.Windows` | what a server has from the system: Ctrl+C, the lines that it writes, how much memory it holds. In the outer `provide` of `main`. A package that uses `house` says `Dep { name: "house", allow_ffi: true }` |
| `life.goes_on(players)` | waits until the next tick is due. `false`: Ctrl+C was pressed, or nobody is here and this process holds more than 512 MB |
| `life.tell(room.doors())` | writes down how others get in, only the lines that have changed |

A match in a server is one `net.play`, and a room plays one after the other (`floe/house/main.blood`):

```blood
fn play(mut life: house.Life) needs { house.Console, net.Net, std.sys.Clock, std.tasks.Tasks } {
    net.play(floe.rules.World.new(net.Net.now()), seats: floe.SEATS, player: false) { mut room =>
        room.admit(.Everybody)
        while life.goes_on(room.players().len()) { life.tell(room.doors()); room.step(floe.rules.Pad.default()) }
    }
}
```

Floe's own does one thing more: when the last player has gone it gives free memory back to Windows (`std.mem.trim_heap`).

**The console never holds a room up.** While somebody marks text in the old console window of Windows 10 no program gets a word out there. So a thread of its own writes, and up to 1,024 lines wait for it; what comes after them is lost.

### One process, one room

In Blood a trap, such as a sum that overflows, ends the whole process. So a room is a process of its own: whatever goes wrong in it takes no other match along, and each has its own memory, sockets and threads. A process with all ways takes some 5 to 10 MB *(assumed)*.

- **The parent** holds no room. It starts itself once for each room with `--room N` behind its arguments, each in a job of its own, so that Windows ends them with it. On other systems nobody does if the parent is killed. With `--steam` it puts `SteamAppId` and `SteamGameId` around each room, both the number of the game that `keep` was given.
- **A child that ends** is started again: after 1 s, then 2, 4 and so on up to 60, and after 1 s again once a room has stood for 10 minutes. The parent writes `room 2 ended with 101, again in 4 s`; in place of the first half also `ended with signal 9` or `could not be started`.
- **A room that stands still ends itself** (`house/still.blood`). To its parent it looks well. So `hold` starts a second thread, which looks once a second whether `goes_on` was called since its last look. After ten looks in a row without it, it writes `room 2 stands still, so a fresh one takes its place` and ends the process with 102, and the parent does the rest. It counts looks and not the time, so a PC that slept loses no room, and it begins with the first `goes_on`, so a room may start as slowly as it likes. A room that stands still is gone for its players as after a crash of a host: they play on without it.
- **Ctrl+C** reaches the parent and the rooms. A room says goodbye, the match goes on among its players, and the process ends. The parent waits 5 s for all. Pressing again or closing the window does not cut the goodbyes short: Windows waits until the ways have ended, after a closed window for 3.5 s. The rooms start with `stdout: .Inherit, stderr: .Inherit, own_group: true` and never `detached`: so they are in the parent's console, and Ctrl+C gets there. A child that inherits none of its three streams gets a hidden console of its own *(read)*.
- **A room lives as long as its process.** One match follows the other in it, and its links stay the same. Two things change one: somebody is banned, and the room gets a new code from the meeting server and a new word behind its address; or Steam gives the server another number after a break ([A server with tickets](#a-server-with-tickets)). Then the terminal shows the new link. A new process has a new word and a new Steam number, and prints them. Its code on the meeting server is the old one, by the ticket in its folder.
- **The match of a room that fell over** goes on among its players as after any crash of a host. The new process does not go back into it: it opens a new room.
- **Each room has a folder of its own**, `FOLDER/room-N`, and keeps its key there.

| `--port 4433` | for people by address (UDP) | for pages directly (WebTransport) |
|---|---|---|
| room 1 | 4433 | 4434 |
| room 2 | 4435 | 4436 |
| room N | 4433 + 2 (N - 1) | one more |

What is wrong with the command line is said in one sentence, exit code 2:

- `--rooms takes a number from 1 to 64.`
- `--port takes a number from 1 to 65535.`, and if the two ports of each room do not fit above it, with four rooms: `--port takes a number from 1 to 65528, because each room needs two ports.`
- `--address takes an address such as 203.0.113.7.` It has to be a number, because nobody looks up names, and not `0.0.0.0` or `::`.
- `--meeting takes an address such as https://play.example.org.`
- `--folder takes the name of a folder.`
- `--room takes the number of one of the rooms.`
- `There is no "--foo" here.`

### How players get there

| Way | What the server prints | Who can use it |
|---|---|---|
| Steam | `room 1  Steam: steam:90071992547409921/ABCDEFGHJK` | a PC with Steam, with a ticket. Their friends come after them with "Join Game" |
| Meeting server | `room 1  Link: https://play.example.org/#ABCDEFGHJK` | pages, and every PC |
| Address | `room 1  Address: 203.0.113.7:4433/ABCDEFGHJK` | every PC |
| WebTransport | nothing: pages get the link over the relayed line | pages, if `--address` is a public one |

A way that is not open prints its sentence instead. A server stands in no list of open matches and is not found by quick match: its links are what its owner gives to people. The word behind the address is only needed as long as the game does not let everybody in.

Steam players are checked by ticket ([A server with tickets](#a-server-with-tickets)). `--steam` asks a person once for a `yes`, and keeps it in `FOLDER/steam-yes` ([No test and no agent opens Steam](#no-test-and-no-agent-opens-steam)).

### Memory

- Nothing below the room keeps anything of somebody who has left: lines, peers, members, tickets and calls go with them. What stays, so that a packet from before opens nothing: over plain UDP and on the web way the last sixteen seals, about 500 bytes each, and 40 bytes for each of up to 1,024 starts before them *(measured)*. And the bans of the match.
- Blood's own server and the package `rtc` hold still: 3,156 KB after 400 visitors and 3,288 KB after 4,000; 4,028 KB after 100 WebRTC players and 4,112 KB after 500 *(measured)*.
- An empty room whose process holds more than 512 MB writes `room 2 holds more than 512 MB with nobody in it, so a fresh one takes its place` and ends, and a fresh one takes over. What counts is all that the process has taken for itself (`PrivateUsage`), also what Windows has put aside: memory that was lost and is never touched again would not be seen otherwise. That is a net under a mistake, not a way to hide one: the acceptance run measures how much eight rooms hold over 1,000 players, and how much one process holds over 1,000 matches ([checks.md](checks.md)). Every five minutes Windows wakes threads of its own in each program, 30 to 70 KB for each room, and lets them go again *(measured)*: whoever measures has to wait for that.

## 8 Strangers

Whoever is not in the match, and whoever is and means harm. Everything here is a rule from the parts above, put together by what somebody might try. The tests that send it stand beside those of each way ([part 9](#9-tests)).

### Floods

| Over | What it costs them, and what holds it |
|---|---|
| Steam | Valve's relay takes the packets. A call from a stranger waits 5 s and is closed; 16 at most, on a server 32, and for one more the oldest goes |
| The meeting server | 1,500 messages and 512 KB a second for each connection, 4,096 connections, one room for each. What goes to a slow one is left out, never kept. Newcomers wait in a queue, 16 badges a round. In a full room somebody without a seat goes for the next one |
| UDP | HI costs us one HMAC and 170 bytes and leaves nothing behind. Of SHOW 4 a second from one address and 256 from all strangers are looked at. People with a seat have their own share. For new lines the same holds once more |
| WebTransport | 64 handshakes at once, 8 from one address, 3 s each; from half of them on newcomers have to prove their address first. Whoever has eight addresses can still keep newcomers out for as long as they go on, with seven they cannot; five are enough for somebody who can also write the addresses of others on packets *(measured)*. Newcomers play over the relayed line meanwhile. 32 lines at once |
| WebRTC, from somebody with a seat; nobody else gets such a line | `rtc` keeps at most 128 KB of unfinished messages for a line, and each piece counts 256 bytes more than it has: some 510 pieces. One packet has each of them looked at a few times, however often it says the same: one FORWARD-TSN and one SACK of a packet count. That is a change of this repository's in `vendor/rtc`: without it one packet of 1,156 bytes holds a program for 65 to 143 ms *(measured)*. Many small pieces of data in one packet still cost one look each for every piece |
| Any line | 16 that have not greeted, 5 s each. From one line 1,000 packets a second, from all strangers together 120. A way that has much to tell takes turns with those below it, and in one call of `next` at most 1,024 things are looked at |
| The way to another match | Only whoever is `there` has a say: the `NO`, the list and the places of anybody else count for nothing. Whoever names the place that this player asks for, and so knows the link, can still say no in the name of that match |

**What nothing here helps against:**

- A flood that fills somebody's internet connection, or the 64 KB in front of a socket. This way stands still, and the others go on as far as they come over another connection.
- Somebody with the link and a changed program who comes into a room of the meeting server again and again without a pause. Some fourteen newcomers push out a friend who has no seat yet. Whoever has a seat or has made the room stays. The server cannot tell visitors apart, so whatever it did for newcomers would help that one as well. A limit by address belongs into the tunnel.
- A stranger with a changed program who is in a room, or makes it again with a ticket from an earlier visit, at a moment when nobody with a seat is there: the line of the only player is broken, or the server has just started again. They can shut the door and throw out whoever comes back, and somebody on the way to the match listens to them first, because a ticket says who was there and not who had a seat. The machine that holds the match then opens another room, and whoever has a direct line to it follows. But the link that was given out is dead.
- Somebody with the link who answers later than anybody else. The way of a player who plays alone goes on asking for ten minutes after "Nobody answered." ([Browsers](#4-browsers)), so whoever comes to that place in the meantime and says that they are at home there can still lead that player into a match of theirs.
- Somebody who holds all 4,096 connections of the meeting server. It cannot tell visitors apart, because all of them come through one tunnel. The tunnel can, and is the place for a limit by address. Direct lines and Steam go on.
- Somebody with 64 addresses and more who sends SHOW without a pause. Newcomers by address have to wait, or come over another way.
- Somebody who knows the key of another player with a seat than the one who is called, and has eight homes, can use up the 32 SHOW a second of those with a seat. Then a player who started their game anew has to wait; whoever only lost the network gets in.

### Guessed codes

| What is guessed | How many there are | How fast one can try | One hit in |
|---|---|---|---|
| the code of a room on the meeting server | 820 million million | one try a second for each connection | 6 years, if half of all connections guess and each of the others holds a room *(calculated)* |
| the word behind an address | the same | 256 a second | 100,000 years |
| the word of a server on Steam | the same | 32 at once, each for a moment | more than 10,000 years |
| the number of a private lobby | 64 bits, but not evenly spread | as Steam lets them | not known. Where a private lobby can be entered by its number, the room still decides |

**Nobody with the right code is ever turned away because of others.** So nothing counts the wrong ones of all together. And a hit brings a stranger only to the door: the room gives the seats, and its host can remove and ban them.

### Repeated and spoiled packets

- **UDP and the relayed line**: a changed byte does not open, a packet opens once, and one that is more than 1,024 behind does not open at all.
- **Steam, WebRTC, WebTransport** encrypt and check by themselves *(read)*. They may bring a packet twice; to the room that is nothing new.
- **Whoever has a line can say anything on it.** Every byte that comes in is read by a function that gives `.None` for what it does not know (rule 4 in [The whole](#0-the-whole)). For each of them there is a test with random bytes, and with true messages in which some bytes were changed, cut off or added. In Blood a mistake here ends the program, so these tests matter more than elsewhere.

### Packets that make us send more than we got

| Where | From them | From us |
|---|---|---|
| UDP, before the address is proven | 1,200 bytes | 170 |
| WebTransport | as QUIC prescribes, at most three times as much. A megabyte of rubbish drew less than 50 KB *(measured)*. Neither a first packet nor a forged address nor any of 12,000 pieces of rubbish drew more than three times its size *(measured)* | |
| A card for WebRTC, from somebody with a seat in the match | up to 12 places, and we knock at each | about 10 small packets for each place within the 8 s of a try *(calculated from the package's pace)*. The next try waits longer each time |
| MEET, over UDP, from somebody in the match | one address, or two | 4 packets of 1,200 bytes to each. At most nine such calls at once for each teller |
| The meeting server | everything there is TCP and TLS: nobody can write another address on it | |

### Somebody takes another's place

| They try | Why it fails |
|---|---|
| to send with another's Steam id | the id comes from the line, by Valve's word, never from a packet |
| to say in a greeting that an id is theirs | ids from a greeting count only against them, for bans, and never appear in `Who.ids` |
| to copy a badge, which everybody in the room sees | they cannot seal anything with it. The others see a member who never says a word that opens |
| to copy a start number | the line is joined to a peer only if each proven id stands in the other line's greeting |
| to push somebody out of the meeting room with a copy of their badge | only their own ticket makes the old connection go, and nobody else is ever sent it. Whoever comes with the copy is somebody new, with another ticket |
| to use a Steam ticket that they got from somebody | it is made for the one who asked, good once |
| to come in the place of a server or a player who may have got another number | they would have to say the 16 bytes that this one has said to each of the others and to nobody else |
| to answer in the place of a server by address | whoever has met that server knows its key, and OK has to open with the secret behind it. At the very first call nobody knows a key: somebody on the way can then answer with a badge of their own. The caller sits in a false match, and the word is not given away |
| to sign somebody else's start with a key of their own, on the way between two | the secret of the two is made of both whole badges, so nothing opens |
| to repeat a SHOW or a whole match that they recorded | the seal of that start is still known, and its counts are used up |
| to come back after a ban with another account and the same copy of the game | the owner of the copy is banned as well: the room sends the borrower out as soon as Steam has named them |
| to come back after a ban with a new browser key, or with a second start of the game | the code is a new one, and so is the word behind the address. Whoever gets the new link from a friend is a new person to us |
| to come back after a ban with a second Steam account | the lobby keeps its number, because every invitation that is out leads to it. So the door decides as for anybody else: a friend, or somebody who was invited, is a new person to us. With an old game number the number of the lobby alone is enough ([Making a lobby](#making-a-lobby)), and the game never shows it |

Two things that nothing prevents and that a game should show plainly: a changed game can call itself "Ann", and a new key costs nothing.

### Somebody in the match

- **A member of the meeting room who changed their program** can send others nonsense on their own line, and say that this room is that of their match. Then whoever is on the way asks them for a seat as well, and the first answer counts; but those whom the server has named are asked [a second earlier](#the-relayed-line). And whoever waits there alone goes over to them, if they say that they play with others: they could have come in as a guest just as well, only now the match is theirs. Nobody who plays with somebody else goes. That is all: while somebody with a seat or whoever has made the room is there, nobody else becomes the keeper, who can shut the door or throw others out of that room. Direct lines and Steam go on. If they throw out the machine that holds the match, that one makes a new room by itself, and the others follow its greeting there.
- **A link for WebTransport** is called only if it leads to an address of the internet (`may_reach`). So no member can make a browser ask its player for permission, or knock at the router in their home.
- **Whoever runs the meeting server** sees which keys play together and when, how much they send, and can cut the relayed line. They cannot read, change or repeat a packet.
- **Addresses.** Players with a direct line over WebRTC or UDP can find out each other's address. Over Steam only if both have allowed it there. Over the relayed line nobody can. A direct line over WebRTC or WebTransport is laid only between two who play in one match, so whoever has nothing but the link learns nobody's address by it.
- **A dishonest host** can send a world whose sum is right and whose values make the rules of the game overflow. In Blood that ends the guest's program *(measured)*, and no way can tell. So this is a rule for every game: a tick begins by bringing every number of its world into its bounds. Floe does it, and its test feeds it random worlds ([game.md](game.md)).
- **A guest who claims to be the host** gets nothing: places and the sign are taken only from the machine that the room has named, and MEET leads only to people whom the room's own list names. Whoever is on the way into a match does take a place from anybody they meet there, but they go nowhere until a room has given them a seat.

## 9 Tests

[checks.md](checks.md) says how tests are run and what none of them may do. Here: which file shows what, for whoever changes something. The last words of a name say how a test runs:

| Kind | How | The name ends in |
|---|---|---|
| pure | bytes in, bytes out | |
| on made-up time | several programs in one `pretend.Town`, the real ways over `pretend.Steam` and `pretend.Browser`. Never sleeps | |
| over a made-up network | `udp.Live` over `std.sim.SimNet` with loss, delay and cut lines | |
| real sockets | on this PC only. Waits for an event with a time limit, never for a fixed time | "on 127.0.0.1" or "on ::1" |
| real browser | as below, `@tag("browser")` | "in Chrome" or "in Edge" |

No name stands twice in the whole repository. The bugs that were planted on purpose stand in `tools/accept`, one file for each part, each with the name of the test that has to find it.

| File | What it shows |
|---|---|
| `net/greeting_tests` | HELLO: written, read back the same, no danger when it is broken |
| `net/why_tests` | the numbers of the reasons, also through Steam and from another version |
| `net/keys_tests` | badges and seals in the hands of somebody who repeats packets, holds them back, changes them, or puts their own name on another's line |
| `net/shelf_tests` | what is kept on a machine, two programs in one folder, a file that cannot be read just now, and codes as people type them |
| `net/lines_tests` | the table of all lines by itself, one step at a time |
| `ways/lines_tests` | `net.Lines` over two or three made-up ways (`pretend.Roads`): which lines are one peer, silence, places, `dial` and what ends it, back after a crash, a crowd at the door |
| `steam/letters_tests` | every record that is read comes out of Valve's bytes |
| `steam/tokens_tests` | the 16 bytes by which somebody is known under another number |
| `steam/aloud_tests` | what the terminal shows of Steam's words, and that nothing in it says who somebody is |
| `steam/live_tests` | what the search found and nobody wants any more |
| `ways/steam_tests` | `steam.Live` and `steam.Serve` over the stand-in, each rule of [part 2](#2-steam). At the end of each `Valve.broken` is empty and `Valve.clean` true |
| `pretend/steam_tests`, `pretend/talk_tests` | the stand-in itself: each of its manners, and each sentence of `broken`, called for on purpose |
| `web/card_tests`, `web/words_tests`, `web/sums_tests` | cards and descriptions; the messages of the meeting server and links; the look that a page takes at its own sums |
| `meeting/hall_tests` | the rules of the meeting server, without a socket |
| `meeting/server/main_tests`, `meeting/server/sockets_tests` | its command line, the files that it hands out, and its rounds over real sockets |
| `ways/web_tests` | the real `meeting.Hall` and the real `web.Live`, on made-up time: rooms, relayed and direct lines, old links, two at home in one room, a server that starts again |
| `ways/evening_tests` | whole evenings of friends, drawn by chance: the real room over the real `net.Lines`, `web.Live` and `meeting.Hall`. Games fall over, PCs sleep, networks and the server go away, people leave, send each other out and press Join again. In the end all are in one match |
| `web/wires/wires_tests`, `web/wires/stranger_tests`, `web/wires/page_tests` | the way out of a PC: names, roots, TLS, WebRTC; somebody who changed their program or stands in between; pages that come in over WebTransport on the same socket |
| `webtransport/host_tests`, `webtransport/stranger_tests` | the `Host` on a made-up road and made-up time; what somebody can do with and without a link |
| `udp/udp_tests` | the packets, the socket, the handshake and whole programs that call each other: over a made-up network, then over the real one inside this PC |
| `house/house_tests` | the command line, pauses, memory, the console, a room that stands still |
| `ways/program_tests` | the server as a program: a room that falls over or stands still, Ctrl+C, a parent that is killed. And that only programs can open Steam |
| `trial/talker_tests`, `trial/counted_tests`, `trial/browsers/stage_tests`, `trial/program/main_tests` | the tools of the tests below count rightly |
| `vendor/rtc/*_tests` | the WebRTC package, with what this repository changed in it at the end of `sctp_tests` and `dtls_tests` |
| `ways/browser_tests`, `meeting/server/browser_tests`, `webtransport/visits/visits_tests`, `tools/browser/browser_tests` | real pages in Chrome and Edge: every kind of line between pages and programs, hidden pages, tabs, links, a wrong build |

Tests that need more than one way live in the package `ways`, which holds nothing else: `pretend` depends on `net`, `steam`, `web` and `meeting`, so theirs cannot.

`trial` is two programs without a game: `out/trial.exe` and a page in `out/trial`. Each says 300 bytes to everybody 60 times a second and reports what it heard from whom, how much came twice, and the longest gap. `trial.Counted` stands right under `net.Lines`, changes nothing and counts the packets of each line.

**A test with a browser** is one program that holds the browser in front, and a child process for everything else: a `fork` can hold neither `browser.Browser.Live(.Chrome)` nor Blood's web server *(measured)*. So the server and every player without a page are children, each in a job of its own (`own_group: true`): `out/meeting.exe --folder out/trial --port 0 --keep out/tests/NAME` and `out/trial.exe --meeting ADDRESS`.

- The test reads the address from the first line of the server, and the link from the first lines of a player.
- No test names a port. The server gets `--port 0` and says which one it has. For `--port` of a player the test opens a UDP socket on 127.0.0.1 with port 0, reads its number, closes it and passes the number on.
- **What went over which way is counted** and compared: in a program by `trial.Counted`, in a page by a script that runs before its own and wraps `send` of `WebSocket.prototype` and `RTCDataChannel.prototype`. A test in which too little went over the way it names has failed.

### The tour

`out\whole.exe --tour` (`floe/whole/tour.blood`) is what the acceptance run asks about Steam. It goes through all that Steam does for a match in one go, on made-up time, with whole games of Floe over `steam.Live` and `steam.Serve` on the stand-in. Everybody has the meeting server as a second way. People act through the game's menu, and what they do in Steam's own windows is a call of `Valve`.

A round, in this order. Four people fit into a match.

| | Words | What happens | It counts when |
|---|---|---|---|
| 1 | lobby | Ann opens the match to friends | Ann's lobby is for friends and has four places, Ann's door says "Friends can join.", and friends read `+connect_lobby` in Ann's status |
| 2 | Invite | Ann opens Steam's window, and Ben accepts: `accept(2, 1)` | Ben sits with Ann |
| 3 | Join Game with the game running | Cem plays alone against bots and presses "Join Game" on Ben: `accept(3, 2)` | Cem sits with them, and Cem's own lobby is gone |
| 4 | and closed | Dora's game is closed, and Dora presses "Join Game" on Ann: `accept(4, 1)`. The text comes on Steam's command line in one round, on the ordinary one in the next | Dora sits with them, and the lobby has no free place |
| 5 | achievements | they play a match to its end | the name stands once for the winner in `Valve.unlocked`, and for nobody else |
| 6 | Steam closing in mid-match | in the next match somebody's Steam is closed for 10 s, in each round somebody else's | the match goes on for all four, nothing comes to them over Steam meanwhile, then packets do again, all are in one lobby, and their worlds are the same |
| 7 | identity | Dora leaves. Eve comes with a program that says it is Ben's (`pretend.Claims`) and knows no way but Steam | Eve sits there with Eve's id and name, and Ben still has a seat |
| 8 | kick | Ann removes Eve | Eve reads "You were removed from this match.", and gets in again |
| 9 | and ban | Ann bans Eve. Eve comes back by the link, by the lobby, by a call of her own to each of the three, and by the text of a start with the program that says it is Ben's. Then Gil comes, who plays Eve's copy (`borrowed`) | each time "You cannot join this match.", each call ends with `Banned`, and nobody ever saw Eve sit there. Gil may sit there until Steam has said whose copy it is, and not after |
| 10 | quick match | Fay and Hal press "Anybody", two games with nobody else in them | they sit in one match |
| 11 | public lobbies | Jon presses "Anybody" and is alone. Ida's program asks `Net.rooms()`, and she goes to the match that it names | Jon's match stands there with 1 of 4 seats. Ann's does not, nor Fay's and Hal's, whose door is for friends since they are two, and none of the strangers'. Ida sits with Jon |
| 12 | dedicated server tickets | a server's room stands. Ida goes to its link, then Kai with the ticket that Ida has used, Jon with one that Steam never made, and Lea, first with her own and later with the one of that visit | Ida and Lea sit there. Kai, Jon and the second time Lea read "Steam could not confirm who you are." With his own ticket Jon gets in |

Then everybody closes their game. `Valve.broken` is empty, `clean` is true for all of them, and of every settled tick that two players of a match had, both had the same world.

**20 rounds**, each with a seed of its own, for `valve.dice` and for the `Habits` that are drawn: every time between nothing and three times its usual value, the two answers in either order, up to 30 of 100 packets lost. The program prints each word as it is done, and at the end one line: `rounds 20: lobby 20, invite 20, join game 20, join game closed 20, achievements 20, steam closed 20, identity 20, kick 20, ban 20, quick match 20, public lobbies 20, tickets 20, worlds compared N, different 0, broken 0`. The check demands 20 for each word, at least 1,000 worlds compared in a round, and nothing different or broken. The other commands of `whole.exe` are in [game.md](game.md).

## 10 Packages and notices

What each package is stands in [The whole](#0-the-whole). Here what holds for all of them.

- **`workspace.blood`** names every member. One grant stands: `http` to `schedule`. Whoever needs `tls`, `tls.io` or `tls.awslc` names it itself. Whoever has `webtransport` among its `deps` allows `.Fs`, because `tls` declares it; nothing there reads a file.
- **`tools/setup.ps1`** also makes `steam/session/vendor/steam_api64.lib` with `zig dlltool`. **`b`** sets `BLOOD_CPU=-mno-simd128` for every build for browsers.
- If `blood pkg lock` stops with an empty message, `mkdir -p refs/heads refs/tags` in the cached Git mirrors helps *(measured)*.
- **`THIRD_PARTY.md`** has a row for everything that somebody else made, also for `bquic` and for the eight root certificates in `web/wires/ask.blood`. `accept.clean.main` misses one that is not there.
- Whoever gives a game away with Steam in it gets `steam_api64.dll` from Valve and passes it on under Valve's terms.

## 11 Open questions

Only a real Steam session, a phone, two homes or another system can answer these. Until then the library does what the parts above say. What comes out different over Steam goes into `pretend.Habits` first.

**With the real Steam, by a person.** The first three need `tools\steam\first.cmd` and one account, the others two accounts on two PCs.

| Question | Trial | What hangs on it |
|---|---|---|
| Do all records have the size that is declared? How long does opening a session hold up its caller? | `first.cmd` prints both | the declarations; `Habits.start` |
| Which of the two answers to a new lobby comes first, and can its data be read at once? | the same, 20 times | `entered_first`, `data` |
| Which names does Steam set around a game that it starts? | `steam-first.exe` added to Steam's library by hand and started there, with nothing behind its name: its first line says it. It opens nothing then | `steam.session.leave`, and with it everybody who starts the finished game from Steam |
| Does a private lobby let somebody in who only knows its number? | with 480 and with an own number | [Making a lobby](#making-a-lobby), [Guessed codes](#guessed-codes). If it does not, whoever made the lobby or came by "Join Game" needs an invitation to get back in after their game has crashed |
| "Join Game" with the game closed, with and without the switch on Valve's site | an own number, one click each; the game shows its two command lines | `launch_text`, `wish_in` |
| Does Steam's own file, too, let "no delay" packets wait? | 6,000 packets of 100 bytes at one blow on a line held to 10 KB/s: how many come later than 200 ms | only `choked`; the check in front of a line stays |
| Does Steam's window lie over the game if the session opens before the window? | Floe, Shift and Tab | the order in `main` |
| After how long does Steam give up a relay that has failed? | the network away for some minutes | `Habits.gives_up` |
| Do lines go on while Steam is offline? | "Go offline" in mid-match | what the door says, `offline` |
| Do ten minutes between two homes go well, twice? | Floe over Valve's relay | everything |
| Which files of Valve's does a server need on a PC without Steam? | `floe-server --steam` there | what the owner of a server has to be told |
| May a game server open its door for calls before 101? | the last step of [the first session](#the-first-real-session) | the order in [A server with tickets](#a-server-with-tickets) |
| Has a server another number after a break of its network? Do its lines go on, may it call players, and is it reached under the new number at once? | a player on `floe-server --steam`, the server's cable out for half a minute: whether its terminal shows a second link, and whether the player is back | "Another number" in [A server with tickets](#a-server-with-tickets), `Habits.renumbers` |
| Can a program start its session a second time after Steam was closed and opened again? | the first session, then end Steam and start it | "a whole new start" at 704 |
| Does a game go on when its player signs Steam in to another account? | a match of two PCs over Steam, the other account on the second one | whether [Under another number](#under-another-number) ever happens to a player |
| Does a lobby name the others at the moment of 504, or a moment later? | the first match of two people: how long after "in" the game's terminal says that there are 2 | step 3 of [Getting in](#getting-in), `Habits.alone` |
| Does the memory grow that Valve keeps for each thread? `SteamAPI_RunCallbacks` frees it, and whoever fetches the news by hand never calls that *(read: steam_api.h)* | ten minutes over Steam with the page Steam friends open, the game's memory in the task manager before and after | one call of `SteamAPI_ReleaseCurrentThreadMemory` after each round of news |
| Does Valve's relay carry the 512 KB/s that are asked for? | two PCs in two homes, a newcomer gets the world | the rates of step 9 of the start, how long a newcomer waits |

**Phones, homes and other systems.**

| Question | Trial |
|---|---|
| Does Windows ask about its firewall when a game without `--port` calls somebody? | a person who starts one, once |
| Does everything hold behind a real tunnel with `wss`, for hours? | the meeting server behind it, a page and a PC outside. How many header lines the tunnel adds is seen there as well |
| Does a real router let the answers in when two guests of one host call each other? | two homes and an address, `--port` on one PC |
| How many pairs of homes find a direct line, with and without `--stun`? | friends, and what the doors and `trial` say |
| Firefox and Safari: do both kinds of lines stand? | `trial` by hand |
| Phones: what happens when the page is put away and taken out again? | by hand: the seat has to be there for five minutes, and a link that was sent has to lead in once its sender is back |
| Does an iPhone keep the lock of a tab that it holds still? | tap the same link twice in Messages: one seat or two |
