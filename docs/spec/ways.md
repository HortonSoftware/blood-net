# Ways to other players

Everything below the room: the service `net.Net`, and Steam, browsers, plain UDP and WebTransport under it, with the programs that belong to them. What a room does with it is in `room.md`, the game is in `game.md`. Written for Blood 0.0.26 on 29 December 2026.

**How to read it.** A claim that carries weight says how it is known: *(measured)*, *(read: where)* or *(assumed)*. A name behind "measured" is the report of that trial. Everything without a mark is a decision. Blocks of Blood code are the interfaces, taken word for word from stubs on which `blood check` passes. None of them has ever run. A name that begins with `_` is one that the stub does not use yet. Numbers and sentences in quotes are exact: code and tests use them as they stand here.

**Parts.** [0 The whole](#0-the-whole) · [1 The seam](#1-the-seam) · [2 Steam](#2-steam) · [3 The stand-in for Steam](#3-the-stand-in-for-steam) · [4 Browsers](#4-browsers) · [5 Plain UDP](#5-plain-udp) · [6 WebTransport](#6-webtransport) · [7 The server program](#7-the-server-program) · [8 Strangers](#8-strangers) · [9 Tests](#9-tests) · [10 Map](#10-map) · [11 Open questions](#11-open-questions)

Whoever builds one part needs parts 0 and 1, that part, and its tables in part 9.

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

A game on a PC. The order is fixed: what is kept first, then the ways from the lowest up, Steam's session before the window, `net.Lines` over all ways.

```blood
/// A game on a PC.
pub fn main() needs { net.Ways, std.sys.Env, std.sys.Stdio } {
    provide {
        std.sys.Host, std.sys.Threads.Live, std.tasks.PoolTasks, net.Shelf.Folder(net.folder("floe"))
        udp.Live(udp.asked_port(), "")
        web.wires.Live(0, ""), web.Live(web.at("https://play.example.org"))
        steam.session.Real(steam.session.leave()), steam.Valve, steam.Live(480)
        net.Lines(net.game("floe", 3))
    } { two() }
}
```

A page. The browser calls exported functions, so the layers are made anew in every call, and what lasts lies in two shares.

```blood
/// What a page keeps between two calls of the browser.
pub linear struct Kept { table: Shared<Mutex<net.Table>>, web: Shared<Mutex<web.Desk>>, count: u64 = 0 }
@export("frame")
```

A room in a server program.

```blood
/// A server: the parent, or one room.
pub fn main() -> u8 needs { net.Ways, std.sys.Env, std.sys.Stdio } {
    let plan = match house.plan(std.os.args()) { .Ok(p) => p, .Err(why) => { std.sys.Stdio.eprintln(why); return 2 } }
    provide { std.sys.Host, std.sys.Threads.Live, std.tasks.PoolTasks } {
        let leave = steam.session.leave_in(plan.folder) // asked before the rooms start
        if plan.room == 0 { return house.keep(plan) }
        provide {
            net.Shelf.Folder(plan.own_folder())
            udp.Live(plan.own_port(), plan.address)
            web.wires.Live(plan.page_port(), plan.address), web.Live(web.at(plan.meeting))
            steam.session.Real(leave), steam.Valve, steam.Serve(480, "Floe")
            net.Lines(net.game("floe", 3))
        } { house.hold(plan) { mut life => play(mut life) } }
    }
    0
}
/// A function of its own: a closure right inside `provide` that asks a service itself is refused as soon as a layer starts a thread.
fn play(mut life: house.Life) needs { net.Net, std.sys.Clock, std.sys.Signals, std.sys.Stdio } { while life.goes_on(0) { life.tell(net.Net.doors()) } }
```

Rules for every way:

1. **Nothing waits.** Every function returns at once. `Client.start` may hold up its caller for a moment, so it runs while nothing is locked ([Starting](#starting-and-ending)). Only the end of the program takes its time: 100 ms with Steam, and up to some seconds if the name of a server is being looked up just then.
2. **Two threads.** The room's second thread goes on while the game is busy. So any two functions of `net.Net` may run at the same time. Each layer keeps all it knows in one `Mutex`. Calls go only downwards, so two threads cannot block each other for good.
3. **Time and chance come only from `std.sys.Clock` and `std.sys.Random`.** Sending comes only from the lower half.
4. **Whatever comes from outside is checked before it is used.** A sum that overflows, an index out of range and a slice past the end each end the program. Every function that reads bytes or text gives `.None` or `false` for anything it does not know. That holds for `Hello.read`, `Badge.read`, `Ask.read`, `Answer.read`, `udp.Word.read`, `card_of`, `sdp_of`, `code_in`, `place_in`, `wish_in`, every `read` in `steam.valve` and `Seal.unwrap`.
5. **What fails in one way is told at its door and stays there.** A way in trouble answers `send` with `false`, tells `Shut` for its lines, and hands calls down as before.
6. **In `main` the braces of `provide` hold the call of a named function.** A closure right there that asks a service itself is refused as soon as a layer starts a thread: "a dedicated thread cannot reach a layer with state" *(seen with `blood check`; through a named function the same is accepted)*.


## 1 The seam

### The service

This block stands word for word in `room.md` as well. Neither side changes it alone.

```blood
/// No packet of a room is larger. Every way carries this much in one piece, with all that it wraps around it.
pub const PACKET: u64 = 1_100

/// One start of a game on some machine. Compare it and hand it back, nothing else. No number is ever given twice.
@derive(Copy, Eq, Show)
pub struct Peer { pub id: u64 }

/// Who somebody is, by the word of the ways and never of a packet.
pub struct Who {
    /// The number that their program drew when it started. Another start is another number, also on the same machine.
    pub start: u64 = 0
    /// All that is proven, the strongest first: "steam:7656..." or "key:" and 64 hex letters. Theirs tomorrow too. A seat
    /// belongs to whoever proves one of these. Empty: nobody vouches for them.
    pub ids: Vec<str> = []
    /// What Steam calls them, as their own machine tells it: at most 32 characters, no line breaks, and nobody vouches for it. ""
    /// for everybody who comes another way: nobody types a name.
    pub name: str = ""
    /// "steam:..." of the one whose copy of the game this is, if Steam said that it is borrowed; else "".
    pub owner: str = ""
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
    pub taken: u64 = 1
    /// The ids of everybody who has a seat, also of those who are away. A way keeps a line to each of them that it can reach
    /// and lets them back in without an invitation.
    pub seated: Vec<str> = []
    /// The ids of people who may not come in, and of owners whose copy may not.
    pub banned: Vec<str> = []
    /// The machine that holds the room. `.None`: this one.
    pub host: Option<Peer> = .None
    /// This player looks for any open match. See "Quick match".
    pub seek: bool = false
    /// For the list of open matches, at most 32 characters.
    pub name: str = ""
    /// What friends read in Steam under "View game info", such as "Round 3 of 5".
    pub words: str = ""
}

/// What comes in.
@derive(Copy, Eq, Show)
pub enum News {
    /// They can be spoken to now, for the first time or again.
    Came(Peer)
    /// A packet of theirs. Its bytes are in `into`.
    Packet(Peer)
    /// No line to them stands any more. The ways are at it; `Came` tells when they are back.
    Lost(Peer)
    /// They are gone for good. This number does not come again.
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
- **After `dial`** comes either `Came` from somebody there, or `Refused` once. At the latest after 35 s over Steam, 15 s over the meeting server, 5 s over UDP. Somebody there who has a line to this machine already does not come again: so a room knocks at everybody who does not sit in its match. A new `dial` ends the one before without a word. A `dial` to the place where this machine is already gives `Refused(.NoAnswer)` at once. A real silence takes 2 s at least, so a room can tell the two apart.
- **`Refused`** is only told for the place of the last `dial`. Refusals at places that `net.Lines` tried by itself stay inside.
- **`next`** gives one thing at a time. The caller asks until `.None`. In one call at most 1,024 tidings are looked at; the rest waits for the next call.
- **`send`** makes no queue anywhere. A packet that a line cannot take now is left out, and the room says everything again.
- **`part`** closes for good and tells nothing back. The same person may come again as another peer, unless they are banned. With `Goodbye` it says that this machine leaves their match. A room says it to everybody of a match that it leaves, after its last words.
- **`who`** may know more later: a name, a second id, the owner of a borrowed copy. Ask again once a second.
- **`shut`** leaves every place. After it all functions but `now`, `wish`, `who`, `doors`, `friends` and `rooms` do nothing until the next `open` or `dial`. It also ends this start: `who(.None).start` is another number from then on, because a room that was closed has forgotten what it promised. To everybody else the next room of this program is somebody new. News that still wait are thrown away and every peer is forgotten, without a `Left`: whoever comes to the next room is told with `Came`, under another number.
- **`Hidden(true)`** says that this machine may be stopped. A page behind another tab goes on by the beat of a worker ([Hidden pages](#hidden-pages)), but a phone stops it whenever it likes.

### Why

```blood
/// Why somebody is not in a match, or not any more. The numbers travel in packets and in Steam's end reasons: never give one
/// a second meaning.
@derive(Copy, Eq, Show)
pub enum Why {
    Goodbye, Silent, Full, Closed, NotInvited, Removed, Banned, OtherGame, OlderGame, NewerGame, NoAnswer, NoSuchRoom, WayDown, NotProven, Elsewhere
    Limited, Busy, Differs
}

pub fn Why.number(w: Why) -> u8 {
    match w {
        .Goodbye => 0, .Silent => 1, .Full => 2, .Closed => 3, .NotInvited => 4, .Removed => 5, .Banned => 6, .OtherGame => 7, .OlderGame => 8
        .NewerGame => 9, .NoAnswer => 10, .NoSuchRoom => 11, .WayDown => 12, .NotProven => 13, .Elsewhere => 14, .Limited => 15, .Busy => 16, .Differs => 17
    }
}
/// A number that this version does not know is a goodbye.
pub fn Why.from(number: u8) -> Why {
    for w in [Why.Silent, .Full, .Closed, .NotInvited, .Removed, .Banned, .OtherGame, .OlderGame, .NewerGame, .NoAnswer, .NoSuchRoom, .WayDown, .NotProven, .Elsewhere, .Limited, .Busy, .Differs] {
        if w.number() == number { return w }
    }
    .Goodbye
}

/// The sentence for the one to whom it happens.
pub fn Why.told(w: Why) -> str {
    match w {
        .Goodbye => "They have left the match."
        .Silent => "The connection was lost."
        .Full => "This match is full."
        .Closed => "This match lets nobody in."
        .NotInvited => "This match is only for people who were invited."
        .Removed => "You were removed from this match."
        .Banned => "You cannot join this match."
        .OtherGame => "This is a match of another game."
        .OlderGame => "Your game is older than theirs. Update it, then join again."
        .NewerGame => "Their game is older than yours. They have to update it."
        .NoAnswer => "Nobody answered."
        .NoSuchRoom => "Nobody is in this match just now, or the code is wrong."
        .WayDown => "There is no connection just now."
        .NotProven => "Steam could not confirm who you are."
        .Elsewhere => "You joined from another place."
        .Limited => "Steam does not let this account join games yet."
        .Busy => "Too many people are at the door. Try again in a moment."
        .Differs => "The two games do not compute the same. Are both up to date?"
    }
}

```

The numbers travel in three places: in `BYE`, as Steam's end reason (1,000 + number), and in `NO` of the meeting server. Version 1 of all three knows 0 to 17.

### The service under it

`net/below.blood`. For whoever adds a way. A game and a room see none of it.

```blood
/// One line that a way holds to one other machine. The way counts its lines from 1 and gives no number twice.
@derive(Copy, Eq, Show)
pub struct Line { pub way: u8, pub id: u64 }

/// What a way tells.
@derive(Copy, Eq, Show)
pub enum Tiding {
    /// A line stands: both directions work, and `proof` knows who is at the other end.
    Open(Line)
    /// What came on it, 1 to `LINE` bytes, is in `into`.
    Packet(Line)
    /// It is gone. The way has forgotten it and makes a new one by itself if they still belong here.
    Shut(Line, Why)
    /// The way with this number did not get into the place of its last `dial`, or nobody was there. It has given that place up.
    Refused(u8, Why)
    /// See `News.Hidden`.
    Hidden(bool)
}

/// The largest thing on a line: a packet of a room and one byte in front.
pub const LINE: u64 = PACKET + 1

/// Who is at the other end of a line, as far as the way itself proves it.
pub struct Proof {
    /// "steam:..." or "key:..."; "": the way proves nothing.
    pub id: str = ""
    pub name: str = ""
    /// See `Who.owner`.
    pub owner: str = ""
}

/// One or more ways to other players, one above the other: a way answers for its own lines and places, and hands every call
/// down as well. Nothing in here waits. A way that fails says so in its door and stays quiet; those below it go on.
pub shareable service Ways default Ways.None {
    /// What `Net.open` got. `tag` is the game and its number, "floe 3": nobody else's matches are listed or joined.
    fn open(_tag: str, _sign: Sign) {}
    /// The place that this text means to this way or to one below, always written the same: "steam:...", "web:CODE" or an address. `.None`: it is no place.
    fn knows(_text: str) -> Option<str> { .None }
    /// Go to this place and get a line to everybody there; where the way is already, nothing happens. No line is closed for it. A way that can be in one place
    /// only (Steam) leaves its earlier one, the others stay there as well until `leave`. The answer is the number of the way that goes there; 0: none knows such a place.
    /// From then on until the next `open` the sign that this way has is that of another match.
    fn dial(_place: str) -> u8 { 0 }
    /// This machine does not belong to this place any more. The way leaves it, or stops trying to get in, and closes no line for that. Not there: nothing happens.
    fn leave(_place: str) {}
    fn wish() -> Option<str> { .None }
    /// Leaves every place, closes every line and says why.
    fn shut(_why: Why) {}
    /// At once or not at all, never later. `false`: it did not go out.
    fn send(_on: Line, _bytes: [u8]) -> bool { false }
    fn next(mut _into: Vec<u8>) -> Option<Tiding> { .None }
    /// This line has been quiet for too long. The way makes another one beside it, if it can.
    fn renew(_on: Line) {}
    /// Closes one line and tells the other side why. Nothing more is told of it.
    fn close(_on: Line, _why: Why) {}
    /// Who is at the other end. `.None`: who this player is, one answer for each way that knows.
    fn proof(_on: Option<Line>) -> Vec<Proof> { [] }
    /// The places that this machine is in, for the others: "steam:109775...", "web:ABCDEFGHJK". Never an address.
    fn places() -> Vec<str> { [] }
    fn doors() -> Vec<Door> { [] }
    fn invite(_friend: str) {}
    fn friends() -> Vec<Friend> { [] }
    fn rooms() -> Vec<Found> { [] }
}
/// No other player anywhere: what is under the lowest way.
pub layer Ways.None: Ways {}
```

A way promises besides:

- `Open(line)` comes once for a line, when both directions work and the other end is proven. `Shut` comes at most once and only after `Open`. Nothing comes after `Shut` or after our own `close`.
- A line stays with one start of one program. If the other side starts again, that is a new line.
- `renew` makes a second line beside the first. If the way is making one already, nothing happens. It never closes the old one for it: `net.Lines` does.
- **Whoever has a seat is never given up.** A way goes on trying to get a line to each id in `Sign.seated` that it can reach, also after `Left`. As long as it has none, at most 5 s lie between two tries. The match may stand still because of a router that starts again, and it has to go on when that is over.
- It makes a place of its own only when this machine holds the room, and it is in none and on its way into none. To any other place it goes only by `dial`.
- **From a `dial` that it takes until the next `open`, its sign is that of another match.** So it makes no place, writes nothing into the one that it is in, and asks no bans. After a `dial` of its own `net.Lines` calls `open` at once.
- One of its own things and one from below come in turn, so that a way that is flooded does not starve those under it. Write it once as `fn next_of(own_first: bool, ..)` with a flag that turns over in the desk.
- `wish`, `proof`, `places`, `doors`, `friends`, `rooms` give their own first, then those from below. So the doors stand in the order Steam, Link, Address.

### Many lines, one peer

```blood
/// The game and the number of its rules: two games meet only if both agree. In `main`: `net.Lines(net.game("floe", 3))`. A page keeps its own share of
/// this from one call to the next and hands in `kept.table.share()`.
pub fn game(name: str, rules: u32) -> Shared<Mutex<Table>>
/// All ways together, as one `Net`. It stands last in `provide`, over every way.
pub layer Lines(move table: Shared<Mutex<Table>>): Net needs { Ways, Shelf, std.sys.Clock, std.sys.Random }
fn Table.send(mut t: Table, to: Peer, bytes: [u8]) -> bool needs { Ways } {
    if bytes.is_empty() || bytes.len() > PACKET { return false }
    let packet = std.bytes.Bytes.with_capacity(bytes.len() + 1)
    packet.push_byte(PACKETS)
    packet.push_bytes(bytes)
    let out = false
    for k in t.lines { if k.peer == to.id && Ways.send(k.line, packet.view_of()) { out = true } }
    out
}
/// Steam's start may take a moment. So the ways are asked while nobody holds the table, and the room's other thread goes on with the rest.
fn next_of(table: view Shared<Mutex<Table>>, mut into: Vec<u8>) -> Option<News> needs { Ways, Shelf, std.sys.Clock, std.sys.Random } {
    for _ in 0..ROUND {
        let now = std.sys.Clock.now()
        let waiting = table.with_mutex { mut t => t.look_after(now) }
        if waiting is .Some(_) { return waiting }
        let .Some(tiding) = Ways.next(mut into) else { return .None }
        let news = table.with_mutex { mut t => t.take(tiding, mut into, now) }
        if news is .Some(_) { return news }
    }
    .None
}
```

`Lines` keeps no lock while it asks the ways for news, because Steam's start may take a moment. Two tidings can then be looked at in the wrong order. That does no harm: a tiding of a line that is not known is dropped, and a line that never greets is closed after 5 s.

**The first byte on a line.**

| Byte | What | Then |
|---|---|---|
| 0 | a packet of the room | 1 to 1,100 bytes, untouched |
| 1 | HELLO | see below, at most 602 bytes |
| 2 | BYE | one byte, the number of a `Why` |
| 16 to 31 | the way's own words | never handed up |

Anything else is dropped.

**HELLO.** Little-endian. Texts are one byte for the length and then UTF-8.

| At | Bytes | What |
|---|---|---|
| 0 | 1 | 1 |
| 1 | 1 | `GREETING` = 1, the version of this table |
| 2 | 1 | `mine`: the number of this greeting. It starts with 1 and goes up by one when anything after byte 3 changes. After 255 comes 1 |
| 3 | 1 | `yours`: the newest greeting of the other side that was taken; 0: none |
| 4 | 8 | `start`: the number that this program drew when it began, or after its last `shut`; never 0 |
| 12 | 4 | the number of the game's rules |
| 16 | 1 + up to 32 | the game's name |
| then | 1 + up to 64 | the player's name |
| then | 1, and up to 3 times 1 + up to 80 | ids that this program says are its own |
| then | 1, and up to 3 times 1 + up to 80 | where its match can be found; none while a `dial` is under way |

Too long, cut short, bytes left over, no UTF-8, `start` 0, another version: not a greeting, dropped. A name is cut to 32 characters by whoever reads it, and characters below 32 become spaces.

**Greeting.** When a line opens, HELLO goes out at once, then every 100 ms for 2 s, then once a second until it is confirmed. It is confirmed when a HELLO comes back with our number in `yours`, or when a packet of the room comes: nobody sends one before they took our greeting. A HELLO that tells something new, or that does not know our number yet, is answered with ours, at most every 100 ms. If name, ids or places change, the number goes up and it all begins again. A line on which nothing has gone out for 1 s gets a HELLO, so every line carries a word a second.

**What is checked**, in this order, when a greeting is taken. The first that fails ends the line with BYE and the reason. If this player is on the way there and nobody else at that place passes within 3 s, `Refused` tells the first of the reasons. So one wrong version in a lobby keeps nobody out.

1. The same game name. Otherwise `OtherGame` for both.
2. The same number of rules. The one with the smaller number hears `OlderGame`, the other one `NewerGame`. Each side finds out by itself.
3. Nobody in `Sign.banned`: not an id that the way proved, not an id in the greeting, and not the owner if Steam has named one by then. Otherwise `Banned`.

**A ban holds at once for whoever comes, and after 3 s for a line that stands.** Then `net.Lines` closes it with `Banned`. Until then the room tells them why: it says `NO` for two seconds and parts from them after that. An owner who becomes known later stands in `Who.owner`, and the room sends them out.

**Which lines belong together.** Two lines are the same peer if all of this holds: the greetings carry the same `start`; the id proven on the first stands in the second one's greeting; and the id proven on the second stands in the first one's greeting. If one of these is missing they are two peers. A `start` alone proves nothing: anybody who heard it could repeat it.

`Who.ids` holds only what a way has proven, `steam:` first. Ids from a greeting are used for the check above and against bans, and never shown to the room.

**`Came`** is told when a greeting of theirs was taken and ours was confirmed. From then on both sides take packets. It comes again after `Lost`, with the same peer.

**Everything goes out on every line.** `send` puts the packet on each line of the peer that is greeted. A line is left out only when its way says no. Nothing is chosen, nothing is switched, and a packet that comes twice goes to the room twice: the room knows what it has. Two PCs can have five lines: two over Steam, one through the meeting server, one over WebRTC, one over UDP. A page has at most three to anybody. The cost is small: a player sends about 2 KB/s to each other one on each line *(measured, room-moves)*.

**Silence.** A line's silence is counted in the steps of whoever counts: each call of `next` adds the time since the last call, but at most 100 ms. A program that stood still for a minute has therefore not heard a minute of silence.

| Silence | What happens |
|---|---|
| 3 s on a line | `Ways.renew(line)`, and again every 5 s as long as it stays silent |
| 3 s on every line of a peer, or all are shut | `Lost` |
| something is heard again | `Came` |
| 60 s on every line of a peer | all are closed, `Left(peer, .Silent)` |

When the new line is greeted, the old one is closed after 10 more seconds of silence. The room looks for a new host after 0.4 s by its own counting and does not wait for any of this.

**Goodbye.** `part` and `shut` say BYE three times at once on every line and then close it. Whoever takes a BYE closes every line to that peer, and tells `Left(peer, why)` if the room knows them. A way that tells `Shut(line, why)` is taken for the same. Only `Silent`, `WayDown` and `Busy` say nothing about the person: they end this one line. So a line that is dead or one too many is closed with `Silent`.

**Limits.** At most 16 lines that have not greeted yet, 5 s for each. The oldest goes for a new one, with `Busy`. At most 128 lines in all. Of one line 1,000 packets a second are taken, twice as many at once; the rest is dropped. A room sends 240 at most: three pieces of a world and a packet in each step.

### Where a match can be found

A match has at most one Steam lobby and one room of the meeting server. `net.Lines` keeps both in `places`, and it alone tells the ways where to be. So everybody in a match gets into both, as far as their program can, and any two that share a way have a line.

| What happens | What `net.Lines` does |
|---|---|
| This machine holds the room | It takes over what `Ways.places()` says, ten times a second: the ways make a lobby and a room by themselves |
| The machine that `Sign.host` names has had another place in its greeting for 3 s, and was heard within the last second | `Ways.dial` for it, `Ways.leave` for the old one of the same kind, and `Ways.open` with the sign that stands. Nobody else's greeting counts |
| `part(peer, .Goodbye)` goes to somebody whose greeting names one of these places, and this machine's sign has nobody else in it, or has not with the next `open` | It has left the match: `Ways.leave` for both |
| `dial` of a player | Two matches run side by side until the next `open`. Meanwhile the first two lines of this table wait |

**Why 3 s.** A host that goes to another match puts up its new sign at once and says goodbye to the old match up to half a second later. In between its greeting names the new places, and nobody shall follow it there.

```blood
/// Closes nothing: nobody in the present match notices it.
fn Table.dial(mut t: Table, text: str) -> bool needs { Ways } {
    let .Some(place) = Ways.knows(text) else { return false }
    if t.places.contains(place) { t.news.push(.Refused(.NoAnswer)); return true } // it is there already
    if t.tried.contains(place) { return true }
    for p in t.tried { Ways.leave(p) }
    t.asked = Ways.dial(place)
    t.tried = [place]
    true
}
/// The next `open` after a `dial` ends it: with a host who was not in the match before, it has led into theirs; with any other sign it has not.
fn Table.open(mut t: Table, sign: Sign) needs { Ways } { // STUB: here the bans are looked at again
    let led_in = if sign.host is .Some(h) { !t.sits(h) } else { false }
    t.sign = sign.clone()
    if !t.tried.is_empty() { if led_in { t.move_over() } else { t.go_back() } }
    t.quit_if_left()
    t.parted = false
    Ways.open(t.tag(), t.sign)
}
/// Whether they are in the match of the sign that stands.
fn Table.sits(t: Table, peer: Peer) -> bool {
    if t.sign.host is .Some(h) && h == peer { return true }
    for r in t.peers { if r.peer == peer { for id in r.who.ids { if t.sign.seated.contains(id) { return true } } } }
    false
}
fn Table.move_over(mut t: Table) needs { Ways } {
    for p in t.places { if !t.tried.contains(p) { Ways.leave(p) } }
    let (places, address): (Vec<str>, str) = ([], "")
    for p in t.tried { if p.starts_with("steam:") || p.starts_with("web:") { places.push(p.clone()) } else { address = p.clone() } }
    t.places = places
    t.address = address
    t.tried = []
}
/// `Ways.open` with the sign of this match has to come after it.
fn Table.go_back(mut t: Table) needs { Ways } {
    for p in t.tried { Ways.leave(p) }
    for p in t.places { let _ = Ways.dial(p) }
    t.tried = []
}
/// Whoever has said goodbye to people in the same place and has a sign with nobody else in it has left their match, without another one to go to.
fn Table.quit_if_left(mut t: Table) needs { Ways } {
    if !t.parted || t.sign.host is .Some(_) || t.sign.taken > 1 { return () }
    for p in t.places { Ways.leave(p) }
    t.places = []
    t.address = ""
    t.parted = false
}
```

Every `Refused` that the room hears comes with `go_back` and with `Ways.open` for the sign that stands. While a `dial` is under way:

- **This machine's greeting names no places.** Otherwise two who are on the way into the same match would lead each other to where they come from.
- **The greeting of everybody who does not sit in the present match counts.** Of what it names, each kind of place that was not tried yet is tried as well, but never one of the present match. The host may be a page although the invitation led into a lobby. The room knocks at the same people.
- **Nobody is asked whether this match has banned them.** Whoever was thrown out here may hold the other one. The room gives them no seat here all the same.

**Whoever belongs nowhere is let go.** A peer that has no seat, is not the host and names none of these places for 30 s gets BYE with `NotInvited`, and the room hears `Left(peer, .NotInvited)`. Not while a `dial` is under way. That is for people who were refused and stay at the line.

**Back after a crash.** While somebody else has a seat, `net.Lines` writes the time, the places, and the address if one led into this match, into `net-last` on the shelf: at every change, and once a minute. `shut`, leaving, and a match in which nobody else has a seat any more empty it. So a program that finds something there, at most 5 minutes old, was ended without a goodbye the last time, and its seat is still kept. Three seconds after the start it gives the first of them as a wish, and the next one if that refuses. It gives none if by then the ways had a wish of their own, the player has dialled or opened the door, or `Sign.seated` does not name this player: a server stays where it is.

### What is kept on a machine

```blood
/// A few small things that are still there when the program starts again. A game keeps its save here as well (`Room.sure`). `name` is lower-case letters
/// and "-". What begins with "net-" belongs to the library: "net-key", which proves who this player is, "net-ticket" for their last room on the meeting
/// server, "net-last", where their match can be found, and "net-secret" of the meeting server itself. `put` says `false` for more than 65,536 bytes.
pub shareable service Shelf {
    /// Empty if there is nothing.
    fn get(name: str) -> Vec<u8>;
    /// `false`: it could not be kept. The game goes on without.
    fn put(name: str, bytes: [u8]) -> bool;
}
/// Files in `folder`. In `main`: `net.Shelf.Folder(net.folder("floe"))`. The first program that opens a folder has it until it ends. A second one that runs
/// beside it finds nothing and keeps nothing, so that two games on one PC are two players.
pub layer Shelf.Folder(folder: str): Shelf needs { std.sys.Fs }
/// This player's own folder for a game. On Windows %LOCALAPPDATA%/GAME, on macOS ~/Library/Application Support/GAME, elsewhere
/// ~/.local/share/GAME. "" if the system names none: then nothing is kept.
pub fn folder(game: str) -> str needs { std.sys.Env }
/// Remembers until the program ends. For tests.
pub layer Shelf.Forget: Shelf
/// Random bytes. A machine without them ends the program: no key and no line would be safe there.
pub fn draw(n: u64) -> Vec<u8> needs { std.sys.Random }
/// `CODE` letters to read aloud and type: 23 letters without I, L and O, and the digits 2 to 9. 820 million million of them.
pub fn new_code() -> str needs { std.sys.Random }
pub const LETTERS: str = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
pub const CODE: u64 = 10
/// A code as people type it: lower case, spaces and "-" are fine. `.None`: not `CODE` letters of `LETTERS`.
pub fn code_in(typed: str) -> Option<str>
```

| Entry | Bytes | What |
|---|---|---|
| `net-key` | 32 | proves who this player is |
| `net-ticket` | 10 + 32 | the code of the match's room on the meeting server and the ticket for it, so that a page that was loaded again gets back in. After a `dial` the new one is written only once it has led in |
| `net-last` | text | `1767052800 steam:109775241000000001 web:ABCDEFGHJK`: when it was written, in seconds since 1970, and where the match can be found |
| `net-secret` | 32 | only of the meeting server |

A game takes any other name, and its own never begins with `net-`. Else its save would be written over once a minute, or its player would be a stranger everywhere after the next start.

Banned people are remembered by the game, by their `Player.id`. In a page the same two functions go to `localStorage`, and in a second tab to `sessionStorage` ([The page's JavaScript](#the-pages-javascript)).

A lock file, `in-use`, belongs to the first program that opens the folder (`std.sys.Fs.try_lock_path`; `LockFileEx` on Windows *(read: Blood's `std/sys`)*). A second one beside it is another player with a key for this one time. If the first one crashes, the system lets go of the lock.

### Keys

For ways where no Steam says who somebody is: the meeting server and plain UDP.

```blood
/// What a program shows of itself: 128 bytes that anybody may see and pass on. They prove nothing until a sealed packet
/// follows, which only the holder of `start` can make.
@derive(Copy)
pub struct Badge {
    /// Theirs tomorrow too. The public half of an Ed25519 key.
    pub key: [u8; 32]
    /// The public half of an X25519 key that was made when this program started.
    pub start: [u8; 32]
    /// `key` signs "blood-net badge 1" and `start`.
    pub sign: [u8; 64]
}
/// `.None`: not 128 bytes, or `key` has not signed `start`.
pub fn Badge.read(bytes: [u8]) -> Option<Badge>
/// "key:" and 64 hex letters: what stands in `Who.ids`.
pub fn Badge.id(b: Badge) -> str
/// Takes this player's key from the shelf ("net-key", 32 bytes), or makes one and keeps it there.
pub fn new_keys() -> Keys needs { Shelf, std.sys.Random }
/// Bytes that sealing adds: the count in front and the tag behind.
pub const SEAL: u64 = 24
/// How far behind the newest packet an older one may come. One further behind, or one that came before, is thrown away.
pub const LATE: u64 = 1_024
/// `.None`: their half is no key. Both ends come to the same two secrets, one for each direction.
pub fn Keys.seal(k: Keys, theirs: Badge) -> Option<Seal>
/// Count (8 bytes), sealed bytes, tag (16). `k` counts for all its lines together, so no count comes twice under one secret.
pub fn Keys.wrap(mut k: Keys, line: Seal, plain: [u8]) -> Vec<u8>
/// `false`: not theirs, damaged, or here before. Then `into` is left as it was.
pub fn Seal.unwrap(mut s: Seal, bytes: [u8], mut into: Vec<u8>) -> bool
```

- **What lasts:** an Ed25519 key. It stays on the PC or in the browser. Its public half is who the player is: `key:` and 64 hex letters.
- **What lives as long as the program:** an X25519 key. Its public half is signed by the lasting key over `blood-net badge 1` and the 32 bytes.
- **The secret of two programs:** X25519 of both, then HKDF-Extract with SHA-256. Salt: `blood-net seal 1`, then both public halves, the smaller one first. Then HMAC-SHA-256 with `up` and with `down`: two keys, one for each direction. The one with the smaller half sends with `up`.
- **A sealed packet:** a count of 8 bytes, ChaCha20-Poly1305 over the content with nonce 4 zero bytes and the count, a tag of 16 bytes. One count for all lines of one `Keys`, so it never comes twice under one key.
- **Repeats:** a window of 1,024 counts. Older ones and repeated ones do not open. No sum in this check may overflow: the count comes from a stranger. `count + LATE` would end the program for a count near 2^64.
- **Who stands behind it:** all of this is in `std.crypto` (`ed25519_*`, `x25519_*`, `hkdf_sha256_extract`, `hmac_sha256`, `chacha20_poly1305_*`). Nobody has audited it *(read: Blood's guide)*. It is for games among friends.

Each way calls `new_keys()` for itself. Both get the same lasting key and different keys for this start, so no two ways count under one secret.


## 2 Steam

SDK 1.61. Valve's functions are named here as `Interface.Function`: `Matchmaking.CreateLobby` is `SteamAPI_ISteamMatchmaking_CreateLobby`. Valve's numbers stand here for reading only. In the code they are always Valve's own names, `steam.valve.k_EResultOK`, `steam.valve.LobbyEnter.NUMBER`, `steam.valve.LobbyEnter.size(p)`: `b run records.main` compares those with Valve's headers, and nothing compares a number that somebody typed.

Nothing in this part has met the real Steam. What Valve's pages and headers say is marked as read. Delays without a mark behind them are assumed. The program in [The first real session](#the-first-real-session) replaces the first of them by measured ones.

### The pieces

| File | What | How far |
|---|---|---|
| `steam/valve/{functions,structs,consts}.blood` | Valve's declarations | done and checked by the lead, in the repository |
| `steam/valve/letters.blood` | fetches Valve's news and copies it | written in the stubs |
| `steam/client.blood` | the services `Client` and `Opener` | written in the stubs |
| `steam/real.blood` | `steam.Valve`: `Client` by Valve's functions | written in the stubs but for `interfaces` and `end`, whose order is in the next section |
| `steam/live.blood` | `steam.Live(app)`: the way for a player, and `steam.Own` | stub |
| `steam/serve.blood` | `steam.Serve(app, title)`: the way for a server | stub |
| `steam/session/` | the four calls that open and close a session | written in the stubs |
| `steam/first/` | the first real session | written in the stubs but for two functions |

```blood
/// What this program is to Steam: the game of somebody who is signed in, or a server that signs in by itself.
@derive(Copy, Eq, Show)
pub enum Role { Player, Server }
/// Why there is no session.
@derive(Copy, Eq, Show)
pub enum NoSteam {
    /// The program was started by hand, and nobody said that Steam shall be used.
    ByHand
    /// Valve's file is not beside the program.
    NoFile
    /// It is there, but lacks a function that this program was built for.
    WrongFile
    NotRunning
    /// Steam does not know this account as an owner, or runs with other rights than this program.
    Refused
    /// Steam itself is too old.
    TooOld
    /// Steam takes this program for another game.
    OtherGame
    /// It was there and is gone.
    Closed
}
/// What Steam tells. `Client.word` hands each out once. Numbers are Valve's; `call` is what the asking function gave back.
pub enum Word {
    /// `result` 1: the lobby is there.
    Created { call: u64, result: i32, lobby: u64 }
    /// `answer` 1: we are in. `call` 0: nobody here asked, it is a lobby of our own that Steam tells twice.
    Entered { call: u64, lobby: u64, answer: u32 }
    Listed { call: u64, count: u32 }
    /// Steam could not ask its servers.
    Failed { call: u64 }
    /// Somebody came into the lobby or is gone from it: ask `members` and `lobby_owner` again.
    Members { lobby: u64 }
    /// Steam put us out of the lobby.
    Kicked { lobby: u64 }
    /// An accepted invitation, or "Join Game" on a friend who is in a lobby.
    Invited { lobby: u64, by: u64 }
    /// "Join Game" on a friend who shows a text instead.
    JoinText { text: str }
    /// The game was started once more while it runs: read `launch_text` again.
    StartText
    /// A line has a new state. `ours`: this program called.
    Line { line: u32, who: u64, state: i32, reason: i32, ours: bool }
    /// How Valve's relay stands: 100 ready, below 0 trouble.
    Relay { state: i32 }
    Online
    Offline { result: i32 }
    /// The ticket may be sent now if `result` is 1.
    Ticket { ticket: u32, result: i32 }
    /// `answer` 0: they own the game or have borrowed it from `owner`. Comes again when that changes.
    Checked { who: u64, answer: i32, owner: u64 }
    /// The machine has slept.
    Woke
    /// Steam was closed or has crashed. Everything that it gave is void.
    Gone
    /// All else, by Valve's number.
    Other { number: i32 }
}
pub shareable service Client {
    /// Opens the one session. Never waits for a person, but may take a moment.
    fn start(role: Role, app: u32) -> Option<NoSteam>;
    fn stop();
    /// Opens nothing and may be asked at any time.
    fn is_running() -> bool;
    fn word() -> Option<Word>;
    /// What Steam started this program with, or started it with again.
    fn launch_text() -> str;

    /// A server is 0 until it is `Online`.
    fn me() -> u64;
    fn is_online() -> bool;
    /// Whose copy this is: this player, or who lent it to them.
    fn owner() -> u64;
    fn name(who: u64) -> str;
    fn friends() -> Vec<u64>;
    /// 0 is offline.
    fn friend_state(who: u64) -> i32;
    /// The lobby in which they play this same game, or 0.
    fn friend_lobby(who: u64) -> u64;
    /// What stands under "connect" in their status, or "".
    fn friend_text(who: u64) -> str;
    fn set_presence(key: str, value: str) -> bool;
    fn clear_presence();

    /// Whether Steam's window can open over the game. False in the first moments, too.
    fn overlay() -> bool;
    /// Lets this player pick whom to invite: into the lobby, or if that is 0, with the text.
    fn invite_window(lobby: u64, text: str);
    fn invite(who: u64, lobby: u64, text: str) -> bool;

    fn create_lobby(kind: i32, places: u32) -> u64;
    fn join_lobby(lobby: u64) -> u64;
    fn leave_lobby(lobby: u64);
    /// As far as this computer has heard, which may be later than their first call.
    fn members(lobby: u64) -> Vec<u64>;
    /// Whom Steam lets write the lobby's data now.
    fn lobby_owner(lobby: u64) -> u64;
    fn set_kind(lobby: u64, kind: i32) -> bool;
    fn set_places(lobby: u64, places: u32) -> bool;
    fn set_joinable(lobby: u64, joinable: bool) -> bool;
    fn set_data(lobby: u64, key: str, value: str) -> bool;
    /// "" also while it has not come yet.
    fn data(lobby: u64, key: str) -> str;
    /// Lobbies whose "tag" is `tag` and that have a free place, at most `most`.
    fn search(tag: str, reach: i32, most: u32) -> u64;
    fn found(i: u32) -> u64;

    /// 0: it could not even try.
    fn connect(who: u64) -> u32;
    /// 1: taken. 29: taken before.
    fn accept(line: u32) -> i32;
    /// Every line has to be closed by us once, also one that broke or never stood.
    fn close(line: u32, reason: i32, linger: bool);
    /// 1: it is on its way. `surely`: Steam repeats it until it has arrived.
    fn send(line: u32, bytes: [u8], surely: bool) -> i32;
    /// Bytes that Steam holds back because the line cannot take them yet.
    fn waiting(line: u32) -> u64;
    fn receive(mut into: Vec<u8>) -> Option<u32>;

    /// A ticket that only `whom` can check. 0: none. Send it when `Ticket` says so.
    fn make_ticket(whom: u64, mut ticket: Vec<u8>) -> u32;
    fn cancel_ticket(ticket: u32);
    /// 0: Steam looks at it, `Checked` follows.
    fn check_ticket(who: u64, ticket: [u8]) -> i32;
    fn end_check(who: u64);

    fn unlock(achievement: str) -> bool;
}
/// The two calls that open and close a session. `steam.session.Real` is the only layer of it, in a package of its own.
pub shareable service Opener {
    /// Valve's answer: 0 a session stands, 1 refused, 2 Steam does not run, 3 too old. -1: this program may not.
    fn open(role: Role) -> i32;
    fn close(role: Role);
}
```

`Word.Other` counts records that nobody here reads. A record that `steam.knows` and that comes as `Other` has another size than in our declarations: the first real session fails on it.

```blood
/// What a game wants of Steam besides other players. A build without Steam, such as the one for browsers, says `steam.Own.None`.
pub shareable service Own {
    /// Marks an achievement as reached; again is harmless. Only for what is settled: a guess of the room may still be taken back.
    fn unlock(achievement: str);
}
pub layer Own.None: Own
/// This player's Steam, from the start of the `provide` block to its end. It stands left of the window, so that Steam's own window can lie over the
/// game. No Steam, no relay, Steam closed in mid-match: the door says so and all else goes on.
pub layer Live(app: u32): net.Ways, Own needs { net.Ways, Client, std.sys.Clock }
/// "steam:DIGITS" for a lobby and "steam:DIGITS/WORD" for a server, by the kind of number that Steam gave it. Nothing else.
pub fn place_in(_text: str) -> Option<Place>
/// The place that a friend's text or a command line asks for: the word after the first "+connect_lobby", if it is all digits, or after the first "+join", if it
/// begins with "steam:" or "web:". Anybody can make a link that starts a friend's game with a text of their choice, so nothing else in it is ever looked at.
pub fn wish_in(_text: str) -> Option<str>
/// `title` is what Steam shows as the game's name. Whoever comes in needs the word at the end of the door's link, unless the sign lets everybody in, and a
/// ticket that Steam finds good.
pub layer Serve(app: u32, title: str): net.Ways needs { net.Ways, Client, std.sys.Clock, std.sys.Random }
```

### Starting and ending

`steam.Live` starts the session while the `provide` block of `main` is built, before there is a window: Steam's own window lies over the game only if the picture was made after that *(assumed, Valve's advice; the first match in a window shows it)*. In `Client.start`, in this order; the first thing that is not as it has to be ends it:

| | Call | If not |
|---|---|---|
| 1 | `LoadLibraryExA("steam_api64.dll", 0, 0x200)`: looks only beside the program | `NoFile` |
| 2 | `GetProcAddress` for the ten names that carry a version, `NAMES` in `real.blood` | `WrongFile` |
| 3 | for a player `SteamAPI_IsSteamRunning()`. It opens nothing *(read: steam-binding)* | `NotRunning` |
| 4 | `Opener.open(role)`, for a player `SteamAPI_InitFlat` | -1 `ByHand`, 1 `Refused`, 2 `NotRunning`, 3 `TooOld` |
| 5 | `SteamAPI_ManualDispatch_Init()`, `SteamAPI_GetHSteamPipe()`, for a server `SteamGameServer_GetHSteamPipe()` | |
| 6 | The accessors, for a player: `SteamAPI_SteamUtils_v010`, `SteamAPI_SteamNetworkingUtils_SteamAPI_v004`, `SteamAPI_SteamNetworkingSockets_SteamAPI_v012`, `SteamAPI_SteamMatchmaking_v009`, `SteamAPI_SteamFriends_v017`, `SteamAPI_SteamUser_v023`, `SteamAPI_SteamUserStats_v013`, `SteamAPI_SteamApps_v008`. For a server: `SteamAPI_SteamGameServerUtils_v010`, the same NetworkingUtils, `SteamAPI_SteamGameServerNetworkingSockets_SteamAPI_v012`, `SteamAPI_SteamGameServer_v015` | one gives nothing: `WrongFile` |
| 7 | `Utils.GetAppID()` is the game's number | `OtherGame` |
| 8 | `NetworkingUtils.SetGlobalConfigValueInt32` for `SendRateMin` and `SendRateMax`, both 524,288 | |
| 9 | `NetworkingUtils.InitRelayNetworkAccess()` | |
| 10 | `NetworkingSockets.CreateListenSocketP2P(0, 0, none)`, `NetworkingSockets.CreatePollGroup()` | 0: `Refused` |

From step 5 on a "no" also closes the session again with `Opener.close`.

- Without step 1 and 2 the program ends at the first call: exception 0xc06d007e, exit code 101 *(measured: steam-binding)*.
- `SteamAPI_InitFlat` says no if Steam does not run, if it does not know the game's number, if Steam runs under other rights than the game, or if the account does not own the game *(read: steam-map)*. The number is known when Steam itself starts the game, or from a file `steam_appid.txt` in the working folder. That file never goes to players.
- How long step 4 takes is open. So it never runs while the desk is locked: `starting` is set, everybody else is answered as without Steam, and `started` puts the result in.
- `SteamAPI_RestartAppIfNecessary` is not used.

**News.** Each `Desk.next` first empties `Client.word`, then `Client.receive`. So Steam is asked 60 times a second, by whichever thread turns the room; Valve wants more than 10 *(read: steam-map)*. No C code calls into Blood: `ManualDispatch_RunFrame`, `GetNextCallback`, copy, `FreeLastCallback`, and `GetAPICallResult` for the answers to our own calls.

**Ending.** `shut` does 1 to 5, the end of the `provide` block all of them:

1. If nobody else is in the lobby: `Matchmaking.SetLobbyJoinable(lobby, false)`. If others are in it, the match goes on and its door stays open.
2. Every line: `NetworkingSockets.CloseConnection(line, 1000 + why.number(), "", true)`. `net.Lines` has said BYE three times before.
3. `Friends.ClearRichPresence()`.
4. `Matchmaking.LeaveLobby` for the lobby and for every stray.
5. `User.CancelAuthTicket` for each ticket we gave, `User.EndAuthSession` for each we checked.
6. 100 ms of sleep, the only one in all ways, so that the goodbyes leave this PC.
7. `Client.stop()`: messages that nobody read go back with `Release`, then `CloseListenSocket`, `DestroyPollGroup`, `Opener.close`.

After `stop` no function of Valve's is called. A game of an earlier project crashed at closing because one was *(theirs: steam-own)*.

### A PC without Steam

Nothing pops up and nothing is asked. The game plays, the other ways work, and the door says why.

| `NoSteam` | Sentence at the door | Looked at again |
|---|---|---|
| `ByHand` | Start the game from Steam to play with friends there. | no |
| `NoFile` | This copy of the game came without Steam. | no |
| `WrongFile` | The file steam_api64.dll beside the game is of another version. | no |
| `NotRunning` | Steam is not running. Start it and it will be found. | every 5 s |
| `Refused` | Steam does not open this game for this account. | no |
| `TooOld` | Steam is too old for this game. Let it update, then start the game again. | no |
| `OtherGame` | Steam takes this for another game. | no |
| `Closed` | Steam was closed. The match goes on without it. | every 5 s |

"Looked at again" is `Client.is_running()`, which opens nothing. If it says yes, a whole new start follows.

### The door

The first line that fits is the door. `open` is true only in the last three.

| State | Sentence |
|---|---|
| no session | the one above |
| the session is being opened, or the relay is not ready for the first 30 s | Steam is getting ready. |
| the relay is still not ready | Steam's network cannot be reached. The game keeps trying. |
| Steam is not signed in | Steam is offline. Nobody new can join over it until it is back. |
| no sign yet, or `guests` is `Nobody` | Nobody can join just now. |
| Steam refused to make the lobby with result 25 or 84 | Steam wants a short break. The game tries again. |
| it refused with 15 | Steam does not let this account open a match yet. |
| no lobby yet, or its data is not written yet | Steam is opening the match. |
| `taken` is not below `seats` | The match is full. |
| `Invited` | Whoever you invite can join. |
| `Friends` | Friends can join. |
| `Everybody` | Everybody can join. |

If Steam's window cannot open, the last three go on with: " Steam's window is off. Invite from the list in the game."

`open` means that a friend who presses the button now gets in. `link` is `steam:LOBBY`, in a server's match `steam:SERVER/WORD`, and "" before there is one.

### Waiting for the relay

All lines go over Valve's network. News `SteamRelayNetworkStatus_t` (1281) tells its state: 100 is ready, 1 to 3 on the way, below 0 trouble. It takes a few seconds *(read)*; 1 s in a game and 4 to 6 s in a probe *(theirs: steam-map)*. The lobby is made meanwhile. Calls wait until the relay is ready.

Whose address may be seen by whom is the players' own setting in Steam. We leave it as it is *(read: `P2P_Transport_ICE_Enable` -1)*.

### Making a lobby

The lobby is the door of a match, never the match. A lobby that is gone, or Steam that is gone, ends no line and no match.

A machine makes one if it holds the room (`Sign.host` is `.None`), `guests` is not `Nobody`, it is in no lobby and on its way into none, an `open` has come since the last `dial`, and Steam is signed in.

1. `Matchmaking.CreateLobby(kind, places)`. `Invited` is private (0), `Friends` friends only (1), `Everybody` public (2). When the sign changes later: `SetLobbyType`, and `SetLobbyJoinable(false)` as long as `guests` is `Nobody`: then nobody gets in, invited or not *(read)*.
2. Two answers come, in either order: `LobbyCreated_t` (513, `result` 1) as the answer to the call, `LobbyEnter_t` (504, `answer` 1) by itself. 0.2 s.
3. `SetLobbyData` four times, then the status. A new lobby is joinable by itself *(read)*.

| What goes wrong | Then |
|---|---|
| result 2, 3, 16 or another | again after 1, 2, 4, 8 and then every 15 s |
| result 25, 84 (too many), 15 (this account may not) | again after 60 s; the door says so |
| no answer for 10 s | asked again; if the first one still comes, it is a stray |
| `shut`, `leave`, `dial` or `Nobody` while the answer is on its way | it is a stray |

**Strays.** A lobby that lets us in although nobody wants it any more is left at once. Steam has no way to take a request back *(read: steam-others)*. A player may be in one normal lobby at a time *(read: steam-map)*, so the own one is left before another is joined.

**The match is held by somebody without Steam**, a page for example. Then its Steam players make no lobby. They call each other by the ids in `Sign.seated`, and new friends come in over the text in the status, `+join web:CODE`.

**Private is not locked.** With an old game number such as 480 anybody who knows the number of a private lobby gets in *(read: steam-facts)*. That is as good as a code of 64 bits. Who plays is decided by the room.

### Lobby data and places

| Key | Value |
|---|---|
| `tag` | the game and its rules, `floe 3` |
| `seats` | digits |
| `taken` | digits |
| `name` | `Sign.name` |

Only the member whom Steam calls the owner of the lobby may write *(read)*. Every machine has the same sign, so each one looks whether it is the owner now and then writes what differs from what it last wrote, each thing at most once a second. Which of them Steam picks makes no difference. `Matchmaking.GetLobbyOwner` is asked after every `LobbyChatUpdate_t` (506) and after entering, because Steam does not tell of a new owner in every case *(read: steam-facts)*.

**Places** (`SetLobbyMemberLimit`) = members in the lobby now + (`seats` - `taken`) + people in `seated` with a `steam:` id who are not in the lobby. At most 250. So browsers and people by address take places away, whoever lost the connection finds one, and in a full match Steam itself says "full" to the next one.

> Four seats. Ann alone: 1 + 3 = 4. Ben comes over Steam: 2 + 2 = 4. A browser comes: 2 + 1 = 3. Ben's PC crashes and his seat waits: 1 + 1 + 1 = 3.

Nobody waits for a lobby's data to come in: others have seen it empty for a while *(theirs: steam-facts)*. The greeting on the line decides about game and version. The data is for the search.

### Inviting

`Net.invite("")`, for Steam's own window:

- `Utils.IsOverlayEnabled()` is false in the first moments *(read)*. It is asked for up to 3 s.
- In a lobby: `Friends.ActivateGameOverlayInviteDialog(lobby)`. In a server's match or in one that has only a link: `Friends.ActivateGameOverlayInviteDialogConnectString(text)` with the text of the status.
- No lobby yet: the wish is kept for 10 s and carried out when it stands.
- Still no window after 3 s: nothing happens and the door says it. Steam's window may also stay away without a word if Steam did not start the game *(theirs: steam-others)*. So the game always offers its own list too.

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

*(read: steam-facts 7, steam-map)*. `Client.launch_text()` gives both command lines with a space between the first time, later only Steam's.

- `wish_in` splits at spaces. `+connect_lobby 109775241000000001` becomes `steam:109775241000000001`, `+join web:ABCDEFGHJK` becomes `web:ABCDEFGHJK`. The first that fits counts. **Anybody can make a link that starts a friend's game with any text** *(read)*. So nothing else in it is looked at, and an address never comes out of it.
- The same wish within 5 s is dropped: Steam may tell of one click in two ways. The lobby in which this machine is already is no wish.
- **A wish from the start waits for Steam.** `dial` keeps it until the session stands, Steam is signed in and the relay is ready, all within its 35 s. In an earlier project the invitation that had started the game was lost here *(theirs: steam-own)*.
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
| 4 full | `Full` |
| 6 banned | `Banned` |
| 7 and 9 an account with limits | `Limited` |
| 5 trouble, another one, or nothing for 10 s | once more after 2 s, then `NoAnswer` |
| 15 too often | once more after 5 s, then `Busy` |

3. `GetNumLobbyMembers`, `GetLobbyMemberByIndex`. **Nobody else is in it: leave, `NoSuchRoom`, at once.** Steam sometimes lets somebody in just as the last one leaves *(read)*, and two players who accept each other's invitation in the same moment both leave their own lobby.
4. Call everybody in it.
5. The first line that stands is told as `Open`. The greeting decides about game, version and bans, the room about a seat.
6. All calls were answered with a reason of ours: `Refused` with the first of them. No line after 35 s: leave, `Refused(.NoAnswer)`. The first connection of a pair has taken up to half a minute in real play *(theirs: steam-own)*.

**Back again.** After a refusal `net.Lines` dials the old lobby once more. Answer 2 means that nobody else was in it. Then whoever holds the room makes a new one.

`leave("steam:LOBBY")`: `LeaveLobby`, and nobody is called any more only because they are in it. If the answer to `JoinLobby` is still on its way, it becomes a stray.

`dial("steam:SERVER/WORD")` begins with 4: it calls the server, says the word and sends a ticket ([A server](#a-server-with-tickets)). If a line to it stands already, nothing happens.

### Who has a line to whom, and by what proof

There is no difference between host and guest, or between two guests. On each machine:

> **Wanted** = the members of our lobby, and everybody in `Sign.seated` with a `steam:` id. Without this player, without anybody in `Sign.banned`, and only people (kind 1 of a Steam number, `(id >> 52) & 15`).

- **Calling.** `NetworkingSockets.ConnectP2P(identity of the other, 0, 0, none)`, then `SetConnectionPollGroup`. Whoever comes into a lobby calls everybody in it at once. Everybody else who is wanted and has no line is called after 3 s if they have not called by then.
- **Answering.** An incoming call is news 1221 with state 1 for a line that we did not make. Steam has proven who calls: the line is encrypted and the id on it is signed by Steam *(read: steam-map)*. Wanted: `AcceptConnection` (1 is taken, 29 is taken before, all else is closed), then `SetConnectionPollGroup`. In `banned`: closed at once with `Banned`. Neither: they have 5 s, because the news that they are in the lobby may come later than their call (up to 2.5 s); then closed with `NotInvited`. At most 16 wait like this; for one more, the one that has waited the longest goes, with `Busy`. Whoever is wanted never waits.
- Valve wants an answer "within a second or two" *(read)*. A game that is loading still answers, because the room's second thread asks the ways.
- **Again.** A line that breaks or never came to stand is called again by both, 1, 2, 4 and then always 5 s after the last try has ended. For people with a seat as long as they have it, for others until 35 s are over. One try ends after 10 s by itself *(read: Steam's `TimeoutInitial`)*; we end it after 11.
- **Two lines at most.** If both call at the same moment, both lines stand and both carry everything. When a third comes from the same person, the one that has been quiet the longest is closed with `Silent`. So a player who starts again gets in at once, and nobody else can do that to them: their id is proven.
- Never a line to oneself: it brought the Steam client down twice *(theirs: steam-map)*.

What news 1221 means for a line:

| State | What we do |
|---|---|
| 1 connecting, 2 finding a route | wait, or answer as above |
| 3 connected | `Open(line)` |
| 4 closed by them, 5 broken | `CloseConnection(line, 0, "", false)`, then `Shut(line, why)` if it was told before |

Every line is closed by us exactly once, also one that never stood. Steam keeps it for ever otherwise *(read: steam-map)*. News about a line that we closed is ignored. The reason: 1,000 to 1,255 is `Why.from(reason - 1000)`; 4001 and 5003 are `Silent`; all others `WayDown`.

### In front of a line

`NetworkingSockets.SendMessageToConnection(line, bytes, n, 5, number)`: unreliable, no delay. **Before that `GetConnectionRealTimeStatus`: if more than 8,800 bytes wait, the packet is left out** and `send` says `false`. Also for every answer but 1 (25 is "too much waits", 3 and 11 "no line").

Why: Valve's flag promises that a packet which cannot leave soon is dropped. In Valve's open library that part is missing, and such packets waited up to 2.1 s *(measured: steam-binding)*. Whether Steam's own file does the same is open. 8,800 bytes are two steps of the most that a room sends to one player: three pieces of a world and a packet, 4,404 bytes. At our 524,288 bytes a second they are gone in 17 ms. Valve's rate stays between its lowest and highest value and does not feel its way *(read)*, so both are set alike.

This rule stands above the seam, in `Desk.send`, so that a test reaches it. No lanes and no `SendMessages`: that function takes other parameters since SDK 1.65 under the same name *(measured: steam-binding)*.

Coming in: `ReceiveMessagesOnPollGroup(group, 64 at a time)`. Each message is copied and given back at once with `Release`. More than 1,101 bytes that are not a ticket are dropped.

**The way's own words on a line**, always sent surely (flag 8):

| First byte | What | From whom |
|---|---|---|
| 16 | a ticket, please | whoever holds the room, or a server |
| 17 | a ticket, up to 4,096 bytes | the one who was asked; to a server without being asked |
| 18 | the 10 letters of a server's word | whoever calls a server |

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

Steam's lobby lives as long as one member is in it *(read)*, and Steam picks another owner. That is nobody's cue for anything: who holds the room is decided among the machines by the room. Each machine asks `GetLobbyOwner` again after 506, and whoever is the owner now writes data, kind and places. Nobody makes a new lobby while they are in one.

If the last Steam player leaves, the lobby is gone. If the room's holder is on Steam, in no lobby, and the sign lets guests in, they make a new one.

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

### Kick and ban

Steam has no call that puts somebody out of a lobby *(read)*.

- **Kick**: the room tells them, and their screen says "You were removed from this match." Their program leaves the lobby. Two seconds later the machine that holds the room calls `part(peer, .Removed)`, and what is left of the line ends with 1005. They may come back.
- **Ban**: the room puts their ids into `Sign.banned`, so every machine has them. From then on each machine refuses their calls with 1006 and never calls them. Lines that stand end 3 s later, after the room has told them. They may still sit in the lobby. That gives them nothing: no line, and `places` counts them.
- **A borrowed copy.** Steam lets friends and family play on somebody else's copy. A ban must also hold for whoever comes back with another account and the same copy. So the machine that holds the room asks every newcomer on Steam for a ticket (16). They answer with `User.GetAuthSessionTicket(room for 4,096 bytes, the asker's identity)` as soon as news `GetAuthSessionTicketResponse_t` (163) says that it may be used (0.3 s). The asker calls `User.BeginAuthSession(ticket, who)`; 0 means that Steam looks at it. News `ValidateAuthTicketResponse_t` (143) then tells an answer and whose copy it is, sometimes much later *(read)*. If that is somebody else, `Who.owner` becomes `steam:OWNER`. A ban remembers both: the player's ids and the owner's.
- The owner is known only after that answer. Until then a banned owner's borrower may be inside for a moment. The room asks `who` once a second, finds the owner there and sends them out.

| Answer in 143 | In a match among players | On a server |
|---|---|---|
| 0 good | the owner is noted | the same |
| 2 no licence, 3 banned by Valve, 4 plays elsewhere, 8 not valid, 9 banned by the publisher, 10 made for somebody else | the line ends, `NotProven` | the same |
| 1 not connected, 5 no answer from Valve, 6 taken back, 7 used before | asked again after 10 s, three times, then they stay without an owner | the same |

Answers of `BeginAuthSession` other than 0 and 2 (asked before) count as "not valid". When the line ends: `EndAuthSession` here, `CancelAuthTicket` there. A match among friends goes on while Steam cannot answer.

### Open matches and quick match

`Everybody` makes the lobby public. The search, on every machine that asks:

1. `Matchmaking.AddRequestLobbyListStringFilter("tag", tag, equal)`, `AddRequestLobbyListFilterSlotsAvailable(1)`, `AddRequestLobbyListDistanceFilter(reach)`, `AddRequestLobbyListResultCountFilter(50)`. Steam forgets them after each search *(read)*.
2. `RequestLobbyList()`. The answer `LobbyMatchList_t` (510) has only the count. 0.3 to 5 s, at most 20 s; never a full lobby *(read)*.
3. `GetLobbyByIndex(i)`, `GetLobbyData` for the four keys. **`tag` is compared once more**: game 480 is shared with some 100,000 strangers *(read: steam-map)*. `seats` and `taken` are 1 to 3 digits, 1 to 250, `taken` below `seats`; else the lobby is left out.

One search at a time. `Net.rooms()` starts one every 5 s while somebody has asked within the last 5 s, over the whole world (3), and gives what the last one found, nearest first.

**Quick match** is `Sign.seek`. Nobody waits in a menu: the player's own public match runs at once, with bots.

- While `taken` is 1, a search every 5 s. The first two near (1), the next two far (2), then everywhere (3).
- The best is the match with the most people. Ours is worth one. A match with 2 or more is taken. **Of two matches with one person each, the one with the larger lobby number moves**, so that they do not change places for ever.
- "Moves" is a wish, `steam:LOBBY`. The room dials it like an invitation.
- A lobby that refused is left out for 60 s. The list may be some seconds old, so this is normal *(read)*.
- When somebody comes in, or `seek` is off, the search ends.

### A server with tickets

`steam.Serve(app, title)` signs in as a game server of its own, without an account.

1. `Opener.open(.Server)` is `SteamInternal_GameServer_Init_V2(0, 0, 65535, 2, "1.0.0.0", names, text)`: no port for Valve's server list, and people are checked by ticket. Then steps 5 to 10 of [Starting](#starting-and-ending). Before it Valve's library has to know the number of the game *(read: Valve's page on servers)*. With `--steam` the parent starts every room with `SteamAppId` and `SteamGameId` around it, both the number of the game: `house.keep(plan, app: 480)`. No file, so none goes along by mistake.
2. `GameServer.SetProduct` and `SetGameDescription` with `title`, `SetDedicatedServer(true)`, then `LogOnAnonymous()`. These three must come before it *(read: Valve's header)*.
3. 101: the server has a number (`GameServer.GetSteamID`) and the door opens with the link `steam:NUMBER/WORD`. 102 and 103 as for a player. The word is a code from `net.new_code`, drawn at the start.

The server's list in Steam's own window is not used: nothing in the plan needs it. Without `--steam` the door says "This server was started without --steam."

**Who gets in.** Anybody may call. The line is accepted, and within 5 s must bring the word (18) and a ticket (17). `Open` is told only when the word is right and `GameServer.BeginAuthSession` has said 0. The word is not needed if `guests` is `Everybody` or if they are in `seated`. Wrong or no word: `NotInvited`. No good ticket: `NotProven`. At most 32 wait at once; for one more, the one that has waited the longest goes, with `Busy`: nobody can hold all the places, and whoever has a good word is through in a moment. The answer 143 may still end the line later, as in the table above.

**Guests of one server** have no lobby. They find each other through `Sign.seated` and call each other directly. Of two, the one with the smaller number calls at once, the other after 3 s.

A server needs Steam's own library on its PC. Where Steam is not installed, Valve gives it out as "Steamworks SDK Redist" *(assumed)*.

### Achievements

`steam.Own.unlock(name)`: `UserStats.SetAchievement(name)`, then `UserStats.StoreStats()`. Once per name and start. If Steam says no, because it does not have this player's list yet, again every 5 s, twelve times. The names are made on Valve's site; game 480 has `ACH_WIN_ONE_GAME`. The game calls it only for what the room calls settled, never for a guess. In a page and in a build without Steam `steam.Own.None` stands there and does nothing.

### The first real session

Only a person can do this. Valve does not want automated accounts *(read: steam-facts)*, and friends see that "Spacewar" is played.

1. From Valve's SDK 1.61, `redistributable_bin\win64\steam_api64.dll` goes into the folder `out` of the repository. It is nobody else's to give away.
2. Steam runs, signed in, best with a second account.
3. The one command: `tools\steam\first.cmd`

It ends with "Put steam_api64.dll from Valve's SDK 1.61 into the folder out, then start this again." if the file is missing. Else it builds `steam.first`, writes `out\steam_appid.txt` with `480`, starts `out\steam-first.exe --steam` in that folder and takes the text file away again. The program asks, and goes on only after a typed `yes`:

```
This opens a real session with Steam, under the account that is signed in. Its friends see that it plays.
Type yes and Enter to go on. Anything else goes on without Steam.
yes
A session         open after 412 ms, for Ann
The relay         ready after 1893 ms
20 lobbies        the slowest after 388 ms, all of them left again
                  "you are in" came before "it is there" 20 times
                  its data could be read at once 20 times
What Steam said   131 messages, numbers that nobody here knows: [304, 1222]
PASSED. Twice in a row counts: please start it once more.
```

The numbers are examples. It makes 20 friends-only lobbies one after the other, writes the four keys into each, reads them back, leaves each, and ends. It invites and calls nobody, joins nothing, changes no status and unlocks nothing.

It fails with "NOT PASSED: ..." and exit code 1 if the relay is not ready after 30 s, a lobby takes more than 5 s, a key comes back different, or a record that we read has another size than declared.

What it prints replaces the assumed values in `pretend.Habits`. **What the real Steam does differently goes into the stand-in first, then into the code.** Then come two people in two homes. **`tools\steam\first.cmd floe.exe`** starts the game after the same `yes`: it runs `steam-first.exe --steam --start floe.exe`, which starts the game with the names around it that Steam gives a game (`SteamAppId`, `SteamGameId`, `SteamClientLaunch`), because the game itself has no terminal to ask at. Ten minutes over Steam, twice; then an accepted invitation, "Join Game", the host leaving, Steam closed in mid-match. Last, a server: `out\floe-server.exe --rooms 1 --steam` in a terminal, then `yes`. It prints `room 1  Steam: steam:NUMBER/CODE`, and with this link one of the two gets in.

### No test and no agent opens Steam

```blood
shareable extern service Door {
    /// Fills in up to 1,024 letters of why not, in English.
    fn init_flat(@ptr mut err_msg: [u8]) -> i32 = "SteamAPI_InitFlat"
    fn shutdown() = "SteamAPI_Shutdown"
    /// `ip` 0: every address. `query_port` 65535: no list of servers, so no socket for it. `server_mode` 2: people are checked by their tickets.
    fn game_server_init_v2(ip: u32, game_port: u16, query_port: u16, server_mode: i32, version_string: std.ffi.CStr, @ptr interface_versions: [u8], @ptr mut err_msg: [u8]) -> i32 = "SteamInternal_GameServer_Init_V2"
    fn steam_game_server_shutdown() = "SteamGameServer_Shutdown"
}
/// That this program may open a session. Only `leave` and `leave_in` in this file can say so.
pub struct Leave
/// Whether somebody wants Steam here: Steam itself started the program, or a person at a terminal asked for it and says so once more.
pub fn leave() -> Leave needs { std.sys.Env, std.sys.Stdio } {
    let by_steam = std.sys.Env.var_non_empty("SteamGameId") is .Some(_) && std.sys.Env.var_non_empty("SteamClientLaunch") is .Some(_)
    Leave { given: by_steam || (is_asked() && says_yes("This opens a real session with Steam, under the account that is signed in. Its friends see that it plays.")) }
}
/// The same for a server, which has to start again without anybody there. A person says yes once, and that lies in "FOLDER/steam-yes" from then on.
pub fn leave_in(folder: str) -> Leave needs { std.sys.Env, std.sys.Fs, std.sys.Stdio } {
    if !is_asked() { return Leave { given: false } }
    let kept: Option<std.bytes.Bytes> = try std.sys.Fs.read_regular_bounded("$folder/steam-yes", 64)
    if kept is .Some(_) { return Leave { given: true } }
    let given = says_yes("This server opens a real session with Steam, without an account, now and at every later start with --steam.")
    if given { let _ = try std.sys.Fs.write_atomic("$folder/steam-yes", std.bytes.of_str("yes")) }
    Leave { given }
}
/// In `main`: `provide { steam.session.Real(steam.session.leave()), steam.Valve, steam.Live(480), .. }`.
pub layer Real(leave: Leave): steam.Opener needs { Door }
```

1. **One small package has the four calls.** `steam.session` holds `SteamAPI_InitFlat`, `SteamAPI_Shutdown`, `SteamInternal_GameServer_Init_V2` and `SteamGameServer_Shutdown`, and nothing else. The symbols that `steam/package.blood` allows leave them out *(compared: all 480 names that `steam` uses are allowed, none of these four)*. Blood refuses a build in which a package names a symbol that it does not allow *(read: `native_link.blood`)*. `blood check` does not look *(tried)*. No test on the stand-in can see a mistake in these four. So they and what they take are called as Valve calls them, each on one line, and `b run records.main` compares them with Valve's headers. The names in `NAMES` and `interfaces()` as well.
2. **Only programs name that package**, `steam.first`, `floe.pc` and `floe.house`, and they hold no tests. A package that does not list it among its `deps` cannot name it *(tried: `undeclared_dep`)*. The test "only programs can open Steam" reads all manifests and sources.
3. **The program asks for leave.** `Real` opens only with a `Leave`, and only `leave()` and `leave_in()` can make one *(tried: `privacy_violation`)*. It is given if Steam itself started the program (`SteamGameId` and `SteamClientLaunch` are set *(assumed)*), or if the command line has `--steam`, input and output are a terminal, and somebody types `yes`. An agent and a test have no terminal. Nothing in this repository ever types it. A server has to start again without anybody there: `leave_in(folder)` asks once and keeps the answer in the server's own folder, in the file `steam-yes`. No script and no test makes that file.
4. **Tests replace the whole `Client`.** `pretend.Steam` does not know `Opener`.
5. Valve's file is not in the repository, so there is nothing to open Steam with in a fresh copy.

### Building without Valve's files

The programs link against `steam/session/vendor/steam_api64.lib`. It is no file of Valve's: `tools/setup.ps1` makes it from `tools/steam/steam_api64.def`, a list of the names that we declare, with `zig dlltool -m i386:x86-64 -d steam_api64.def -l steam_api64.lib`. `tools/steam/gen.ts` writes the list: `LIBRARY "steam_api64.dll"`, `EXPORTS`, then one name in a line. With `/DELAYLOAD:steam_api64.dll` the program starts without Valve's file *(measured by the lead: 480 names at the first try; without the file `LoadLibraryExA` says so, and with a file of our own beside the program both calls arrived)*. That switch exists for Windows only; elsewhere a build with Steam has to bring Valve's file along *(read)*.


## 3 The stand-in for Steam

`pretend.Steam(valve, me)` replaces `steam.Valve` and nothing else. Everything above it, `steam.Live` and `steam.Serve`, is the code that players run. One `Valve` holds all accounts, lobbies and lines of a test; each program in the test has its own `Steam` over it.

**Time is made up.** A `Town` runs the programs of a test in turns, one turn each every 16.67 ms of its own clock, and nothing sleeps. So a test of a minute takes a moment, and a run is the same every time.

```blood
/// `count` programs, numbered from 1.
pub fn Town.new(count: u64) -> Town
/// The test calls it after the `fork` in which `who` runs, and waits until `who` stands before their first turn.
pub fn Town.enter(t: Town, who: u64)
/// The next `Town.turn` of `who` is `false`.
pub fn Town.close(t: Town, who: u64)
/// Lets everybody play for so long: one turn each every 16.67 ms.
pub fn Town.wait(t: Town, ms: u64)
/// The whole computer of `who` stands still for so long, as when it sleeps. The others play on.
pub fn Town.sleep(t: Town, who: u64, ms: u64)
/// A program calls it once for each picture. `false`: it shall end.
pub fn Town.turn(t: Town, who: u64) -> bool
/// The town's clock, for the programs in it.
pub layer Clock(move time: Shared<Mutex<Time>>): std.sys.Clock
/// Chance that is the same in every run: each program gets another `seed`.
pub layer Dice(seed: u64): std.sys.Random

/// What the test tells it to do.
pub enum Do {
    Open(net.Sign)
    Dial(str)
    /// Takes the oldest wish and dials it.
    Follow
    Shut(net.Why)
    Part(str, net.Why)
    Invite(str)
    /// For so many turns it is busy, and only its second thread asks for news.
    Busy(u64)
}
/// What one program has seen. Others go by their names.
pub struct Diary {
    pub todo: Vec<Do> = []
    /// "Ben came", "Ben lost", "Ben left: Goodbye", "refused: Full", "hidden", "shown", one after the other.
    pub news: Vec<str> = []
    /// By name: the packets that came, without the doubles, and the longest time in which none came, in milliseconds.
    pub got: Map<str, u64> = Map.new()
    pub gap: Map<str, u64> = Map.new()
    pub who: Vec<net.Who> = []
    pub doors: Vec<net.Door> = [], pub friends: Vec<net.Friend> = [], pub rooms: Vec<net.Found> = [], pub wishes: Vec<str> = []
}
/// Runs until the town closes it, then says goodbye.
pub fn talk(town: Town, who: u64, diary: view Shared<Mutex<Diary>>) needs { net.Net }

/// It stands right under `net.Lines`, which then writes `id` into its greeting. What the lines below it prove stays true.
pub layer Claims(id: str): net.Ways needs { net.Ways } {
    fn open(tag: str, sign: net.Sign) { net.Ways.open(tag, sign) }
    fn knows(text: str) -> Option<str> { net.Ways.knows(text) }
    fn dial(place: str) -> u8 { net.Ways.dial(place) }
    fn leave(place: str) { net.Ways.leave(place) }
    fn wish() -> Option<str> { net.Ways.wish() }
    fn shut(why: net.Why) { net.Ways.shut(why) }
    fn send(on: net.Line, bytes: [u8]) -> bool { net.Ways.send(on, bytes) }
    fn next(mut into: Vec<u8>) -> Option<net.Tiding> { net.Ways.next(mut into) }
    fn renew(on: net.Line) { net.Ways.renew(on) }
    fn close(on: net.Line, why: net.Why) { net.Ways.close(on, why) }
    fn proof(on: Option<net.Line>) -> Vec<net.Proof> { if on is .None { [net.Proof { id: id.clone() }] } else { net.Ways.proof(on) } }
    fn places() -> Vec<str> { net.Ways.places() }
    fn doors() -> Vec<net.Door> { net.Ways.doors() }
    fn invite(friend: str) { net.Ways.invite(friend) }
    fn friends() -> Vec<net.Friend> { net.Ways.friends() }
    fn rooms() -> Vec<net.Found> { net.Ways.rooms() }
}
```

A test, as it stands in the stubs:

```blood
test "two people over Steam hear each other" {
    provide { std.tasks.PoolTasks } {
        let town = pretend.Town.new(2)
        let valve = Shared.new_mutex(pretend.Valve.new(["", "Ann", "Ben"]))
        let (anns, bens) = (Shared.new_mutex(pretend.Diary {}), Shared.new_mutex(pretend.Diary {}))
        scope {
            let ann = fork { provide { pretend.Clock(town.clock()), pretend.Dice(1), net.Shelf.Forget, net.Ways.None, pretend.Steam(valve.share(), 1), steam.Live(480), net.Lines(net.game("floe", 3)) } { pretend.talk(town, 1, anns) } }
            town.enter(1)
            let ben = fork { provide { pretend.Clock(town.clock()), pretend.Dice(2), net.Shelf.Forget, net.Ways.None, pretend.Steam(valve.share(), 2), steam.Live(480), net.Lines(net.game("floe", 3)) } { pretend.talk(town, 2, bens) } }
            town.enter(2)
            anns.with_mutex { mut d => d.todo.push(.Open(net.Sign { guests: .Friends, seats: 4 })) }
            town.wait(1_500)
            valve.with_mutex { mut v => v.accept(2, 1) }
            town.wait(5_000)
            assert bens.with_mutex { mut d => d.news.clone() } == ["Ann came"]
            town.close(1); (move ann).join_ok()
            town.close(2); (move ben).join_ok()
        }
        let nothing: Vec<str> = []
        assert valve.with_mutex { mut v => v.broken.clone() } == nothing
        Shared.release_mutex(move valve); Shared.release_mutex(move anns); Shared.release_mutex(move bens)
        (move town).end()
    }
}
```

### What it imitates

```blood
/// How it behaves, in milliseconds unless it says otherwise. The values here are the usual ones; a test changes the one that it is about.
@derive(Copy)
pub struct Habits {
    /// From asking for a lobby to the two answers, and which of them comes first.
    pub create: u64 = 200
    pub entered_first: bool = true
    pub join: u64 = 150
    /// From coming in until this player reads the lobby's data, and until the others hear of them.
    pub data: u64 = 250
    pub members: u64 = 2_500
    pub search: u64 = 400
    /// The search shows a lobby as it was so long ago, also one that is gone.
    pub stale: u64 = 3_000
    /// Until the relay is ready, and until Steam's own window can open. `NEVER`: not at all.
    pub relay: u64 = 1_000
    pub window: u64 = 1_500
    /// How long `start` holds up whoever calls it, in turns of the town.
    pub start: u64 = 0
    pub wish: u64 = 50
    pub ticket: u64 = 300
    /// One way for a packet, and how many of 100 are lost, come twice, or come after the next one.
    pub travel: u64 = 40
    pub lost: u64 = 14
    pub twice: u64 = 3
    pub late: u64 = 5
    /// A line breaks after so long without a word, a call after so long without an answer.
    pub silence: u64 = 10_000
    /// Bytes in front of a line until it takes no more, and how fast they go out, in bytes a second.
    pub room: u64 = 524_288
    pub speed: u64 = 524_288
    /// New lobbies in one minute until it says 25.
    pub lobbies: u64 = 20
}
/// Players go by number, 0 is nobody. A test turns the switches while the programs run.
pub struct Valve {
    pub names: Vec<str>
    pub habits: Habits = Habits {}
    /// Whose program has no file of Valve's beside it, has another one, or was started by hand.
    pub no_file: Vec<u64> = [], pub wrong_file: Vec<u64> = [], pub by_hand: Vec<u64> = []
    /// Whose Steam is not running. Taken out again, it runs; whoever had a session meanwhile has lost it.
    pub closed: Vec<u64> = []
    /// Whose Steam runs and does not reach its servers: 103, and nothing new works, while the lines go on.
    pub offline: Vec<u64> = []
    /// Whose network is down, and one direction only: "2 to 1" by numbers. Nobody is told.
    pub cut: Vec<u64> = [], pub deaf: Vec<(u64, u64)> = []
    /// Whose lines take nothing more.
    pub choked: Vec<u64> = []
    /// Who plays on somebody else's copy, and whose ticket is no good, with Steam's number for it.
    pub borrowed: Vec<(u64, u64)> = [], pub bad: Vec<(u64, i32)> = []
    /// Friends of each other, and who has blocked whom.
    pub friends: Vec<(u64, u64)> = [], pub blocked: Vec<(u64, u64)> = []
    /// Who has less than the full account that lobbies ask for.
    pub limited: Vec<u64> = []

    /// Each breach of Steam's rules in words. A test wants none.
    pub broken: Vec<str> = []
    /// Every single call: "1 HUNDRED". Every time a window opened: "1 in 1000". Every line that was taken: "2 by 1".
    pub unlocked: Vec<str> = [], pub windows: Vec<str> = [], pub let_in: Vec<str> = []
    /// Bytes that went from one to another, and how many times: for what must go out on every line.
    pub sent: Vec<(u64, u64, u64)> = []
    priv now: u64 = 0
}
@derive(Eq, Show)
pub struct Lobby { pub kind: i32 = 0, pub places: u32 = 0, pub joinable: bool = false, pub owner: u64 = 0, pub members: Vec<u64> = [], pub data: Vec<(str, str)> = [] }
/// `who` accepts the invitation of `host`, or presses "Join Game" on them. Without a running program that starts one, and the text waits on its command line.
pub fn Valve.accept(mut _v: Valve, _who: u64, _host: u64)
/// `who` starts the game with a text of their choice, as anybody can with a link.
pub fn Valve.launch(mut _v: Valve, _who: u64, _text: str)
/// What friends read in the status of `who` under this key.
pub fn Valve.shows(_v: Valve, _who: u64, _key: str) -> str
/// The lobbies in which `who` is, and what one of them says.
pub fn Valve.lobbies(_v: Valve, _who: u64) -> Vec<u64>
pub fn Valve.lobby(_v: Valve, _lobby: u64) -> Lobby
/// Whether `who` has left nothing behind: no lobby, no open line, no status, no ticket.
pub fn Valve.clean(_v: Valve, _who: u64) -> bool
```

Each manner of Steam, where it is from, and the test that needs it. The tests are described in [part 9](#9-tests).

| Manner | From | Test that needs it |
|---|---|---|
| The two answers to `create_lobby` come in either order (`entered_first`) | read: the header promises both, no order | "the door says ready only when the relay is", run with both orders |
| An answer comes after we no longer want it | theirs: steam-others | "every lobby Steam ever let us into is left, also a late one" |
| The relay takes its time, or never comes (`relay`) | read | "the door says ready only when the relay is" |
| The window cannot open at first, or never (`window`) | read | "an invitation through Steam's window brings a friend in", "without Steam's window the friends list invites" |
| `start` holds up its caller (`start`) | open | "the other ways go on while Steam starts" |
| The member list is up to 2.5 s late (`members`) | theirs: steam-own | "somebody in the lobby is let in although Steam tells of them late" |
| Data is empty at first (`data`); only the lobby's owner may write; everybody else's `set_*` answer `false` | read | "the host leaves and the lobby stays the door" |
| Another owner is picked without a word when the owner leaves | read: steam-facts 9 | the same |
| A lobby ends with its last member; somebody may come in just then | read | "a lobby that is left by its last member is no match" |
| The search shows what was 3 s ago, also what is gone (`stale`); never a full or closed lobby, never a private or friends-only one; strangers' lobbies of game 480 are in it | read | "open matches of this game are listed, others are not", "quick match goes on when a match refuses" |
| 20 lobbies a minute, then result 25 (`lobbies`) | read that a limit exists, its size assumed | "Steam wants a break, and the game tries again" |
| Answers 1 to 15 on joining, by `kind`, `joinable`, places, `blocked`, `limited` | read | "a lobby that does not let us in says why" |
| Packets are lost, doubled, late (`lost`, `twice`, `late`) | assumed worst case | all, because these are the usual values |
| A call is only heard while the other side asks for news; a line breaks after 10 s of silence, 4001 or 5003 | read | "a guest who falls silent comes back into their seat" |
| Nothing is told when a network is cut (`cut`, `deaf`) | theirs | the same, "a dead line is replaced while the other carries on" |
| "No delay" packets wait up to 512 KB, 1 s at full speed (`room`, `speed`, `choked`), then 25 | measured with the open library | "a full queue leaves packets out and never makes them late" |
| An invitation, "Join Game" and the start of a program as news 333, 337, 1014 or on one of the two command lines (`accept`, `launch`) | read | the four tests of invitations |
| Steam closes: news 704, every line and lobby void, `is_running` false (`closed`) | read | "Steam closes in mid-match and opens again" |
| Steam offline: 103, nothing new works, lines go on (`offline`) | read; that lines go on is open | "Steam offline for a minute ends nothing" |
| A ticket is good for one asker and once; its answer takes 0.3 s or never comes (`ticket`, `bad`, `borrowed`) | read | "a ban holds for the owner of a borrowed copy", "a bad ticket ends the line, a missing answer does not" |
| An achievement is refused at first | read | "an achievement is marked once, also when Steam says no at first" |
| Tickets, lobbies, lines and status stay until somebody takes them back | read | every test, by `Valve.clean` |

`broken` gets a sentence for each thing that the real Steam does not forgive or that we have forbidden ourselves. Every test ends with "it is empty":

1. A function is called before `start` or after `stop`, or `start` twice without `stop` between.
2. News is not asked for during 100 ms while a session stands and the program has its turns.
3. A line is used after it was closed, closed twice, or never closed.
4. An incoming call is neither taken nor closed within 6 s.
5. A second lobby is made or joined while one is there. A lobby is never left.
6. Data, kind, places or joinable are written by somebody who is not the owner.
7. A line to oneself.
8. A message of more than 1,101 bytes that is not a ticket, or a packet sent surely.
9. A status text of more than 256 letters, or a status that stays after the end.
10. A ticket that is never cancelled, a check that is never ended.

**What it does not imitate:** Valve's records (they are tested by their bytes, see "every record that we read comes out of Valve's bytes"), the look of Steam's window, how a real network behaves in all its ways, and whatever the real sessions will show. In an earlier project every local test passed and the first real session failed, because one limit was not in the stand-in *(theirs: steam-own)*. So each surprise of a real session becomes a habit here, with a test, before the code is mended.

### The five that slipped through

The lead broke the judge's code in eight ways. The one test it had missed five. Each has a test of its own now:

| The bug | Found by |
|---|---|
| A packet goes out only on the oldest line of a pair | "a packet goes out on every line of a pair" |
| A lobby that let us in too late is never left | "every lobby Steam ever let us into is left, also a late one" |
| The status for friends is never cleared | "friends see Join Game while the room is open and nothing after" |
| The door says ready before the relay is | "the door says ready only when the relay is" |
| The places of the lobby are never changed | "the lobby's places follow the room after every coming and going" |


## 4 Browsers

Browsers can neither be found nor call each other without a server that both know. This is **the meeting server**. Two players of its room always have one line through it, *the relayed line*, and beside it a direct one where that can be had. A game on a PC speaks to it exactly like a page. So a room can be held by a page as well, and people without Steam play over a link.

### The pieces

```blood
pub fn at(address: str) -> Shared<Mutex<Desk>>
/// `desk` is `web.at(..)`. A page keeps its own share of it from one call to the next.
pub layer Live(move desk: Shared<Mutex<Desk>>): net.Ways needs { net.Ways, net.Shelf, Pipes, std.sys.Clock, std.sys.Random }
/// The code in a full link to this server, in "web:CODE", or typed. `.None`: no such text, or a link to somebody else's server.
pub fn place_in(address: str, text: str) -> Option<str>
/// What has happened outside since the last question, oldest first. The number is that of a socket, as `call` got it, or that of a direct line, as `begin`, `reach`
/// or `Guest` gave it.
@derive(Copy, Eq, Show)
pub enum Heard {
    /// This socket to the meeting server stands, or it has ended or never came to stand.
    Up(u32)
    Down(u32)
    /// On this socket the meeting server says what is in `into`.
    Told(u32)
    /// What the other side has to know for this line is in `into`: a card, at most 1,100 bytes.
    Card(u32)
    Open(u32)
    Packet(u32)
    Shut(u32)
    /// A page came in over WebTransport by itself. Its pass, which stood behind the `?` of its link, is in `into`. Numbers from 2^31 on, chosen by the pipes.
    Guest(u32)
    /// The page was opened with a link, or its address has changed: what follows `#` is in `into`.
    Link
    /// The page is behind another tab now, or seen again.
    Hidden(bool)
}
pub shareable service Pipes {
    /// Opens a WebSocket to the meeting server, "wss://HOST/meet", as number `n`: 1, 2, 3 and so on, none twice. There are never more than two at a time.
    fn call(n: u32, address: str);
    /// Ends socket `n`. What it had brought before may still come out of `next`; `web.Live` passes over numbers that it no longer uses.
    fn hang_up(n: u32);
    /// One message to the meeting server. `false`: the socket is down, or so much waits already that this would come late. It is gone then.
    fn tell(n: u32, bytes: [u8]) -> bool;
    fn next(mut into: Vec<u8>) -> Option<Heard>;

    /// A direct line number `n`, 1 to 2^31 - 1. `stun`: servers that say how this machine looks from outside, "stun:203.0.113.5:3478" each; none is well. When all
    /// addresses are found, or a second has passed, `Card(n)` comes: at once for the side that `offers`, for the other after `meet`.
    fn begin(n: u32, offers: bool, stun: Vec<str>);
    /// The other side's card.
    fn meet(n: u32, card: [u8]);
    /// The same over WebTransport: only pages can call, and only a program with a public address can be called.
    fn reach(n: u32, link: str);
    /// The link for `reach` on another machine, without the `?` part; "": this one cannot be called. After some days it is another one.
    fn reachable() -> str;
    /// At once or not at all. `false`: it did not go out.
    fn send(n: u32, bytes: [u8]) -> bool;
    /// Ends line `n`. The same holds for what it had brought.
    fn drop(n: u32);
    /// Puts the code behind the page's address, so that loading the page again leads back into the match. On a PC it does nothing.
    fn show(code: str);
}
```

`web.Live` decides everything and is the same code in a page, in a game on a PC and in a server. `Pipes` is what differs:

| Behind `Pipes` | Where |
|---|---|
| `web.page.Pipes` and `web.js` | in a page |
| `web.wires.Live` | in every other program |
| `pretend.Browser` | in tests |

### A place, a code and a link

`web.at("https://play.example.org")` names the meeting server. It also hands out the page. From it `web.Live` makes the address for the WebSocket: `https://X` becomes `wss://X/meet`, `http://127.0.0.1:P` becomes `ws://127.0.0.1:P/meet`. Another address that begins with `http://` is refused: the door says "The address of the meeting server is not safe."

A page gives `web.at` the address from which it was loaded (`location.origin`) and never another one. Chrome refuses a page from the internet a WebSocket to the player's own PC or home network *(measured: local-network)*, but a page may always speak to the server that it came from.

| Text | Meaning |
|---|---|
| `https://play.example.org/#ABCDEFGHJK` | the link of a room: the door's `link`, what players send each other |
| `web:ABCDEFGHJK` | the same as a place, in greetings and in Steam's status |
| `abcde-fghjk`, `ABCDE FGHJK` | the code as somebody types it |

A link to another server is no place: `dial` says `false`. The code is what follows `#`, so the browser never sends it to anybody as part of an address.

### The meeting server's messages

One WebSocket for each room that a player is in, only binary messages, none above 1,200 bytes. Numbers are little-endian. `web/words.blood` is used by both sides.

| To the server | Bytes |
|---|---|
| 1 ENTER | version 1 (1), badge (128), code (10 letters, or 10 zeros for a new room), ticket (32, or zeros). 172 in all. The first message of a connection, and only the first |
| 2 PASS | member (2), what they get (1 to 1,197). Also to their own number |
| 3 DOOR | 1 open, 0 shut |
| 4 OUT | member (2) |

Whoever leaves a room closes the socket. The next room gets a new one.

| From the server | Bytes |
|---|---|
| 1 ROOM | version 1 (1), your number (2), code (10), your ticket (32), STUN servers as text with spaces between |
| 2 NO | the number of a `Why`. The server closes the socket after it |
| 3 MEMBER | number (2), badge (128) |
| 4 GONE | number (2) |
| 5 FROM | member (2), what they passed |

After ENTER comes ROOM and then one MEMBER for each who is there, whoever has been there the longest first. The others get MEMBER for the newcomer. So everybody knows the *keeper*: whoever has been in the room the longest. DOOR and OUT count only from them. All machines of a match have the same sign, so it makes no difference who that is.

**No login.** A badge proves nothing to the server but that somebody made it. The proof is between the players: only the owner of a badge can seal a packet that opens for the other side.

**A ticket** is HMAC-SHA-256 with the server's secret over `blood-net ticket 1`, the code and the key of the badge. Whoever shows a good one was in this room before.

### Its rules

`meeting.Hall` holds them. Time comes in as a number and everything to send comes out, so tests need no socket.

```blood
/// `secret`: 32 bytes that the server keeps in a file, so that the tickets it gave out are good after a restart, too.
pub fn Hall.new(secret: [u8], stun: Vec<str>) -> Hall
/// Somebody has connected. `.None`: the hall is full.
pub fn Hall.open(mut h: Hall, now: u64) -> Option<u64>
/// One message of theirs. A message that is none closes the connection.
pub fn Hall.heard(mut _h: Hall, _from: u64, _bytes: [u8], _now: u64, mut _out: Vec<Post>) needs { std.sys.Random }
/// The answer to a ping.
pub fn Hall.alive(mut h: Hall, from: u64, now: u64)
/// The connection has ended.
pub fn Hall.gone(mut h: Hall, from: u64, _now: u64, mut _out: Vec<Post>)
/// Whose socket is looked at in this round, the next one 2 ms later: whoever has said something lately, and of the quiet ones as many as it takes to get round to
/// each of them every 50 ms.
pub fn Hall.due(mut h: Hall, now: u64) -> Vec<u64>
/// Ten times a second: patience, silence, and the answers to wrong codes.
pub fn Hall.tick(mut _h: Hall, _now: u64, mut _out: Vec<Post>)
/// Something for one connection. After `last` it is closed.
pub struct Post { pub to: u64, pub bytes: Vec<u8>, pub last: bool = false }
```

ENTER, in this order. The first that fits is the answer:

| | Answer |
|---|---|
| another version, theirs smaller or larger | NO `OlderGame` or `NewerGame` |
| the badge is not signed by its own key | NO `NotProven` |
| no code | a new room with a code that no other one has |
| a good ticket, the key is barred here | NO `Banned` |
| a good ticket, no such room | the room is made again under this code. So a match gets over a restart of the server |
| a good ticket, 32 members | NO `Full` |
| a good ticket | in, also when the door is shut or 16 are there. A member with the same key goes: it is their old self |
| no such room | NO `NoSuchRoom`, a second later. What they say meanwhile is thrown away |
| the key is barred | NO `Banned` |
| the door is shut | NO `Closed` |
| 16 members | NO `Full` |
| otherwise | in |

**Guessing.** NO ends the connection. So a connection has one try, a wrong code takes it a second, and nobody else notices. The wrong codes of all together are *not* counted: a limit on them would keep out friends with the right one as long as some stranger goes on trying. The length of the code does the work: 31^10, 820 million million. If half of all 4,096 connections hold a room each and the other half guess without a pause, one of them hits one of those rooms every 6 years. With 8 letters it would be every two days *(calculated)*.

- **PASS** goes to that member of the same room, else it is dropped. If 64 KB wait in front of their socket already, it is dropped too: a late packet is worth nothing.
- **OUT**, for a banned player, 3 s after the ban came into the sign: they hear NO `Banned`, their key is barred for as long as the room lives, and the room gets a new code. Everybody who stays gets ROOM again with the new code and a new ticket. The old link is dead: the banned player knows it and could come back with another key.
- **Numbers of members** go up by one and begin again after 65,535. One that is in use is left out.

| Limit | |
|---|---|
| members of a room | 16: 8 seats, and people on their way in and out. 32 with those who come back with a ticket |
| connections | 4,096. One more is closed at once. A room lives as long as somebody is in it, so there are never more rooms than connections |
| from one connection | 1,500 messages and 512 KB a second, twice as much at once. More is dropped. Four times as much closes it |
| to one connection | 64 KB may wait |
| from the start of the connection to ENTER | 5 s |
| without a sign of life | 45 s. The server sends a ping every 15 s, and browsers answer it by themselves |

What a match of eight needs of this at most: 780 PASS and 430 KB a second, from the machine that holds it, while it sends a whole world to newcomers. A guest sends less than 100 *(calculated from the numbers of the room)*. The server cannot tell visitors apart by address, because all of them come through one tunnel. So every limit is for one connection or for all.

**What it knows, and when it forgets.** In memory: which badges are in which room. A member goes when their socket ends, and a room with its last member, bans and all. Whoever comes back with a ticket makes it again. On disk: only its own secret. It writes no log of codes, keys or addresses. It could not read a packet if it wanted to.

### The meeting server stops and starts

- Every socket ends. Direct lines go on, and so does every match whose players all have one. For the others `Lost` comes after 3 s and the room waits. A direct line that breaks meanwhile can only come back after the server, because cards and links go through it.
- Each player calls again after 1, 2, 4 and then every 5 s, plus up to 1 s of chance, so that not all come at once.
- They show their ticket. The first one makes the room again under the same code, the others come in, and each knows the others by their badges. Links that were sent out are still good.
- It has forgotten who was barred. The keeper says OUT again for everybody in `Sign.banned` whose badge is there, and DOOR.
- If it stays away for longer than 60 s, players without any other line to each other are `Left(.Silent)`. The room then does what it does when somebody vanishes.

### The program

```
meeting --folder PAGE [--port 8787] [--keep FOLDER] [--stun HOST:PORT]...
```

One program, one port, on 127.0.0.1 only. Whatever gives it an address for others runs on the same machine: a tunnel or a web server that speaks https to the outside and hands WebSockets on. TLS 1.3 is needed there, Blood's client knows no older one *(read)*.

- `http.BoundServer.run()` holds the main thread *(measured: in a `fork` it does not work, browser-lines)*. It hands out the page and, on `/meet`, gives each finished WebSocket handshake to the second thread. That one goes round every 2 ms, reads the sockets that `Hall.due` names, asks the `Hall`, and sends what comes out. Whoever has said something within the last second is looked at in every round, everybody else every 50 ms: a thousand quiet visitors are 20,000 looks a second and not 500,000. `DetachedConn.into_fd()` gives the socket, which then never blocks.
- **The page.** `--folder` holds `index.html`, `page.js`, `web.js`, the `.wasm` and `notices.txt`. They are read once, at the start: a new build needs a new start, and no path from outside ever reaches the disk. Types: `.html` `text/html; charset=utf-8`, `.js` `text/javascript`, `.wasm` `application/wasm`, `.txt` `text/plain; charset=utf-8`. Other files are left out. Every answer has `Cache-Control: no-cache` and an `ETag`, the first 16 hex letters of the file's SHA-256 in quotes. `If-None-Match` with the same one gets 304. A `W/` in front does not count, because whoever compresses the page on the way puts one there *(read: Cloudflare)*; the header may hold several with commas between them, or `*` *(read: RFC 9110, 13.1.2)*. So a browser asks each time and never runs an old module next to a new page.
- `/meet` without a WebSocket handshake: 400, "This address is for the game."
- **Its secret**, 32 bytes, is made at the first start and kept in `--keep`, else where this system keeps the data of programs, folder `blood-net-meeting`.
- `--stun` may stand there several times. The names are looked up once, at the start, and players get the addresses.
- It prints one line when it is ready, `The page is at http://127.0.0.1:8787/`, and nothing after that. `--port 0` takes any free port; tests read it from this line. Without a page: `There is no page in "FOLDER".`, exit code 1.

### When a machine is in the room there

- **It goes there** when `dial` names a room there, or when it holds the match itself and `guests` is not `Nobody`.
- **It leaves** on `shut` and `leave`, and when nobody may come in and nobody else is there.
- **Two rooms at a time**, each over a socket of its own: the one of the match, and the one that a player's `dial` asked for. After `leave` the old socket stays until no line runs over it any more, 10 s at most, because the goodbye of the room still has to go out. A third is never opened: if a room is still being left, it goes at once.
- **The relayed lines go with their room.** A direct line belongs to two programs and to no room. It stays until `net.Lines` closes it or it breaks.
- DOOR and OUT go only to the room of the match, never to one that a `dial` is still trying.
- **After OUT** the server gives the room another code. The way tells it in `places` from then on. The others get it from the server too, and the host's greeting then says the same.
- **Thrown out there although it holds the match**, by a keeper who means harm: it opens a new room, and the others follow its greeting.
- ENTER goes out as soon as the socket stands. No answer after 5 s: the socket is closed and called again.
- `dial`: NO is told at once as `Refused` with its reason. If nobody has greeted after 15 s: `Refused(.NoAnswer)`.
- **After `NoSuchRoom` the way goes on asking for this room by itself**, also after `leave`: every 5 s for 10 minutes, until the next `dial`, or until the sign names somebody else. For a phone loses its room while its player looks into the chat *(read: WebKit 247943)*. When the server lets this machine in, `wish` gives `web:CODE`, once. A mistyped code is asked for 120 times for nothing, and that costs nobody else anything.
- **When the door of a match without others opens and `net-last` is empty, the way shows the `net-ticket` that is kept.** So the old link is good again, also after the phone has thrown the page away and loaded it anew. Leaving a match that has others in it empties `net-ticket`.
- With others in the room something comes at least once a second. If nothing comes for 5 s, the socket is called anew, because a dead one often says nothing.
- **Whoever is alone in the room of their match** sends PASS with one byte to their own number every 10 s, and the server gives it back as FROM like any other. If nothing at all has come for 15 s, the socket is called anew. Else a line that died without a word would stay "open" for the one who waits for friends, and every friend would be told that there is no such match.

**Its door**, "Link", the first line that fits:

| State | `open` | Sentence |
|---|---|---|
| `computes_right()` is false | no | This page was built wrongly and cannot play with others. Its maker has to build it with BLOOD_CPU=-mno-simd128. |
| the server said NO to a new room | no | the sentence of that reason |
| nobody may come in | no | Nobody can join just now. |
| the socket does not stand | no | The meeting server cannot be reached. The game keeps trying. |
| no room yet | no | The meeting server is opening the room. |
| `taken` is not below `seats` | no | The match is full. |
| otherwise | yes | Whoever has the link can join. |

`link` is the full link as soon as there is a code. It is the same for `Invited`, `Friends` and `Everybody`: the meeting server has no list of open matches.

### The relayed line

Everything in PASS is sealed with [the keys of the two](#keys): 1,101 bytes of a line become 1,125, and the message has 1,128. The way's own words on it, sealed like everything else:

| First byte | Bytes | What |
|---|---|---|
| 16 HERE | 1: whether something of theirs has opened here | sent when MEMBER comes, then every 100 ms for 2 s and once a second, until one with a 1 or something else has come |
| 17 AGAIN | | please try a direct line anew |
| 18 CARD | number of the try (4), card | for WebRTC |
| 19 REACH | link | for WebTransport, from a program with a public address |

`Open` is told when a HERE with 1 or anything else of theirs has opened. GONE or the end of our own socket: `Shut` with `Silent` or `WayDown`. If the same badge comes again, that is a new line. **Seals are kept** for the last 1,024 badges that this program has met, also after they have left: with a new seal a packet from before would open once more.

`send` is `false` if the socket is down or more than 16 KB wait in front of it.

After `close` of the relayed line nothing more is taken from that member, and no direct line to them is tried, until they come into a room of ours anew. Only OUT keeps somebody away for good.

### Direct lines over WebRTC

The relayed line stands first and never goes for a direct one. Both carry everything. So when one of them stands still, the other has brought the packet already: with WebRTC alone 15,080 of 93,600 ticks stood still during a cut of 10 s, with both none *(measured: sceptic)*. That holds for two people in one home as well.

1. Of two, the one with the smaller key offers. It begins at once when the relayed line is open: `Pipes.begin(n, true, stun)`.
2. The browser gathers its addresses for at most a second. `Heard.Card(n)` brings them as a card.
3. CARD goes over the relayed line, again every second, five times at most, until an answer with the same number comes.
4. The other side: `begin(m, false, stun)`, `meet(m, card)`, and its own card as CARD with the same number. An old number is ignored, the same one gets the same answer again.
5. `meet(n, card)`. `Heard.Open` on both sides: `Open(line)`.
6. Not open after 8 s, or `Heard.Shut`: `drop`, and the next try with the next number after 1, 2, 4, 8, 15, 30, 60 and then every 120 s. A new try has new keys and a new card. AGAIN or `renew` begins one at once, but only if none is under way and the last one came to a line. After a try that failed the pause holds, however often `renew` is asked.

**Trying again is routine.** Somebody who sends a spoiled twin of packets can break a handshake: with a twin of 5 in 100 packets, 96 of 100 lines stood within 2.4 s, with a twin of every packet 38 *(measured: sceptic)*. The pauses grow so long because Chrome allows a page only 500 lines until it has cleaned up the closed ones *(measured: churn)*. If it refuses, that is one more failed try.

**Between two pages** both ends are the browser's own. A line stood after 1.3 to 1.7 s, and 937 of 937 packets came through both ways *(measured: pages-together)*. **Between a page and a program**, and between two programs, the package `rtc` stands at the end of the program: 41,187 of 41,187 packets in eleven minutes, 3.2 ms there and back in the middle *(measured: browser-lines)*.

**The card.** Between players travels the short card of the package `rtc`, not the browser's long text:

```
1 UFRAG PASSWORD PRINT        PRINT: the SHA-256 of the certificate, 64 hex letters
h 192.168.1.7 50112           a place of the machine itself, at most 12 places in all
h 0f3c...-....local 50112     a made-up name that a browser gives out instead of its address
s 203.0.113.9 50112           how it looks from outside
```

A place over IPv6 and a name in `.local` stay in, although only another browser can use them: `rtc` skips them. `web/card.blood` translates, in Blood, where tests reach it.

```blood
/// `.None`: not an SDP that a data channel can be made from. Places over TCP and of relays are left out, and what goes beyond 12 places or 1,100 bytes.
pub fn card_of(_sdp: str) -> Option<Vec<u8>>
/// The other way round, for `setRemoteDescription`. `offers`: whether the card is that of the side that offers. `.None`: not a card.
pub fn sdp_of(_card: [u8], _offers: bool) -> Option<str>
```

What `sdp_of` writes, each line ended with CR LF. Chrome and Edge took it as an answer *(measured: browser-lines)*. In an offer `a=setup:actpass` stands instead of `active` *(not tried yet: the two pages of the trial passed each other the browsers' own texts)*.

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
```

**Two homes.** A browser knows only its address at home. A STUN server tells it the outer one. **Without `--stun` a pair in two homes stays on the relayed line, unless one of them has a public address.** With it about 7 of 10 pairs find a direct line *(read: fact-check, landscape)*. None is set by default, because each player's address would go to somebody else's server without anybody having decided it. There is no TURN: the relayed line does that work.

**One home.** Browsers give out made-up names that end in `.local` instead of addresses *(measured: pages-together)*. Another browser finds them, a program does not. A page still reaches a program, because the program's card has real addresses. If its firewall lets nothing in, the pair stays on the relayed line. Chrome is going to ask its player first, before a page may reach a PC in the same home *(read: Chrome's guide of 18 May 2026; the switch is off today)*. Until they answer, and after a no, the relayed line does it alone.

### Direct lines over WebTransport

For a program with a public address, `web.wires.Live(port, "203.0.113.7")`, mostly a server. Its link is `reachable()` with `?` and a **pass** before the `#`:

```
https://203.0.113.7:4434/ABCDEFGHJK?ABCDEFGHJKMNPQRS#FINGERPRINT
```

**The program:**

1. It says REACH with such a link as soon as a relayed line opens, and again 100 s after the last one, as long as no line of this kind stands to them. When `reachable()` gives another link, at once. It looks once a second. It cannot know who is a page, so everybody hears it. AGAIN and `renew` change nothing here.
2. Each link has a new pass: 16 letters, for this member alone, good for 3 minutes.
3. When a page comes in, `Heard.Guest(n)` brings its pass. One that is good names the member, and the line is theirs. **An older line of this kind to them is dropped at once**: a page notices a break after 6 s, the program after 8 to 10 *(theirs: webtransport-review)*, so for a moment there are two. With any other pass: `drop(n)`.

**The page:**

1. It looks at the link first. One that leads to a name, into a home or nowhere is thrown away. Otherwise any member could make a browser ask its player for permission, or knock at the router beside them.

```blood
/// Whether a page may call this link, which another player has told it: "https://203.0.113.7:4434/WORD?PASS#FINGERPRINT", an address and no name, and 64 hex digits.
/// For an address in a home the browser would ask this player for leave, and knock at their own router. Only a page that came from this PC, as in tests, may call
/// this PC.
pub fn may_reach(own: str, link: str) -> bool
```

2. Each link is good for one try, `Pipes.reach(n, link)`. One that comes while a line of this kind stands or a try is under way waits until that has ended. Only the newest waits, and after a goodbye none.
3. Not open after **100 s**, or `Heard.Shut`: `drop`. The next try comes with the next link.

**Why 100 s.** Chrome holds a try back when others have failed, and tells nobody: with n failed ones in the last five minutes for 10 ms · 2^(n-1), at most 60 s, times 0.5 to 1.5 *(read: Chromium, and measured: webtransport-review)*. That can be 90 s. Whoever gives each try up after 10 s and begins the next one makes it longer and longer: a server was away for 200 s, and the page was back 47 s after it. With one try in 100 s there are three in five minutes, and Chrome waits for less than a tenth of a second. Meanwhile the other lines carry the match.

A program that gets REACH does nothing. WebRTC is tried beside it as always, with its own pauses. More about it in [part 6](#6-webtransport).

### The page's JavaScript

One file, `web/page/web.js`, 165 lines, in the stubs. It has been parsed and never run. It decides nothing: Blood calls 15 functions, and all that happens waits in one list until Blood takes it.

```js
import { lines } from './web.js'
play('floe.wasm', lines)      // page.js, from the game: puts lines({ memory, soon }) among the module's imports
```

`memory()` gives the module's memory as it is now, `soon()` is called when something has come.

```blood
/// The functions of web.js. Text and bytes go over as a place in memory and a length.
pub shareable extern service Js {
    fn call(n: u32, address: [u8]) = "web_call"
    fn hang_up(n: u32) = "web_hang_up"
    fn tell(n: u32, bytes: [u8]) -> i32 = "web_tell"
    /// The oldest thing that happened: one byte for its kind, four for its number, then its bytes. 0: nothing. Never more than fits: see `ROOM`.
    fn next(mut into: [u8]) -> i32 = "web_next"
    fn begin(n: u32, offers: i32, stun: [u8]) = "web_begin"
    /// `sdp` is the other side's description.
    fn meet(n: u32, offers: i32, sdp: [u8]) = "web_meet"
    fn reach(n: u32, link: [u8]) = "web_reach"
    fn send(n: u32, bytes: [u8]) -> i32 = "web_send"
    fn drop(n: u32) = "web_drop"
    fn show(code: [u8]) = "web_show"
    /// Nanoseconds since the page was opened, and milliseconds since 1970.
    fn now() -> u64 = "web_now"
    fn wall() -> i64 = "web_wall"
    fn draw(mut into: [u8]) = "web_draw"
    fn get(name: [u8], mut into: [u8]) -> i32 = "web_get"
    fn put(name: [u8], bytes: [u8]) -> i32 = "web_put"
}
/// All that a page needs besides the ways themselves.
pub layer Browser = { Pipes, Clock, Random, Shelf }
```

`web_next` writes the kind (1 byte), the number n of the socket or the line (4) and the bytes, and returns their count; 0: nothing there.

| Kind | | Kind | |
|---|---|---|---|
| 1 | socket n stands | 6 | a packet on line n |
| 2 | socket n is gone | 7 | line n is gone |
| 3 | a message of the meeting server on socket n | 8 | the page was opened with a link, or its address changed |
| 4 | the browser's description for line n | 9 | the page is hidden |
| 5 | line n is open | 10 | the page is seen again |

- **A data channel** is made with `createDataChannel('', { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 })`: no order, no repeats. `send` goes out only on a channel whose own `onopen` has come; that is a moment later than the other end thinks *(measured: churn)*.
- **Nothing queues.** With more than 16,384 bytes in front of a socket or a line, `send` says no.
- **The list** keeps 1,024 packets. When one more comes, the oldest is gone, so a page that did not look for a while finds the newest. After 8,192 lost ones without one look the game behind the list is dead, and everything is closed. Nothing but packets is ever left out.
- **Two tabs are two players**, with a mouse. The first tab takes a lock of the browser (`navigator.locks`, name `blood-net`) and uses `localStorage`. A tab that does not get it within 1 s uses `sessionStorage`: a key of its own, which survives loading the page again. A browser that keeps nothing plays with a key for this one time.
- **With fingers the newest tab is the player.** A link that is tapped in a chat opens a new tab, and the old one stays behind it with the lock: the same person would take a second seat, or find their match full. If `matchMedia('(pointer: coarse)').matches`, the tab asks for the lock with `{ steal: true }` and without `signal`. The older one, whose request then ends with `AbortError`, says so to `page.js` with `dispatchEvent(new Event('elsewhere'))`. That one does what it does on `pagehide`, shows "This game goes on in another tab.", and asks for the lock no more.
- **The address** of the page shows the code of the match's room, after a `dial` only once it has led in (`history.replaceState`), so that loading it again leads back. That is told as a link and becomes a wish.
- **Clock and chance** are `performance.now()`, `Date.now()` and `crypto.getRandomValues`. The clocks of `std` ask for functions that no browser has; the test "the page's module asks for nothing that the two scripts do not offer" finds that before a player does.
- **No timer for a line.** How long a try may take is decided in Blood, which then calls `web_drop`. That ends a try as well as a line: a page that leaves while Chrome still holds a try back does not come in afterwards.
- **`web_reach`** takes only a link with 64 hex digits behind the `#`. Any other is a line that is gone.
- **Numbers that are no longer in use** may still come out of the list once. `web.Live` passes over them.
- One WebRTC line that the browser does not allow, a server that is not there or a description it does not like is an event and never an exception.

### Hidden pages

*(measured: hidden-page, Chrome 159 and Edge)* Behind another tab a page gets no pictures any more, and its timers come once a second, after five minutes once a minute. A worker keeps its beat of 60 a second. A phone may stop all of it.

So the page's own script starts a worker that posts every 16 ms, and runs a frame on each beat while `document.hidden`. `soon()` runs one as well when something comes in. The way tells the room `Hidden(true)`. What the room makes of that is in `room.md`; the ways go on as before. Two tests hold this down: "a page behind another tab keeps its place in the match in Chrome" and "a page that holds the room behind another tab keeps the match going in Chrome".

### A game on a PC reaches the meeting server

`web.wires.Live(0, "")`, out of Blood's own packages. All pieces were tried together against a real TLS server on 127.0.0.1: 1,800 of 1,800 packets back, middle 4.6 ms, encrypted after 7.7 ms *(measured: native-tls)*.

| Step | With | At most |
|---|---|---|
| 1 look up the name, read this PC's trusted roots | a thread of its own, `names`: `std.sys.Dns.resolve`, `tls.TrustStore.system()` | |
| 2 connect, one address after the other | `Net.connect_start`, `connect_finish` | 3 s each |
| 3 encrypt | `tls.io.Handshake.client_manual`, `advance` | |
| 4 become a WebSocket | `http.WsClient` | |
| 5 talk | `tls.io.Stream.read` and `write`, `http.WsClient.receive`, `has_pending_reply` | |

After 10 s without step 5: `Down`, and `web.Live` calls again later. `http.WsConn` is not used: in a loop that does not wait it showed none of 900 answers *(measured)*.

- **Step 1 can take seconds.** Nobody waits for it, and it cannot be stopped. If the socket is no longer wanted meanwhile, its answer is thrown away. Only the end of the program waits for it. How long that is without a network is open.
- **Roots.** Windows lists only the ones that some program has needed so far, 27 on this PC *(measured)*. So eight are brought along as text in `ask.blood`: ISRG Root X1, X2, YE and YR (Let's Encrypt), GTS Root R1 and R4 (Google Trust Services), SSL.com TLS ECC and RSA Root CA 2022, fetched from their makers. YE and YR are not needed yet, because Let's Encrypt still sends a bridge to X1 and X2 along; a game that is given away now has to work when that ends *(read: https://letsencrypt.org/certificates/, 29 December 2026)*. With them a game knows whoever signs for the tunnels and web servers that people use most: often that is not the owner's choice, and it may change at any renewal *(read: Cloudflare, Caddy)*. A test compares the SHA-256 of each: X1 `96BCEC06264976F37460779ACF28C5A7CFE8A3C0AAE11A8FFCEE05C0BDDF08C6`, X2 `69729B8E15A86EFC177A57AFB7171DFC64ADD28C2FCA8CF1507E34453CCB1470`, R1 `D947432ABDE7B7FA90FC2E6B59101B1280E0E1C7E4E40FA3C6887FFF57A7F4CF`, R4 `349DFA4058C5E263123B398AE795573C4E1313C83FE68F93556CD5E8031B3C7D`, SSL.com ECC `C32FFD9F46F936D16C3673990959434B9AD60AAFBB9E7CF33654F144CC1BA143`, RSA `8FAF7D2E2CB4709BB8E0B33666BF75A5DD45B5DE480F8EA8D4BFE6BEBC17F2ED`, YE `E14FFCAD5B0025731006CAA43A121A22D8E9700F4FB9CF852F02A708AA5D5666`, YR `E57B7E6F150C419102E8D5C055729FF967B9D1A829BF00CEC89CA604EBF4A86F` *(measured: all eight fetched from their makers)*.
- **One UDP socket** serves WebRTC and WebTransport. The first byte of a packet tells them apart: below 64 WebRTC, 64 to 127 and 192 to 255 WebTransport *(read: RFC 9443; the two have not run on one socket yet)*. It opens with the first direct line, not before: a game for one never asks for the network. With `shown` it opens at the start.
- The package `rtc` knows IPv4 only. Over IPv6 a program has the relayed line.

### The wrong build

Blood's usual build for browsers computes some loops wrongly, because LLVM's vector code for wasm has a fault: 22 of 1,390 random loops, none with `BLOOD_CPU=-mno-simd128` *(measured: steam-judge)*. A page built like that would play with others for a while and then disagree about the world. So `b` always sets it, and the page checks itself:

```blood
/// Whether this build computes as the others do. Blood's usual build for browsers does not: LLVM's vector code gets some
/// loops over small whole numbers wrong (measured: 22 of 1,390 random loops, and none with `BLOOD_CPU=-mno-simd128`).
/// One such loop is run here, because a world that computes differently on one machine never agrees with the rest.
pub fn computes_right() -> bool
```

It runs one of the loops that came out wrong and compares it with the same sums made one at a time. If it says no, `web.Live` never calls the meeting server, the door says why, and `dial` ends in `Refused(.Differs)`. The test "a wrong build keeps its door shut" builds a page without the setting and looks.

### Made-up browsers

`pretend.Browser(web, me)` replaces `Pipes`. The real `meeting.Hall` runs inside, without sockets. It has the bad manners of the real ones: a description takes up to a second, what came before `drop` still comes out after it, and tries over WebTransport are held back by Chrome's rule above.

```blood
/// Programs go by number. A test turns the switches while they run.
pub struct Web {
    pub hall: meeting.Hall
    /// Whose socket to the server is down, and whether the server itself is.
    pub cut: Vec<u64> = [], pub down: bool = false
    /// Pairs that find no direct line, as about three of ten do; and lines that die without a word.
    pub apart: Vec<(u64, u64)> = [], pub dead: Vec<(u64, u64)> = []
    /// Who has a public address, and the word in their link. A test puts another word there, as a new certificate does.
    pub public: Vec<(u64, str)> = []
    /// Whose page is behind another tab.
    pub hidden: Vec<u64> = []
    /// Milliseconds one way, and how many of 100 a direct line loses.
    pub socket: u64 = 60, pub direct: u64 = 30, pub lost: u64 = 14
    /// How many tries for a direct line there were between two, of both kinds.
    pub tries: Vec<(u64, u64)> = []
    /// All bytes that went through the server, to look for what must not be readable there.
    pub seen: Vec<Vec<u8>> = []
    priv now: u64 = 0
}
```


## 5 Plain UDP

For a server with a public address, and for people in one house. The caller types or gets an address. Nobody in between knows of it. `rtc`, `webtransport` and TLS are not used here: one small handshake out of `std.crypto` is enough, because both ends are ours.

```blood
/// Plain UDP as one way into a room. `port`: where others reach this program; 0: nobody can, and it only goes to others. `shown`: the address under which
/// others know this machine, such as "203.0.113.7"; "": the addresses that it has in its own network.
pub layer Live(port: u16, shown: str): net.Ways needs { net.Ways, net.Shelf, std.sys.Net, std.sys.Clock, std.sys.Random }
/// The number after "--port" on the command line, or 0: `udp.Live(udp.asked_port(), "")`.
pub fn asked_port() -> u16 needs { std.sys.Env }
/// "203.0.113.7:4433/ABCDEFGHJK" or "[2001:db8::7]:4433/ABCDEFGHJK". The word may be missing: it is only asked of somebody nobody knows.
pub fn place_in(text: str) -> Option<(std.sys.SocketAddr, str)>
/// `shown` "127.0.0.1" or "::1": bound to that address alone, so nothing outside this PC reaches it. That is how tests open sockets. `.None`: the port is taken, or
/// there is no network.
pub fn open_socket(port: u16, shown: str) -> Option<Socket> needs { std.sys.Net }
/// The next packet, and from whom. `.None`: nothing more for now. Its bytes are in `s.came`.
pub fn Socket.receive(mut s: Socket) -> Option<std.sys.SocketAddr> needs { std.sys.Net }
/// At once or not at all.
pub fn Socket.send(s: Socket, to: std.sys.SocketAddr, bytes: [u8]) -> bool needs { std.sys.Net }
```

### Who can be reached

- **`--port 4433`** on the command line: this program listens there on all addresses of the machine, over IPv4 and IPv6 with one socket (an IPv6 socket that hears IPv4 as well *(measured: spike-transports)*; without IPv6 on the machine an IPv4 one). Only then can others come in.
- **Without it** the socket opens with the first call to somebody else, on any free port. So an ordinary game listens nowhere, and Windows has no reason to ask about a firewall *(assumed; open)*.
- **`shown`** `127.0.0.1` or `::1`: bound to that address alone. That is how every test opens sockets.
- A place is `203.0.113.7:4433/ABCDEFGHJK` or `[2001:db8::7]:4433/ABCDEFGHJK`. The word behind the address is a code from `net.new_code`, drawn at each start. No names, only addresses: looking up a name would wait.

**The door**, "Address":

| State | `open` | Sentence |
|---|---|---|
| no `--port` | no | Nobody can come in by address: the game was started without --port. |
| the port is taken | no | The port 4433 is taken by another program. |
| `guests` is `Nobody` | no | Nobody can join just now. |
| `taken` is not below `seats` | no | The match is full. |
| otherwise | yes | Whoever has the address can join. |

`link` is `ADDRESS:PORT/WORD` with `shown`, or with the first address of this machine in its own network. Between two homes somebody has to open the port in the router; the game cannot.

### The handshake

```blood
pub enum Word {
    /// 128, version, `session` (8) drawn by the caller, their start key (32), zeros up to `HI` bytes.
    Hi { session: u64, start: [u8; 32] }
    /// 129, version, `session`, `cookie` (32), badge of the one who is called (128). 170 bytes.
    Cookie { session: u64, cookie: Vec<u8>, badge: Vec<u8> }
    /// 130, version, `session`, `cookie`, badge of the caller (128), `sealed`: the 10 letters of the word, or 10 zeros. 204 bytes.
    Show { session: u64, cookie: Vec<u8>, badge: Vec<u8>, sealed: Vec<u8> }
    /// 131, `session` of the caller, `mine` of the one who is called, `sealed`: nothing, or one byte with a `Why` if they are not let in. At most 42 bytes.
    Ok { session: u64, mine: u64, sealed: Vec<u8> }
    /// 132, the session of the one who gets it, `sealed`: what a line carries, at most `net.LINE` bytes before it was sealed. At most 1,134 bytes.
    Box { session: u64, sealed: Vec<u8> }
}
/// Proof that whoever called gets what is sent to their address: HMAC-SHA-256 with a secret of this program over "blood-net cookie 1", address, port, session
/// and start key. The secret is drawn anew every 30 seconds, and the last one is still good.
pub fn cookie(_secret: [u8], _from: std.sys.SocketAddr, _session: u64, _start: [u8; 32]) -> Vec<u8>
```

| | |
|---|---|
| 1 | The caller sends HI, 1,200 bytes, again after 250, 500 and 1,000 ms |
| 2 | The other side answers every HI with COOKIE, 170 bytes, and **remembers nothing** |
| 3 | The caller checks the badge and sends SHOW: the cookie, its own badge, and the word, sealed. Again after 250, 500 and 1,000 ms, each time sealed anew |
| 4 | The other side checks in this order: the cookie, the limits, the seal, the word, the signature of the badge. OK with nothing, or with a `Why` |
| 5 | OK opens: both have a line, both tell `Open`. Everything after that is BOX |

After 5 s without OK: `Refused(.NoAnswer)`. `leave` with the address ends the calls; a line that stands stays.

- **Proof of address.** A cookie is good only from the address and port, for the session and the start key that it was made for, and for 30 to 60 s: its secret changes every 30 s and the one before still counts. Before it came back, nobody gets more than 170 bytes for 1,200.
- **Proof of who they are.** A sealed word opens only if the caller has the secret behind the badge. OK opens only if the other one has theirs. So nobody can stand in between.
- **The word** is not asked of people in `Sign.seated`, of people whom the host has just introduced, and of anybody when `guests` is `Everybody`. Otherwise a wrong one gets `NotInvited`, somebody in `Sign.banned` `Banned`, and `Nobody` gives `Closed`.
- **A session** is 8 random bytes of each side. A BOX carries the session of the one who receives it, so a line is found without trying keys.
- **A line belongs to one address.** Whoever moves to another network calls again.
- **Again.** When a line to somebody with a seat is quiet or gone, both sides call at the address where the other one was last, after 1, 2, 4 and then every 5 s, as long as they have the seat. Neither needs the word. Both have to call, because a router lets in only answers.
- **Two lines at most** between two starts, as over Steam: if both called, both carry everything; a third one takes the place of the quieter one.
- **Seals are kept** for the last 1,024 starts that were let in. So a SHOW from before opens nothing.
- What does not open or fit is dropped without an answer.

Sizes: 1,101 bytes of a line become 1,125 sealed and 1,134 as a BOX. With 28 or 48 bytes of UDP and IP that is 1,182, and it goes through every network whose packets hold 1,200 *(calculated)*.

**Limits.** A SHOW costs us an X25519, and with the right word a check of a signature as well. So a stranger never gets as far as that. From one address 4 a second are looked at; of an IPv6 address the first 64 bits count. From people whom nobody knows 256 a second in all; those in `Sign.seated` and those whom the host has introduced have 32 a second for themselves. More are dropped; the caller sends again.

**The first byte** of all these packets is 128 to 132. WebRTC begins with 0 to 63, QUIC with 64 to 127 and 192 to 255 *(read: RFC 9443)*. This way has a socket of its own today, and could share theirs.

### Guests find each other

Two guests of one host have no line to each other yet, and the host passes nothing on. So the machine that holds the room introduces them: to each of two people with a seat and a line over this way it sends MEET about the other one, at once and every 15 s.

| Byte 0 | then |
|---|---|
| 16 MEET, on a line, sealed like everything | 4 or 6 (1), address (16, IPv4 in the first 4), port (2), key (32) |

The address is the one from which the host hears them. Both call it at the same time, from the socket on which they speak to the host, so that both routers have seen a packet go out before one comes in. About 7 of 10 pairs of homes can do that *(read: landscape, theirs)*; in one house and with public addresses it always works. For 30 s that key needs no word.

MEET counts only from the machine that `Sign.host` names. Whoever has a line to that key already ignores it. At most 8 such calls run at once. A pair that finds no line has what it has over other ways.

### What Blood gives, and the buffer

`std.sys.Net` has sockets for IPv4 and IPv6, `recv_from` and `send_to` that do not wait, and `local_addrs`. Sending costs about 10 microseconds, receiving 1.2 *(measured: spike-transports)*. When the other end has vanished, Windows gives an error for each packet that was sent there. `Socket.receive` skips up to 64 of them, because good packets may wait behind.

A socket's buffer holds 64 KB: of 20,000 packets at one blow 656 were kept *(measured: spike-transports)*. The room's threads empty it 60 times a second or more, and eight players send far less than 64 KB in that time. A larger one needs `std.os.set_option`, which every package above would have to allow. It stays as it is until a test loses packets here.

## 6 WebTransport

**It works.** A page in the real Chrome 159 and in Edge 159 joins a program written in Blood over WebTransport and plays *(measured: webtransport, 29 December 2026)*. Somebody then tried to break it *(theirs: webtransport-review)*. What they found is worked in here.

**The package is being built already**, on a branch of its own: `webtransport`, the pure `Host`, and `webtransport/visits`, its tests with real browsers on a real socket. This part gives its interface, says how `web.wires` uses it, and what to do when browsers change. What a page and a program do with it stands in [Direct lines over WebTransport](#direct-lines-over-webtransport).

### What there is

- **Blood itself** has no road to it on Windows: its package `quic` calls a C file that has no branch for Windows (issue 3970 of Blood), and `http.h3` knows neither the settings nor the streams of WebTransport *(read: spike-transports)*. Neither is used.
- **`bquic` 0.4.0**, MIT, is QUIC, HTTP/3 and WebTransport written in Blood alone. It is taken as published, unchanged, from Git by its tag:

```blood
.Git { url: "https://github.com/deepso7/bquic", tag: "v0.4.0", path: "pkg/bquic" }      // and "pkg/bquic/h3", "pkg/bquic/wt"
```

- **`webtransport`**, ours, holds many pages on one UDP socket. It has no socket, no clock and no chance of its own.

Nobody from outside has looked through `bquic` or Blood's TLS yet *(read: their own words)*.

```blood
pub enum Mail {
    /// A page is in. `pass` is what its link had after the `?`.
    Came { who: u64, pass: str }
    Packet { who: u64, data: Vec<u8> }
    /// Their line is gone: they left, or were silent for 8 to 10 s. Everybody who came leaves once, but nothing more is told of whom you dropped.
    Left { who: u64 }
}
pub struct Packet { pub to: std.sys.SocketAddr, pub data: Vec<u8> }
/// A `Host` that cannot be.
pub struct BadHost { pub why: str }
/// `entropy` must be 32 bytes that nobody can guess, never used again, and `wall` the date and time. `word` is letters, digits, `-` and `_`.
/// At most `most` lines at once: a limit against floods, not the number of players.
pub fn Host.new(entropy: [u8; 32], wall: std.time.Timestamp, word: str, most: u64) -> Host fails { BadHost }
/// All that a page needs to come in, as one text. `place` is where others find this server, such as "203.0.113.7:4433". Good for 12 days.
pub fn Host.link(h: Host, place: str) -> str
/// Whether a packet can be for a `Host` when other things come to the same socket (RFC 9443).
pub fn is_ours(packet: [u8]) -> bool
/// Takes a packet for which `is_ours` holds.
pub fn Host.take(mut h: Host, now: std.time.Instant, from: std.sys.SocketAddr, packet: [u8])
/// Whether packets for this player can go out now.
pub fn Host.open(h: Host, who: u64) -> bool
/// Players who are in.
pub fn Host.count(h: Host) -> u64
/// One packet, once; `flush` follows it. False: they are not in, it is too long for them, 1,500 bytes wait for them already, or the road to them seems broken.
pub fn Host.send(mut h: Host, who: u64, data: [u8]) -> bool
/// Ends their line, without a word. Nothing more is told of them.
pub fn Host.drop(mut h: Host, who: u64)
/// Once in every step, and after every `send`: puts what is to be sent into `out`.
pub fn Host.flush(mut h: Host, now: std.time.Instant, mut out: Vec<Packet>)
/// Ends all connections without a word, and forgets the keys.
pub fn Host.wipe(move h: Host)
```

- **`most` is no number of players.** Chrome gives a line up a second or more before the `Host` does. So whoever comes back is there while their old line still counts. When the `Host` counted players, a full match turned them away for good *(theirs, in a real Chrome)*. That a match is full says the room alone.
- **`send` keeps little.** What waits goes out before what is fresh. With room for 8 KB 86 old packets came first after 3 s without a road, up to 1.8 s old; with 1,500 bytes it was 14 *(theirs)*. More of them is not worth it: the relayed line carries the same ones.
- **`send` says `false` while the road seems broken**: nothing has come from the page for 40 ms, and 800 bytes are on their way to it. What a break swallows nobody confirms, and the engine takes it to be still on its way. With more of it a page heard nothing for up to 3 s after a break, and then the old packets first. Now a fresh one is there after 69 to 113 ms with 25 ms each way and after 218 to 238 with 60, and no old one before it. If the road loses 5 of 100 packets as well it takes up to 0.9 s, and with 60 ms each way 1.35 s *(all measured in a real Chrome: build-webtransport)*. Only the engine could mend that: it would have to ask again as soon as it hears the page.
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

The finished trial had all this in one file of 88 lines *(measured: webtransport)*.

### How `web.wires` uses it

It holds one `Host` on the socket that it shares with WebRTC. It gives it what `is_ours` says, calls `flush` in every turn and after every `send`, and hands `Mail` on as `Guest`, `Packet` and `Shut`. A program that was not told its public address gives it nothing, and `reachable()` is "".

| | |
|---|---|
| Who can be called | a program that was given its public address and has that UDP port open to the outside: a server. There is no way through a router |
| Who calls | a page that got the link over the relayed line. Nobody asks the player anything *(measured, with a page from https and a server without a name)* |
| To this PC or a home network | Chrome refuses until the player allows it *(measured)*. So a program without a public address offers no link |
| How long a link is good | 12 days, or until the program ends. After 10 days `web.wires` makes a new `Host` as soon as no page is in, after 11 in any case. Whoever loses this line has the others, and gets the new link at once |
| Lines at once | 32 (`most`), so that a flood has an end |
| Handshakes at once | 64, 8 of them from one address, 3 s for each |
| Silence | a page that is closed or loaded again has left at once. One that vanished has left after 8 to 10 s |

A page with a content policy has to name the address under `connect-src` *(read)*. Ours has none.

`Direct.renew` makes the new `Host`. `web.wires` asks once a minute. The date is handed in, so a test can let twelve days pass:

```blood
/// A link is good for 12 days. So there is a new `Host` with another link after 10 days, as soon as no page is in, and after 11 in any case. `pages`: who is in.
/// `true`: it is done, and their lines have ended.
pub fn Direct.renew(mut s: Direct, pages: [u64], now: u64, wall: std.time.Timestamp) -> bool needs { std.sys.Net, std.sys.Random }
```

### What was measured

All of it with the finished trial, in which 8 KB could wait instead of 1,500 bytes.

- A minute with 60 packets a second each way of 20 to 1,100 bytes: 3,600 of 3,600 came and came back, in five runs. 2 ms there and back in the middle.
- 1,100 bytes fit from the first moment. Chrome itself takes 1,211 and drops longer ones without a word.
- With 5 of 100 packets lost each way 534 of 600 came back, with 10 of 100 494. At 20 of 100 only 295 to 391, because the engine holds packets back and `send` says `false`. So this line never stands alone: the relayed one and WebRTC carry the same packets beside it.
- Eight players cost 28 ms of one core a second and 2.9 MB, 32 players 89 ms and 4.1 MB. A handshake takes 0.4 ms. The program grows by 1.9 MB.
- Behind another tab, in a worker, 600 of 600.
- A megabyte of rubbish drew less than 50 KB of answers. During a flood of 300 first packets a page still joined.

### Other browsers, and what would end it

Firefox should work *(assumed: it speaks draft 02 and knows fingerprints since 125)*. Safari 26.4 has WebTransport but not draft 02 *(read)*; there `web_reach` fails at once and the page plays over its other lines. Whether our server's second setting is enough for Safari can only be seen on a Mac.

When Chrome drops draft 02, `bquic` has to follow. The proof that it cannot be done *then* would be the shortest path above failing with the page's own error, and Chrome's network log (`--log-net-log`) showing which setting it misses. These two are "the smallest failing case with its cause" that the plan asks for. No other way depends on this one.

### What is left for `web.wires`

1. The grant `http` to `tls` goes from `workspace.blood`, because `webtransport` names `tls` itself. `web.wires` names `tls.io`, so the grant `http` to `tls.io` goes as well. `pkg lock` refuses them otherwise.
2. Whoever has `webtransport` among its `deps` allows `.Fs`: `tls` declares it. Nothing here reads a file.
3. If `pkg lock` stops with an empty message, `mkdir -p refs/heads refs/tags` in the cached Git mirrors helps *(seen)*.
4. The notice of `bquic` ([Map](#10-map)).


## 7 The server program

A room without a player, on a PC that is always on. The game brings a `main` of a few lines ([The whole](#0-the-whole)); the package `house` does what every server needs.

```
floe-server [--rooms 4] [--port 4433] [--address 203.0.113.7] [--meeting https://play.example.org] [--steam] [--folder FOLDER]
```

```blood
/// What the command line of a server says:
///
///     floe-server [--rooms 4] [--port 4433] [--address 203.0.113.7] [--meeting https://play.example.org] [--steam] [--folder FOLDER]
pub struct Plan {
    /// 1 to 64.
    pub rooms: u32 = 1
    /// The first of the UDP ports. Each room has two: one for people who come by address, the next one for pages. 0: nobody comes in by address.
    pub port: u16 = 0
    pub address: str = ""
    pub meeting: str = ""
    pub steam: bool = false
    pub folder: str = "."
    /// Which room this process holds. 0: it is the parent.
    pub room: u32 = 0
}
/// `Err`: a sentence about what is wrong with the command line.
pub fn plan(_args: Vec<str>) -> std.Result<Plan, str>
/// The folder in which one room keeps its key: "FOLDER/room-2".
pub fn Plan.own_folder(p: Plan) -> str
/// Where people reach this room by address: with `--port 4433` room 1 has 4433, room 2 has 4435.
pub fn Plan.own_port(p: Plan) -> u16
/// Where pages reach this room directly: the port after that. 0, any, as long as nobody was told an address.
pub fn Plan.page_port(p: Plan) -> u16
/// The parent. `app` is the number of the game on Steam: a server with `--steam` needs it around its rooms before Valve's library starts.
/// Starts this same program once for each room with `--room N` behind its own arguments, all of them in one job (`own_group`), and
/// starts one again that has ended: after 1 second, then 2, 4 and so on up to 60, and after 1 second again once a room has stood for 10 minutes. On Ctrl+C, which
/// the rooms get as well, it waits 5 seconds for their goodbyes and returns. If it ends in any other way, the system ends the rooms with it.
pub fn keep(_p: Plan, app: u32 = 0) -> u8 needs { std.sys.Clock, std.sys.Env, std.sys.Process, std.sys.Signals, std.sys.Stdio }
/// What a child does: it holds one room as long as it lives.
///
///     house.hold(plan) { mut life => play(mut life) }
///
///     fn play(mut life: house.Life) needs { net.Net, std.sys.Clock, std.sys.Signals, std.sys.Stdio, std.tasks.Tasks } {
///         net.play(World.new(), seats: SEATS, player: false) { mut room =>
///             room.admit(.Everybody)
///             while life.goes_on(room.players().len()) { life.tell(room.doors()); room.step(Pad.default()) }
///         }
///     }
/// `play` is a function of its own: Blood 0.0.26 refuses `net.play` right inside the block of `hold`.
pub fn hold<R>(p: Plan, work: (mut Life) -> R from { work }) -> R needs { std.sys.Signals }
/// Waits until the next tick is due. `false`: Ctrl+C was pressed; or nobody is here and this process holds more than 512 MB, which it never should: then a fresh
/// one takes over. `players`: how many have a seat.
pub fn Life.goes_on(mut l: Life, players: u64) -> bool needs { std.sys.Clock, std.sys.Signals }
/// Writes down how others get in, whenever that has changed: "room 2  Steam: steam:90071992547409921/ABCDEFGHJK".
pub fn Life.tell(mut l: Life, doors: Vec<net.Door>) needs { std.sys.Stdio }
```

### One process, one room

In Blood a trap, such as a sum that overflows, ends the whole process. So a room is a process of its own: whatever goes wrong in it takes no other match along, and each has its own memory, sockets and threads. A process with all ways takes some 5 to 10 MB *(assumed; WebTransport with 8 players took 2.9 MB)*.

- **The parent** holds no room. It starts itself once for each room with `--room N` behind its arguments, all children in one job, so that Windows ends them with it.
- **A child that ends** is started again: after 1 s, then 2, 4 and so on up to 60, and after 1 s again once a room has stood for 10 minutes. The parent writes `room 2 ended with 101, again in 4 s`.
- **Ctrl+C** reaches the parent and the rooms. A room says goodbye, the match goes on among its players, and the process ends. The parent waits 5 s for all. The rooms start with `stdout: .Inherit, stderr: .Inherit, own_group: true` and never `detached`: so they are in the parent's console, and Ctrl+C gets there. A child that inherits none of its three streams gets a hidden console of its own *(read: `std/sys/win_process/spawn.blood`)*.
- **A room lives as long as its process.** One match follows the other in it, and its links stay the same, until somebody is banned: then the meeting server gives it a new code. A new process has a new word, a new code and a new Steam number, and prints them.
- **The match of a room that fell over** goes on among its players as after any crash of a host. The new process does not go back into it: it opens a new room.
- **Two folders cannot be one**: each room keeps its key in `FOLDER/room-N`.

| `--port 4433` | for people by address (UDP) | for pages directly (WebTransport) |
|---|---|---|
| room 1 | 4433 | 4434 |
| room 2 | 4435 | 4436 |
| room N | 4433 + 2 (N - 1) | one more |

What is wrong with the command line is said in one sentence, exit code 2: `--rooms takes a number from 1 to 64.`, `--port takes a number from 1 to 65535.` (and 2 x rooms ports have to fit above it), `--address takes an address such as 203.0.113.7.`, `--meeting takes an address such as https://play.example.org.`, `There is no "--foo" here.`

### How players get there

| Way | What the server prints | Who can use it |
|---|---|---|
| Steam | `room 1  Steam: steam:90071992547409921/ABCDEFGHJK` | a PC with Steam, with a ticket. Their friends come after them with "Join Game" |
| Meeting server | `room 1  Link: https://play.example.org/#ABCDEFGHJK` | pages, and every PC |
| Address | `room 1  Address: 203.0.113.7:4433/ABCDEFGHJK` | every PC |
| WebTransport | nothing: pages get the link over the relayed line | pages, if `--address` is a public one |

A way that is not open prints its sentence instead. A server stands in no list of open matches and is not found by quick match: its links are what you give to people. The word behind the address is only needed as long as the game does not let everybody in.

Steam players are checked by ticket ([A server with tickets](#a-server-with-tickets)). For a real one `--steam` asks a person once for a `yes`.

### Memory

- Nothing below the room keeps anything of somebody who has left: lines, peers, members, tickets and calls go with them. What stays are the last 1,024 seals of each way, 200 bytes each, and the bans of the match.
- Blood's own server and the package `rtc` hold still: 3,156 KB after 400 visitors and 3,288 KB after 4,000; 4,028 KB after 100 WebRTC players and 4,112 KB after 500 *(measured: churn)*.
- An empty room whose process holds more than 512 MB ends, and a fresh one takes over. That is a net under a mistake, not a way to hide one: the acceptance run reads the memory of one process from outside after every 100 of 1,000 matches, and the last number may be at most 256 KB above the one after 200.


## 8 Strangers

Whoever is not in the match, and whoever is and means harm. Everything here is a rule from the parts above, put together by what somebody might try. "Tested by" names the test in [part 9](#9-tests).

### Floods

| Over | What it costs them, and what holds it | Tested by |
|---|---|---|
| Steam | Valve's relay takes the packets. A call from a stranger waits 5 s and is closed; 16 at most, on a server 32, and for one more the oldest goes | "a stranger's call is not answered, and seventeen of them do not keep a friend out" |
| The meeting server | 1,500 messages and 512 KB a second for each connection, 4,096 connections, one room for each. What goes to a slow one is left out, never kept | "a connection that sends too much loses only its own messages" |
| UDP | HI costs us one HMAC and 170 bytes and leaves nothing behind. Of SHOW 4 a second from one address and 256 from all strangers are looked at. People with a seat have their own share | "ten thousand first words leave nothing behind", "whoever has a seat gets in while strangers knock without end" |
| WebTransport | 64 handshakes at once, 8 from one address, 3 s each; from half of them on newcomers have to prove their address first. Room for eight times as many connections as one address can have. Eight addresses can still keep newcomers out for as long as they go on, seven cannot; five are enough for somebody who can also write the addresses of others on packets *(measured: build-webtransport)*. Newcomers play over the relayed line meanwhile. 32 lines at once | the tests of `webtransport` |
| Any line | 16 that have not greeted, 5 s each. From one line 1,000 packets a second. A way that has much to tell takes turns with those below it, and in one call of `next` at most 1,024 things are looked at | "sixteen silent lines at the door, and the next one still gets in", "a way that floods does not starve the others" |

**What nothing here helps against:**

- A flood that fills somebody's internet connection, or the 64 KB in front of a socket. This way stands still, and the others go on as far as they come over another connection.
- Somebody who holds all 4,096 connections of the meeting server. It cannot tell visitors apart, because all of them come through one tunnel. The tunnel can, and is the place for a limit by address. Direct lines and Steam go on.
- Somebody with 64 addresses and more who sends SHOW without a pause. Newcomers by address have to wait, or come over another way.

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
| WebTransport | as QUIC prescribes, at most three times as much. A megabyte of rubbish drew less than 50 KB *(measured)*. Neither a first packet nor a forged address nor any of 12,000 pieces of rubbish drew more than three times its size *(theirs: webtransport-review)* | |
| A card for WebRTC, from somebody in the room of the meeting server | up to 12 places, and we knock at each | about 10 small packets for each place within the 8 s of a try *(calculated from the package's pace)*. The next try waits longer each time |
| MEET, over UDP | one address | 4 packets of 1,200 bytes. Only from the machine that holds the match |
| The meeting server | everything there is TCP and TLS: nobody can write another address on it | |

### Somebody takes another's place

| They try | Why it fails |
|---|---|
| to send with another's Steam id | the id comes from the line, by Valve's word, never from a packet |
| to say in a greeting that an id is theirs | ids from a greeting count only against them, for bans, and never appear in `Who.ids` |
| to copy a badge, which everybody in the room sees | they cannot seal anything with it. The others see a member who never says a word that opens |
| to copy a start number | the line is joined to a peer only if each proven id stands in the other line's greeting |
| to push somebody out of the meeting room with their badge | only a good ticket makes the old connection go, and a ticket is only sent to its owner |
| to use a Steam ticket that they got from somebody | it is made for the one who asked, good once |
| to answer in the place of a server by address | COOKIE can be faked, OK cannot: it has to open with the secret behind the badge |
| to repeat a SHOW or a whole match that they recorded | the seal of that start is still known, and its counts are used up |
| to come back after a ban with another account and the same copy of the game | the owner of the copy is banned as well: the room sends the borrower out as soon as Steam has named them |
| to come back after a ban with a new browser key | the code is a new one. Whoever gets the new link from a friend is a new person to us |

Two things that nothing prevents and that a game should show plainly: a changed game can call itself "Ann", and a new key costs nothing.

### Somebody in the match

- **A member of the meeting room who changed their program** can send others nonsense on their own line, and nothing else. If they have been there the longest, they are the keeper and can shut the door or throw others out of that room. Direct lines and Steam go on. If they throw out the machine that holds the match, that one makes a new room by itself, and the others follow its greeting there.
- **A link for WebTransport** is called only if it leads to an address of the internet (`may_reach`). So no member can make a browser ask its player for permission, or knock at the router in their home.
- **Whoever runs the meeting server** sees which keys play together and when, how much they send, and can cut the relayed line. They cannot read, change or repeat a packet.
- **Addresses.** Players with a direct line over WebRTC or UDP can find out each other's address. Over Steam only if both have allowed it there. Over the relayed line nobody can.
- **A dishonest host** can send a world whose sum is right and whose values make the rules of the game overflow. In Blood that ends the guest's program *(seen in the trial of the room with one wrong byte)*, and no way can tell. So this is a rule for every game: a tick begins by bringing every number of its world into its bounds. Floe does it, and its test feeds it random worlds (`game.md`).
- **A guest who claims to be the host** gets nothing: MEET, places and the sign are taken only from the machine that the room has named. Whoever is on the way into a match does take a place from anybody they meet there, but they go nowhere until a room has given them a seat.


## 9 Tests

### How they run

| Kind | How | How the name shows it |
|---|---|---|
| pure | bytes in, bytes out | |
| on made-up time | several programs in one `pretend.Town`, our real ways over `pretend.Steam` and `pretend.Browser`. Never sleeps | |
| over a made-up network | `udp.Live` over `std.sim.SimNet` with loss, delay and cut lines | |
| real sockets | on this PC only, waits for an event with a time limit, never for a fixed time | ends in "on 127.0.0.1" or "on ::1" |
| real browser | as below, `@tag("browser")` | ends in "in Chrome" or "in Edge" |

The tag is there to run these alone. `blood test` without a filter runs them all, and nothing is ever left out of it.

**No test opens a real Steam session**, needs an account, a name on the internet or a sound.

**A test with a browser** is one program that holds the browser in front, and a child process for everything else:

```blood
provide { std.sys.Host, http.LiteralLookup, browser.Browser.Live(.Chrome) } { .. }
```

A `fork` can hold neither that layer nor Blood's web server *(seen: browser-lines)*. So the server and every player without a page are children, each in a job of its own (`own_group: true`): `out/meeting.exe --folder out/trial --port 0 --keep out/tests/NAME` and `out/trial.exe --meeting ADDRESS`. This holds for every test under [Browsers](#browsers) and in `ways/program_tests.blood`.

- The test reads the address from the first line of the server, and the link from the first lines of a player.
- The programs are built earlier in the same run. One that is not there: "out/trial.exe is missing. Was it built, or has Windows Defender taken it away?"
- No test names a port. The server gets `--port 0` and says which one it has. For `--port` of a player the test opens a UDP socket on 127.0.0.1 with port 0, reads its number, closes it and passes the number on.
- **What went over which way is counted**, printed and compared: in a program by `trial.Counted`, in a page by the first script, which wraps `send` of `WebSocket.prototype` and `RTCDataChannel.prototype`. A test in which too little went over the way it names has failed.
- Edge gets the same test function as Chrome.

`trial` is two programs without a game: `out/trial.exe` and a page in `out/trial`. Each says 300 bytes to everybody 60 times a second and reports what it heard from whom, how much came twice, and the longest gap. So `web.js` and all ways are tried before there is a game. Ten minutes with the game itself are in `game.md`.

```blood
/// In each turn it says one numbered packet to everybody it knows, and it counts what comes. It has no room. So it takes the first who comes after a `dial` for the
/// host, and puts up a sign that says so.
pub struct Talker { turns: u64 = 0, others: Vec<Other> = [], pub news: Vec<str> = [], sign: net.Sign = net.Sign { guests: .Invited, seats: 8 }, on_the_way: bool = false }
/// Somebody else. `gap`: the longest time in which nothing came, in milliseconds. `twice`: packets that came again, over another line.
pub struct Other { peer: net.Peer, pub name: str = "", pub ids: Vec<str> = [], pub said: u64 = 0, pub got: u64 = 0, pub twice: u64 = 0, pub gap: u64 = 0, newest: u64 = 0, seen: u64 = 0, last: u64 = 0 }
/// What one line has carried, packets of the room only. The number of a line: `way` 1 Steam, 2 Link, 3 Address, and the way's own number for it.
pub struct Count { pub line: net.Line, pub came: u64 = 0, pub went: u64 = 0 }
/// It stands right under `net.Lines` and changes nothing.
pub layer Counted(move counts: Shared<Mutex<Vec<Count>>>): net.Ways needs { net.Ways }
```

Tests that need more than one way live in a package `ways`, which holds nothing else: `pretend` depends on `net`, `steam`, `web` and `meeting`, so theirs cannot.

"Bug" is what somebody plants to see the test fail. Those in **bold** go into `tools/accept`, into the file of the part that brings the test: `tools.blood` there shows how. The hunt for them calls each test by its name alone, in a fresh copy of the repository. So no name stands twice in the whole repository, and the test of a bold one needs no program that was built before.

### Pure

| Test | Shows |
|---|---|
| **`net/keys_tests.blood`** | |
| a sealed packet opens at the other end, and only once | **Bug: a count that opened is not marked** |
| a packet 1,023 behind still opens, one 1,024 behind does not | Bug: one off |
| the largest count there is ends nothing | Bug: `count + LATE <= newest` |
| a changed byte anywhere does not open | random bytes, random places |
| a badge that its key has not signed is none | Bug: the signature is not looked at |
| **`net/greeting_tests.blood`** | |
| a greeting comes back as it was written | random names, ids, places |
| greetings of any bytes are read or refused | random bytes, and true ones cut, lengthened and changed. Bug: a length is believed |
| **`net/shelf_tests.blood`** | |
| two programs in one folder are two players | the lock. **Bug: it is not looked at** |
| the key is the same at the next start | |
| a code is read as people type it | lower case, spaces, "-"; not with an O, not with 9 letters |
| **`steam/letters_tests.blood`** | |
| every record that we read comes out of Valve's bytes | for each number in `steam.knows`, filled at Valve's places for both packings. Bug: two neighbours swapped |
| a record of another size is not read | comes as `Word.Other` |
| what starts a game holds one place or none | `wish_in` with both forms, with an address, with rubbish in front. **Bug: an address is taken** |
| no number of Valve's is typed by hand | reads `steam/*.blood` and `pretend/steam.blood`: none of the numbers of a callback stands there |
| **`web/card_tests.blood`, `web/words_tests.blood`, `web/sums_tests.blood`** | |
| a browser's description becomes a card and comes back | texts of a real Chrome and a real Edge. **Bug: names in `.local` are left out** |
| cards and descriptions of any bytes are read or refused | |
| what games and the meeting server say of any bytes is read or refused | |
| a link to another server is no place | |
| a page calls no link that leads into somebody's home | 192.168.1.1, 10.0.0.1, 127.0.0.1, `::1`, `fe80::1`, a name, `http://`, 63 digits, a digit that is none. From a page of this PC 127.0.0.1 is well. Bug: the address is not looked at |
| this build computes right | |
| **`meeting/hall_tests.blood`** | |
| everybody hears of everybody, whoever was there first comes first | |
| nothing goes from one room into another | random words of 40 connections in 5 rooms. Bug: a member's number is looked up in the wrong room |
| a wrong code costs its sender a second and nobody else anything | 4,000 connections guess without a pause, and a friend with the right code is in at once. **Bug: the answer to a wrong code comes at once.** Bug: the wrong ones of all are counted together |
| a thousand quiet visitors are 20,000 looks a second | counts what `Hall.due` names. Bug: everybody in every round |
| a connection that sends too much loses only its own messages | |
| a ticket opens a shut door, and makes a room again that has gone | **Bug: the server knows no such room and says so** |
| a ticket is worth nothing with another key | **Bug: the key is not in it** |
| whoever is thrown out does not come back, and the old code is dead | |
| only the keeper shuts the door and throws out, and the next one takes over | Bug: anybody may |
| a room goes with its last member | with its bans. Ten thousand rooms one after the other leave nothing behind |
| any bytes from anybody end nothing | |
| **`house/house_tests.blood`** | |
| a command line that is wrong is told in a sentence | all of them |

### Lines, over two ways at once

`ways/lines_tests.blood`, on made-up time.

| Test | Shows |
|---|---|
| a packet goes out on every line of a pair | Steam and the relayed line; each is cut in turn and nothing is missing. **Bug: only the oldest line is used** |
| two lines of one start are one peer | one `Came`, one name, both ids. Bug: each line is a peer |
| a start number that somebody copied joins nothing | **Bug: only the number is compared** |
| a greeting is repeated until it was answered | the first 20 packets are lost. Bug: it is said once |
| another game, an older one and a newer one are told so | both sides. Bug: older and newer are swapped |
| somebody with another version in the lobby keeps nobody out | their greeting fails first, the host's comes 2 s later |
| a banned player gets in by no way | three ways, two ids. **Bug: only the first id is compared** |
| whoever comes back within a minute is the same peer, and later another one | |
| a room that is opened after `shut` is somebody new | another start number, also before the first `next`, and the others see another peer. Nothing from before the end comes up. Bug: the number stays |
| a goodbye on one line is a goodbye on all, a closed line is not | Bug: the old line of a pair is closed with `Goodbye` |
| a program that stood still does not take its own pause for silence | 90 s of sleep. **Bug: the pause is counted whole** |
| a way that floods does not starve the others | **Bug: a way's own things always come first** |
| a player who sends without end fills only their own share | |
| a refusal is told only for the place that this player asked for | |
| only the host leads others to another place | Bug: a place in anybody's greeting is dialled |
| a `dial` closes nothing until the new sign stands | two matches, and one who goes from one to the other. The old one hears them until `part`. **Bug: `dial` says goodbye first** |
| a `dial` to where this player is already says so at once | `Refused(NoAnswer)` in the same step, and no place is left |
| whoever was refused is back where their match is | refused by the way, and by the room, which puts up its old sign again. Bug: only the way that was asked goes back |
| whoever leaves a match leaves its lobby and its room | by `dial` and by a goodbye, with the new sign before it or after it. Not whoever stays behind as the last one. **Bug: only `shut` leaves** |
| a host who goes to another match leads nobody after them | their greeting names the new places, and the guests' sign names them for half a second more. **Bug: a guest follows at once** |
| a `dial` to somebody who is at the door already leads into their match | both had a line before it. Bug: only a peer that came after the `dial` counts as new |
| whoever was banned here can still take this player into their own match | Bug: the bans of the old sign are asked on the way |
| two who are on the way to the same match do not lead each other astray | both dial at the same moment. Bug: places are named during a `dial` |
| an invitation into a lobby leads to a host who is a page | the greeting of another guest leads into the room of the meeting server |
| whoever was refused and stays at the line is let go after 30 s | |
| a program that ended without a goodbye goes back by itself | with its shelf kept, within 5 minutes. Not after a goodbye, not in a server, and an invitation comes first. Bug: a goodbye does not empty the entry |
| sixteen silent lines at the door, and the next one still gets in | |

### Steam, over the stand-in

`ways/steam_tests.blood`, on made-up time. At the end of each `Valve.broken` and `Valve.clean()` are empty.

| Test | Shows |
|---|---|
| two people over Steam hear each other | in the stubs already |
| an invitation through Steam's window brings a friend in | |
| without Steam's window the friends list invites | Bug: the window is asked for once and never again |
| Join Game brings a friend in while their game runs | with a lobby (333) and with a text (337) |
| Join Game starts the game and brings a friend in | both command lines, and Steam ready only 5 s later. **Bug: the wish is dialled once and lost** |
| one click is one wish | Steam tells of it in two ways |
| a lobby that does not let us in says why | all answers from 2 to 15, each with its sentence |
| a lobby that is left by its last member is no match | also when two accept each other at the same moment |
| the door says ready only when the relay is | both orders of the two answers. **Bug: the lobby is enough** |
| every lobby Steam ever let us into is left, also a late one | **Bug: an answer that nobody waits for is dropped** |
| friends see Join Game while the room is open and nothing after | after `Nobody`, `leave`, `shut`, `dial` and the end. **Bug: only the host clears it** |
| the lobby's places follow the room after every coming and going | the example in part 2. **Bug: they are set once** |
| the kind of the lobby follows the sign | `Nobody` lets nobody in, invited or not |
| Steam wants a break, and the game tries again | |
| the id of a player comes from the line | they claim another one in the greeting (`pretend.Claims`). **Bug: ids of the greeting are shown** |
| somebody in the lobby is let in although Steam tells of them late | 2.5 s. Bug: refused at once |
| a stranger's call is not answered, and seventeen of them do not keep a friend out | |
| two guests have a line of their own | the host's PC is cut off, they still hear each other. Bug: only the host is called |
| a dead line is replaced while the other carries on | |
| a player who starts again gets in at once | two dead lines stand in the way. Bug: a third call is refused |
| a guest who falls silent comes back into their seat | without a network for 20 s and for 90 s. The line stands again within 16 s. Bug: nobody is called any more after `Left` |
| the host leaves and the lobby stays the door | another machine writes the data now. Bug: only who holds the room writes |
| Steam closes in mid-match and opens again | the match goes on over the relayed line, then back over Steam. **Bug: an old number is used after the end** |
| Steam offline for a minute ends nothing | |
| a PC that slept for a minute finds its lines again | |
| the other ways go on while Steam starts | real time, two threads, a start that takes half a second |
| a game without Steam plays on and says why | every `NoSteam` with its sentence, and no second look where none helps |
| a full queue leaves packets out and never makes them late | `choked`: nothing older than 50 ms arrives. **Bug: the queue is not looked at** |
| whoever is removed hears it and may come back, whoever is banned may not | packets still reach them for 3 s after the ban. Bug: the line ends with the sign that brings it |
| a ban holds for the owner of a borrowed copy | **Bug: the owner is not put into `Who`** |
| a bad ticket ends the line, a missing answer does not | |
| open matches of this game are listed, others are not | strangers in the same game number |
| quick match brings two lonely players together | in both orders of their numbers. **Bug: both move** |
| quick match goes on when a match refuses | |
| a server lets in whoever has its word and a ticket | not without the word, not with a bad or a used ticket. **Bug: the line opens before the ticket** |
| silent callers do not keep anybody out of a server | 40 of them, without an end. Bug: the newest is turned away |
| two guests of a server have a line of their own | |
| an achievement is marked once, also when Steam says no at first | |

### The meeting server and pages, made up

`ways/web_tests.blood`: the real `meeting.Hall` and the real `web.Live`, on made-up time.

| Test | Shows |
|---|---|
| two pages meet by a link | and a third that typed the code |
| the relayed line carries on when there is no direct one | |
| the relayed line carries on when the direct one dies without a word | not one packet more than usual is missing. **Bug: the relayed line rests while a direct one stands** |
| a direct line is tried again until it stands, and not too often | at most 40 tries of each kind in an hour, although `renew` is asked every 5 s. Bug: every `renew` begins one |
| a page is back on its way to a server soon after the road is | over WebTransport, away for half a minute, 2, 8 and 15 minutes: back within 110 s, and within 10 s if the relayed line was away as well. **Bug: a try ends after 10 s and the next one follows at once**, and Chrome's rule keeps the page out |
| whoever comes back has one line to a server, not two | the page is back before the program has noticed that it was gone. **Bug: the older line stays** |
| a pass is good for three minutes | an older one and an invented one end the line. Bug: the age is not looked at |
| a server whose link changed is found again | the old one leads nowhere any more, and the new one came at once |
| nobody is called any more after a goodbye | while the pause before the next try ran, and while a link was waiting. Bug: the try comes all the same |
| a try that comes to nothing leaves nothing behind | the numbers of all old lines are dropped |
| the meeting server stops for half a minute and nobody loses their place | restarted with the same secret. **Bug: the ticket is not shown** |
| the meeting server reads nothing | none of the names, ids and packets stands in `Web.seen` |
| a ban over the meeting server makes the old link useless | everybody else has the new code |
| a page that was loaded again is back in its place, also through a shut door | |
| whoever leaves a room says goodbye there first | to a player who can be reached over the meeting server only: they hear `Goodbye`, not silence. **Bug: the old socket ends at `leave`** |
| a page behind another tab says so | |
| a link that is opened while its sender is away leads in when they are back | the sender's socket has gone, and their room with it. **Bug: the way asks once** |
| a door that opens again has its old link, also after the page was loaded anew | Bug: a new room each time |
| whoever waits alone is back in their room 30 s after their line has died without a word | **Bug: only a room with others asks** |

### Sockets

| Test | Shows |
|---|---|
| **`udp/udp_tests.blood`**, the first eight over a made-up network | |
| the first answers are smaller than the questions | random orders of packets. **Bug: a short HI is answered** |
| ten thousand first words leave nothing behind | |
| a cookie is worth nothing from another address or a minute later | **Bug: the port is not in it** |
| a first word that somebody recorded opens nothing | |
| the word is asked of strangers, not of people with a seat | |
| whoever has a seat gets in while strangers knock without end | 300 addresses, 4 SHOW a second from each. Bug: one limit for all |
| a guest whose network was away for 90 s is back without the word | |
| a road that loses, doubles and delays | 10 of 100 lost, a minute. The line stands |
| two players by address on 127.0.0.1, two players by address on ::1 | two tests |
| two guests of one host find each other on 127.0.0.1 | the host goes, they still hear each other |
| a port that is taken is told at the door on 127.0.0.1 | |
| **`web/wires/wires_tests.blood`** | |
| a game reaches the meeting server over TLS on 127.0.0.1 | a small root and a leaf signed by it, made in the test |
| a certificate that nobody vouches for is refused on 127.0.0.1 | |
| the second address of a name is tried on 127.0.0.1 | `::1` first, where nobody listens |
| looking up a name holds nobody up | a made-up `std.sys.Dns` that takes 300 ms; no call takes more than 20. **Bug: the thread is joined at once** |
| the roots are those of their makers | SHA-256 of all eight |
| two games find a direct line over WebRTC on 127.0.0.1 | |
| a program that runs for twelve days has a new link in time on 127.0.0.1 | the date is made up. Ten days and a second later if no page is in; with one in only after eleven days, and that page has heard it at once. **Bug: it waits until nobody is in** |
| **`webtransport`**, **`webtransport/visits`** | come with the package: without a socket, and with the real Chrome and Edge on 127.0.0.1 |
| **`house/house_tests.blood`**, beside those of the command line and of `Life` | |
| a room of a server with Steam finds the number of the game around it | a child of a plan with `--steam` finds `SteamAppId` and `SteamGameId`, one without finds neither |
| **`ways/program_tests.blood`** | |
| a room that falls over takes no other with it on 127.0.0.1 | a server with two rooms, a player in each. The test ends one child by its number. The other player notices nothing, and a new room stands |
| Ctrl+C lets every room say goodbye on 127.0.0.1 | |
| only programs can open Steam | reads all manifests and sources: who names `steam.session` has an `entry` and no test, and none of the four calls stands anywhere else |

### Browsers

`ways/browser_tests.blood`. `first` is the script that runs before the page's own.

| Test | How, and what it shows |
|---|---|
| a page and a game hear each other for a minute in Chrome, .. in Edge | joins by link. At least 99 of 100 packets each way, no gap above 250 ms, and packets came twice: both lines stood |
| two pages hear each other for a minute, one in Chrome and one in Edge | |
| without WebRTC the relayed line does it alone in Chrome, .. in Edge | `first` takes `RTCPeerConnection` and `WebTransport` away. No packet comes twice, and every one came over the WebSocket |
| the meeting server stops and starts again in Chrome | the child is ended and started with the same `--keep` and port. The match goes on over WebRTC, and then the relayed line stands again |
| a page behind another tab keeps its place in the match in Chrome | `Page.hide()` for 20 s. No gap above 1 s |
| a page that holds the room behind another tab keeps the match going in Chrome | the same with the page as the one that opened it |
| two tabs are two players in Chrome | two keys. Loaded again, the first one has its own again |
| a page joins a program directly over WebTransport in Chrome, .. in Edge | `first` takes WebRTC away. The page gets the link over the relayed line, and then the meeting server is ended: for a minute everything comes over WebTransport alone |
| WebRTC and WebTransport share one socket in Chrome | both stand to the same `trial.exe` |
| a wrong build keeps its door shut in Chrome | the same page built without `BLOOD_CPU` |
| a new build is loaded at once in Chrome | the same address, another folder: the browser asks and gets the new module |
| with fingers the newest tab is the player in Chrome | the first tab says that the game goes on in another one, and gives up its seat. The second has its key |
| with Chrome's coming question the relayed line does it alone in Chrome | Chrome with `--enable-features=LocalNetworkAccessChecksWebRTC` and `--ip-address-space-overrides=127.0.0.1:PORT=public`, with the page's port, so that the page counts as one from outside |
| the page's module asks for nothing that the two scripts do not offer | reads the imports of both modules, that of `trial` and that of Floe. No browser |
| a page that does not look for a while finds the newest packets in Chrome | for this row and the next two the test calls `web.js` itself, with a memory of its own, and holds a `webtransport.Host` in its own program. 3,000 packets come and nobody looks: then there are the newest 1,024. Bug: the list keeps everything |
| a page that leaves while a try waits does not come in afterwards in Chrome | the `Host` hears nothing until the page has left. Bug: the try is forgotten, but not closed |
| a link without a fingerprint is a line that is gone in Chrome | 63 digits, letters that are none, nothing behind the `#`. Bug: what is no digit counts as 0 |

### The tour

In the acceptance run line 4 of the plan has one check: the program `out\whole.exe --tour`. The tests above are for whoever changes something. The tour goes through all twelve words in one go, on made-up time, with whole games of Floe over `steam.Live` and `steam.Serve` on the stand-in. Everybody has the meeting server as a second way. People act through the game's menu, and what they do in Steam's own windows is a call of `Valve`.

A round, in this order. Four people fit into a match.

| | Words | What happens | It counts when |
|---|---|---|---|
| 1 | lobby | Ann opens her match to her friends | her lobby is for friends and has four places, her door says "Friends can join.", and they read `+connect_lobby` in her status |
| 2 | Invite | she opens Steam's window, and Ben accepts: `accept(2, 1)` | he sits with her |
| 3 | Join Game with the game running | Cem plays alone against bots and presses "Join Game" on Ben: `accept(3, 2)` | he sits with them, and his own lobby is gone |
| 4 | and closed | Dora's game is closed, and she presses "Join Game" on Ann: `accept(4, 1)`. The text comes on Steam's command line in one round, on the ordinary one in the next | she sits with them, and the lobby has no free place |
| 5 | achievements | they play a match to its end | the name stands once for the winner in `Valve.unlocked`, and for nobody else |
| 6 | Steam closing in mid-match | in the next match Ben's Steam is closed for 10 s | the match goes on, nobody's picture stands still, and then packets come over Steam again |
| 7 | identity | Dora leaves. Eve comes, and her program says that she is Ben (`pretend.Claims`) | she sits with her own id and her own name, and Ben still has his seat |
| 8 | kick | Ann removes her | she reads "You were removed from this match.", and gets in again |
| 9 | and ban | Ann bans her. She tries again, and then Gil, who plays Eve's copy (`borrowed`) | both read "You cannot join this match.", and 5 s later neither has a seat |
| 10 | quick match | Fay and Hal press "Anybody", two games with nobody else in them | they sit in one match |
| 11 | public lobbies | Ida's program asks `Net.rooms()` | Fay's and Hal's match stands there with 2 of 4 seats. Ann's does not, and none of the strangers' |
| 12 | dedicated server tickets | a server's room stands. Ida goes to its link, and so does Jon, whose ticket is no good (`bad`) | Ida sits there, and Jon reads "Steam could not confirm who you are." |

Then everybody closes their game. `broken` is empty, `clean` is true for all of them, and of every settled tick that two players of a match had, both had the same world.

**20 rounds**, each with a seed of its own from which the `Habits` are drawn: every time between nothing and three times its usual value, the two answers in either order, up to 30 of 100 packets lost. The program prints one line for each of the twelve words, such as `identity 20`, and one at the end: `rounds 20, worlds compared 48123, different 0, broken 0`. The check demands 20 for each word, at least 1,000 worlds compared in a round, and nothing different or broken. `whole.exe` is a part of the game; its other commands are in `game.md`.

### What stands behind the words of the plan

Which tests to run after a change, word by word. Line 4 and what else in the plan is decided below the room.

| Words | Test |
|---|---|
| Invite | an invitation through Steam's window brings a friend in; without Steam's window the friends list invites |
| Join Game with the game running | Join Game brings a friend in while their game runs |
| and closed | Join Game starts the game and brings a friend in |
| lobby | the door says ready only when the relay is; every lobby Steam ever let us into is left; the lobby's places follow the room; the host leaves and the lobby stays the door |
| identity | the id of a player comes from the line; a stranger's call is not answered |
| kick and ban | whoever is removed hears it and may come back, whoever is banned may not; a ban holds for the owner of a borrowed copy |
| public lobbies | open matches of this game are listed, others are not |
| quick match | quick match brings two lonely players together; quick match goes on when a match refuses |
| dedicated server tickets | a server lets in whoever has its word and a ticket |
| achievements | an achievement is marked once |
| Steam closing in mid-match | Steam closes in mid-match and opens again |
| Every Valve record | `b run records.main`: every record, number and function that we declare, the four calls of `steam.session` among them, and every name of Valve's that stands in `steam` as a text; every record that we read comes out of Valve's bytes |
| over WebSocket alone | without WebRTC the relayed line does it alone; ten minutes of it with the game are in `game.md` |
| runs as a program of its own | a room that falls over takes no other with it; the match on `floe-server` in `game.md` |
| A page in Chrome joins over it | a page joins a program directly over WebTransport in Chrome |
| with and without Steam | a game without Steam plays on and says why |
| at least 12 bugs planted on purpose | the twelve are those in the room, in `room.md`. 35 more stand in bold above |


## 10 Map

**Stubs** is the workspace of exact interfaces that belongs to this text. Everything in it passes `blood check`. What a body marked `STUB` has to do stands in the part named here. **Judge** is the earlier trial of Steam with a stand-in, `work/steam-judge/ws`. It ran, but it is only a pattern: its interfaces are not these.

| In the repository | From | Left to write | Part |
|---|---|---|---|
| `net/ways.blood`, `net/why.blood` | in the repository, done: `net/net.blood` and `net/why.blood` in the stubs are the same, byte for byte | nothing | 1 |
| `net/below.blood` | stubs: `net/ways.blood` | nothing | 1 |
| `net/lines.blood` | stubs | greeting, which lines belong together, silence, places, bans | 1 |
| `net/shelf.blood`, `net/keys.blood` | stubs | tests | 1 |
| `steam/valve/{consts,functions,structs}.blood`, `tools/steam` | in the repository, done | nothing | 2 |
| `steam/package.blood` | stubs, **instead of the one in the repository**: that one allows `SteamAPI_*`, and with it the calls that open a session | nothing | 2 |
| `steam/valve/letters.blood`, `steam/client.blood` | stubs | tests | 2 |
| `steam/real.blood` | stubs | `interfaces`, `end` | 2 |
| `steam/live.blood`, `steam/serve.blood` | stubs. The judge's `steam/steam.blood` shows the way for a player in 192 lines | `Desk` and `Counter` | 2 |
| `steam/session`, `steam/first` | stubs | two functions of `first` | 2 |
| `tools/steam/first.cmd` | new | all | 2 |
| `tools/steam/steam_api64.def` | new: `tools/steam/gen.ts` writes it beside the three files | a loop in `gen.ts` | 2 |
| `steam/session/vendor/steam_api64.lib` | `tools/setup.ps1` makes it, git does not keep it | a step in `setup.ps1` | 2 |
| `pretend/town.blood`, `pretend/claims.blood` | stubs | nothing | 3 |
| `pretend/steam.blood`, `pretend/talk.blood` | stubs, and the delays of the judge's `pretend/steam.blood` | all manners in the table | 3 |
| `pretend/web.blood` | stubs, and the judge's | all | 4 |
| `web/{live,words,card}.blood` | stubs | `Desk`, reading and writing | 4 |
| `web/pipes.blood`, `web/sums.blood` | stubs | nothing | 4 |
| `web/page/page.blood`, `web/page/web.js` | stubs | two functions; the script needs its first run | 4 |
| `web/wires/{road,socket}.blood` | stubs | tests | 4 |
| `web/wires/{wires,ask}.blood` | stubs. The lead's trial `tlstry` has run the road, the trials `browser-lines` and `churn` the lines | six functions, and the eight roots | 4 |
| `meeting/hall.blood` | stubs | the rules | 4 |
| `meeting/server/main.blood` | stubs. The trials `browser-lines` and `churn` have run Blood's server in front and the lines on other threads | the page's files, the round | 4 |
| `udp/socket.blood` | stubs, out of the trial `spike-transports` | tests | 5 |
| `udp/{words,live}.blood` | stubs | reading and writing, `Desk` | 5 |
| `webtransport`, `webtransport/visits` | being built on a branch of its own, out of the finished trial and its review. The stubs have only the interface | nothing | 6 |
| `house/house.blood` | stubs | the parent, the command line | 7 |
| `trial`, `trial/page`, `trial/program` | stubs | the talker, the command line | 9 |
| `ways` | new: the tests over more than one way. `check/ways_tests.blood` in the stubs is the first of them | the tables | 9 |
| `tools/accept` | in the repository. `agree.blood` there is the pattern | one file for each package above with a bold bug in part 9: its checks, its bugs, and one line each in `all_checks` and `planted` | 9 |
| `vendor/rtc`, `vendor/p256` | in the repository, done | nothing | 4 |
| `tools/browser` | in the repository, done | nothing | 9 |

`check` in the stubs only proves that the pieces fit together. It is not taken over. The programs of the game are in `game.md`.

**`workspace.blood`.** The members above are added. Of the three grants only `http` to `schedule` stays: whoever needs `tls` or `tls.io` names it itself.

**`tools/setup.ps1`** gets one more step, after Zig is there: `zig dlltool` for `steam_api64.lib`. **`b`** keeps setting `BLOOD_CPU=-mno-simd128` for every build for browsers.

### Notices

`THIRD_PARTY.md` has those for `rtc`, `p256`, their test data, Blood and Zig already, and says that nothing of Valve's is in the repository. Two are still owed:

| Part | Line |
|---|---|
| `bquic` 0.4.0: QUIC, HTTP/3 and WebTransport, in every program that uses `web.wires` | fetched from https://github.com/deepso7/bquic by its tag. MIT License, Copyright (c) 2026 Deepso. Its own `THIRD-PARTY-NOTICES.md` names Blood, whose notice is there already |
| The eight root certificates in `web/wires/ask.blood` | ISRG Root X1, X2, YE and YR of Let's Encrypt, from https://letsencrypt.org/certificates/. GTS Root R1 and R4 of Google Trust Services, from https://pki.goog/repository/. SSL.com TLS ECC and RSA Root CA 2022, from https://www.ssl.com/repository/. Nobody asks for a notice *(assumed)*; the line says where they are from |

Whoever gives a game away with Steam in it gets `steam_api64.dll` from Valve and passes it on under Valve's terms. The repository only says so.


## 11 Open questions

Only a trial can answer these. None of them holds up the building: the text says what is built until then.

### With the real Steam, by a person

The first three need `tools\steam\first.cmd` and one account, the others two accounts on two PCs. What comes out different goes into `pretend.Habits` first.

| Question | Trial | What hangs on it |
|---|---|---|
| Do all records have the size that we declare? How long does opening a session hold up its caller? | `first.cmd` prints both | the declarations; `Habits.start` |
| Which of the two answers to a new lobby comes first, and can its data be read at once? | the same, 20 times | `entered_first`, `data` |
| Which names does Steam set around a game that it starts? | the game added to Steam's library by hand, started there | `steam.session.leave` |
| Does a private lobby let somebody in who only knows its number? | with 480 and with an own number | a sentence in part 2 and one in part 8 |
| "Join Game" with the game closed, with and without the switch on Valve's site | an own number, one click each; the game shows its two command lines | `launch_text`, `wish_in` |
| Does Steam's own file, too, let "no delay" packets wait? | 6,000 packets of 100 bytes at one blow on a line held to 10 KB/s: how many come later than 200 ms | only `Habits.choked`; the check in front of a line stays |
| Does Steam's window lie over the game if the session opens before the window? | Floe, Shift and Tab | the order in `main` |
| Do lines go on while Steam is offline? | "Go offline" in mid-match | what the door says, `Habits.offline` |
| Do ten minutes between two homes go well, twice? | Floe over Valve's relay | everything |
| Which files of Valve's does a server need on a PC without Steam? | `floe-server --steam` there | what the README tells people who run one |
| May a game server open its door for calls before 101? | the last step of the first session | the order in "A server with tickets" |
| Can a program start its session a second time after Steam was closed and opened again? | the first session, then end Steam and start it | "a whole new start" at 704 |
| Are the members of a lobby known at the moment of 504? | `first.cmd` prints `GetNumLobbyMembers` there | step 3 of "Getting in" |
| Does Valve's relay carry the 512 KB/s that we ask for? | two PCs in two homes, a newcomer gets the world | the rates of step 8, how long a newcomer waits |

### On this PC, in the first builds

| Question | Trial | What hangs on it |
|---|---|---|
| Does a build refuse `SteamAPI_Shutdown` in the package `steam`? | name it there once | rule 1 against accidents. If not, the test "only programs can open Steam" has to look for all four names in every file |
| What do an X25519 and the check of a signature cost? A whole handshake of WebTransport takes 0.4 ms *(measured)*, so 256 a second should be less than a tenth of a core | 10,000 of each, release build | the 4, 256 and 32 in part 5 |
| Does a layer that starts a thread run and end as `blood check` believes? | `trial.exe --meeting` | `web/wires/ask.blood` |
| How long does a name that cannot be looked up hold up the end of the program? | a PC without a network | the "some seconds" in part 0. If it is long: the program ends without waiting |
| Do a mutex and its shares outlive the calls of a page in their box? | the first run of `trial` in Chrome | `Kept` in part 0 |
| Does Chrome take `sdp_of` as an offer? | "a page and a game hear each other for a minute in Chrome", with the game as the one that offers | one line of the text |
| Do WebRTC and WebTransport get along on one socket? | the test of that name | otherwise two sockets |

| Does Windows ask about its firewall when a game without `--port` calls somebody? | by a person, once | a sentence in the README |
| How many matches can one meeting server carry if no pair has a direct line? | 100 matches of four `trial` players through `meeting.exe` | the limit of 4,096, or a second server |

### Out in the world

| Question | Trial |
|---|---|
| Does everything hold behind a real tunnel with `wss`, for hours? | the meeting server behind it, a page and a PC outside |
| How many pairs of homes find a direct line, with and without `--stun`? | friends, and what the doors and `trial` say |
| Firefox and Safari: do both kinds of lines stand? | `trial` by hand |
| Phones: what happens when the page is put away and taken out again? | by hand: the seat has to be there for five minutes, and a link that was sent has to lead in once its sender is back |
| Does an iPhone keep the lock of a tab that it holds still? | tap the same link twice in Messages: one seat or two |
