# The room: specification of the package `net`

`net` holds the room, the core that plays ahead and goes back, and the change of the room from one machine to another. This text is for whoever changes that package or builds a second one that plays with it. Whoever writes a game reads only part 1.

How packets get from one machine to the other is [ways.md](ways.md), the game Floe is [game.md](game.md), and what proves what is [checks.md](checks.md). The package stands in `net/`, with a made-up network for its tests in `net/lab`.

**When text and code differ.** In a name, a signature, a number or the form of a packet the code is right. In a rule this text is right, and the code has a fault.

**Marks.** *measured*: somebody ran it. *reckoned*: arithmetic from measured numbers. *checked*: `blood check` accepts or refuses it. *read*: from a source, which is named. *assumed*: nobody knows yet; the list at the end of part 11 says which test would tell.

Contents: 0 the service `Net` · 1 the interface · 2 states · 3 packets · 4 time · 5 coming, staying, going · 6 the change of the room · 7 a busy game · 8 picture and sound · 9 what a world is made of · 10 limits and costs · 11 tests, and what nobody knows yet · 12 the files of `net`.

## Words

| Word | Meaning |
|---|---|
| **Time** | |
| tick | One sixtieth of a second of the game. World t is the world before tick t |
| step | One sixtieth of a second on a machine's own clock. All waiting times are in steps. On Windows that clock also runs while the machine sleeps; in pages on phones, on Macs and on Linux it stands still |
| press | What one player holds down in one tick: a `Pad` |
| row | What every seat did in one tick |
| guess | A tick that a machine runs before it knows the row. If the row is another one it goes back and runs again |
| closed | The room has decided the row of the tick |
| confirmed | A machine has the room's word for every tick before this one |
| settled | Enough machines have every tick before this one. Nobody can take them back |
| lease | How far a room may close ticks that are not settled yet (4.5) |
| margin, lag | How early a guest's presses come, and how far the settled ticks are behind (3.6) |
| patience | How long a machine waits for the one that it said yes to (4.6) |
| to come forward | A tick closes, arrives or settles (2.1) |
| adrift | Nothing has come forward here for so long that the room must be gone: 24 steps, longer on a slow line (4.6) |
| stuck | Nothing has come forward for more than 60 steps. The player is told |
| **Who** | |
| room | The part that closes ticks. It runs inside one machine of the match |
| holder, guest | The machine on which the room is now, and every other one of the match. The enum `Guests` is something else: who may come in without an invitation |
| host | The player who opened the match. Only they decide about the door. They may be a guest |
| program without a player | A program on a server that only holds the room. In the code: `house` |
| seat, place | Seats are 0 to 7. Places are the seats, and 8 for a program without a player |
| chair | A place in the list with somebody in it. It stays theirs while their line is down |
| start | One start of one program. Another start is somebody new: it has forgotten what it promised |
| peer | One start of one program, as the ways hand it to the room |
| life | A number from 1 to 127 that tells apart who had one place one after the other |
| visit | Counts the matches that one start went to, so that a second arrival is not taken for a late knock (3.4) |
| to come anew | To give up one's chair and promises and to knock at the same match with the next visit |
| stranger | Somebody who speaks and has no chair here |
| to hear somebody | A packet of theirs came within the last 8 steps, where no other time is named |
| **Who may take the room** | |
| number | Under which a machine holds the room: a count with the machine's place and life. Numbers only grow |
| rule | The lives that have a say. *Enough* is more than half of them; the word of its chief weighs half a word more |
| term | A number with its rule, the rule before it, and the ticks where it took over and began |
| history, line | The ticks that one room makes. When another machine takes over, a new history grows out of the old one. In the code: `Term.line` |
| to stand in a number | To have gone over into its term. In a packet: `state` |
| yes | The promise to follow a number and no lower one. In a packet: `num` |
| word | Of the room: a `ROOM`. Of a machine: its yes, with how many ticks it has |
| last words, goodbye | The `PLAYER` in which somebody who leaves gives their word away for good (6.6) |
| heir | Whoever gets it and speaks for the one who left |
| lent | A word that counts only for whoever has at least as many ticks as its owner, the one who gave it |
| **What travels** | |
| way, line | A way is Steam, a browser's lines, UDP. A line is one open connection over a way |
| list | Who sits where, who may not come in, how the door stands. The room makes it (5.8) |
| mark | 24 bits that name one list; of a world its tick. `net.Mark` is something else: a field against silent copies (9.5) |
| to know nobody | To stand in a number whose list is missing, and so not to know whose life is whose. In the code: `strange` |
| pack, piece | A whole world with what belongs to it as bytes, and one of the parts in which it travels |
| sum | 32 bits over the world as bytes |
| shape | A number over the names and kinds of all fields of world and pad |
| fit | How well a machine could hold the room, 0 to 3 (3.5) |
| sign, door | What a room tells the ways about itself, `Sign`; and who may come in, `Guests`. On a menu a `Door` is one way in |
| **The program** | |
| cue | Something that is heard or flashes once |
| stand-in | The second thread that goes on while the game is busy (part 7) |
| correction | The smooth way in the picture from a wrong guess to the right world (8.3) |
| model | The package `agree`: the rules of part 6, small enough to walk through every case (11.5) |
| random matches, referee | Matches with random faults on a made-up network, and what checks each of their steps (11.3) |

# 0. The service `Net`

The seam to [ways.md](ways.md). The block at the end of this part is `net/ways.blood`, and stands in part 1 of `ways.md` as well. Whoever changes one of the three changes all three.

- **Two threads may call it at once** (`shareable`), because the stand-in of part 7 fetches and sends while the game is busy. So every layer below has to be Portable and Shareable. One with a plain `Cell` is refused with `worker_violation` (checked).
- **A `Peer` is one start of one program over all ways together.** The room counts promises by it, and everything goes out on every open line.
- **After `shut`** the next `who(.None).start` is another number: a room that is closed and opened again in the same program has forgotten its promises too.
- **`Who.ids`** holds all that is proven, so whoever came by Steam yesterday and by link today finds their seat. `owner` is for bans of borrowed copies.
- **Every machine of a match puts up the same sign**, so a link stays good as long as one of them is there, and leads to any of them. Only this differs: `host` is empty on the holder; `seek` and `waits` are each player's own wishes, and `waits` is there from the moment when a way ended with `NoAnswer` until its player tries something else; `name` is each one's own in the match of a program without a player; and `taken` is 0 on such a program that holds the room behind an open door and has heard nobody with a seat for ten seconds.
- **A wish has a function of its own**, because behind a flood of packets it would wait.

What no signature shows. The room relies on all of it:

1. **Lines between all.** The ways connect every two machines of a match by themselves, from `Sign.seated`, as early as they can. A newcomer gets a line to each of them, first to the one in `Sign.host`, because only the holder answers a knock. The lines stay open although two guests speak to each other only twice a second.
2. **`Came` comes first**, before any packet of a peer, and from then on `who` knows their `start`. Once a second the room asks `who` again about everybody and itself, because a way may learn a second id, a name, an owner or a place later.
3. **A line that carries only one way is no line.** The way finds that out with its own greeting. The room survives such a line, but cannot always go on through one (part 6).
4. **Nothing arrives damaged.** Steam, WebRTC and TLS see to it. Plain UDP needs its own check, because its 16-bit sum is weak and may be missing. When 5 of 100 `PLAYER` packets were spoiled, 11 of 100 matches did not get whole again (measured).
5. **`send` never waits** for more bytes to fill a packet, and never queues behind a full line: it returns `false`.
6. **`next` is the pulse.** The game or its stand-in calls it at least every 16 ms (assumed for Windows), a page at every beat. A way may do its own work in there.
7. **The ways decide who may come in**, by the sign. Whoever is in `seated` always may. The room decides who gets a seat.
8. **`Left(peer, .Goodbye)` only when that program said so.** A dead line is `Lost`, and after a minute of silence `Left(peer, .Silent)`. Only for `Goodbye` the room frees the chair (6.6). Whoever comes back after `Silent` has another `Peer` and the same `start`, and is the same member (5.3).
9. **`dial` closes nothing.** The old match runs on until the new one is here, and its lines stand until the room calls `part` for each. So a match that is full costs the player nothing, and a holder can still give the room away.
   - After `dial` the room puts up no sign until it is in or refused. Then that `open` ends the `dial`.
   - Whoever dials the place where they are already hears `Refused(NoAnswer)` at once; a real silence takes the ways 2 s at least. So a `NoAnswer` in the first 60 steps means "you are there already": the way ends and nothing is said. If somebody with a line speaks with the number of another match or has been silent for long (5.1), that is decided only after 120 steps: by then `who` says of everybody whether they are `there`, and if nobody else is, nothing is said either.
10. **`part(peer, .Goodbye)` is how the ways learn that this machine has left a match**, and with it a lobby. The room calls it after its last words (6.6), for everybody of that match who has no chair in the new one.
11. **Late packets** of a line that was closed, or of an earlier start, are dropped by the way.
12. **Two tabs of one browser** are two people when the page asks for it. Otherwise nobody can try the game alone.
13. **Whoever starts their game again reaches everybody of their old match** whom they can reach at all, as soon as the lines are up. 6.8 relies on it.
14. **The search for any match** (`Sign.seek`) gives what it finds to `wish()`, never the same place twice while it is being tried, and of two lonely players only one moves.
15. **`Sign.name`** is the host's name, filled in by the room. `Sign.words` stays empty: there is no call with which a game could set it.

**The service.** `enum Why` with its sentences is in part 1 of `ways.md`.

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

# 1. The interface

This part is all that whoever writes a game needs. [first-game.md](../first-game.md) walks through a first one.

Everybody in a match runs the same world. Only what the players hold down travels. Each machine runs the same rules on the same presses, 60 ticks a second, and gets the same world to the last bit. A player is always in a room: a game for one is a room with one player. So there is one loop for playing alone, for having guests and for being one.

## 1.1 The smallest game

```blood
/// The smallest game there is: a number that goes up while somebody holds the button.
namespace quiet

@derive(Copy, Default, net.Pad) struct Pad { push: bool }
@derive(net.World) struct World { count: u32 = 0, mark: net.Mark = net.Mark.new() }

impl net.Rules<Pad, ()> for World {
    fn tick(mut w: World, seats: [net.Seat<Pad>], mut _cues: Vec<()>) {
        // This world may come from somebody with a changed game: first every number into its bounds.
        w.count = std.num.min(w.count, 999_999)
        for s in seats { if s is .Here(pad) { if pad.push { w.count += 1 } } }
    }
}

pub fn play() needs { net.Net, screen.Screen, std.tasks.Tasks } {
    net.play(World {}) { mut room =>
        let picture = screen.Picture.new()
        while screen.Screen.next() {
            room.step(Pad { push: screen.Screen.hands().button })
            picture.begin(screen.Screen.view(), screen.ink(0xFFFFFF))
            picture.write("${room.world().count}", 10, 10, screen.ink(0x000000))
            screen.Screen.show(picture)
        }
    }
}
```

This is a whole game for one, and with ways to other players under it the same game for several (checked). It may paint with something else than `screen`; the room does not know. A game writes three types and one function:

- `World`: everything that the rules read and change. Part 9 says what may be in it.
- `Pad`: what one player holds down in one tick, at most 128 bits. Settings of the lobby belong into it too, so that a lost packet cannot lose one.
- `Cue`: what is heard or flashes once. `()` for a game without sounds.
- `tick`: the rules.

## 1.2 What a game writes

```blood
/// The rules of a game: what happens in one sixtieth of a second. `impl net.Rules<Pad, Cue> for World`, or
/// `net.Rules<Pad, ()>` for a game without sounds.
///
/// Every machine has to come to the same world, so the rules take everything from their arguments. There is no clock in here,
/// no file, no network and no chance from outside: count ticks, and keep `rng: std.rand.Rng` in the world. A tick is run again
/// when a guess was wrong, and by another thread while the game is busy.
pub trait Rules<P, C> {
    /// `seats` has one entry for each seat, always in the same order. `cues` takes what can be heard or seen once.
    fn tick(mut world: Self, seats: [Seat<P>], mut cues: Vec<C>)
}
```

The rules get everything as arguments, so that Blood itself refuses a clock, a file or the network in them. `seats` is the same list on every machine. `cues` is a list and not a function to call, because a tick runs several times and only the room knows which cue is a new one.

```blood
/// One place at the table, as the rules see it in one tick: `Empty`, nobody's; `Away`, its player's line has been down,
/// or their game busy, for a second, and the seat stays theirs; or `Here`, with what they hold down: anything that the type can hold, also from somebody
/// whose game was tampered with. Between two owners a seat is `Empty` for at least one tick.
@derive(Copy, Eq, Show)
pub enum Seat<P> { Empty, Away, Here(P) }
```

A match goes on when somebody loses their line. The rules decide what that means for their figure: `Away` can slide on, `Empty` takes it off the ice.

```blood
/// What everything in a world has: whole numbers, `f32`, `f64`, `bool`, `str`, `Vec`, `Option`, `std.rand.Rng`, `net.Mark`,
/// and each struct and enum of the game that says `@derive(net.World)`. The compiler refuses the rest. The functions are for
/// the room, and for a game that keeps its world on the `Shelf` (see `Room.sure`).
@deriver(net.derive_world, attrs: WorldAttrs, uses: [net.put_tag, net.take_tag, net.differ_whole, net.in_field, net.mixed])
pub trait World { ... }

/// `@net.World(smooth: 60)` before a number: the picture shows it moving. A way longer than 60 is a jump, a respawn for
/// example, and is shown at once. For `f32`, `f64` and `i32`, and for a struct of such numbers.
/// `@net.World(value: true)` above a small struct that is only ever replaced as a whole, a pair of coordinates for example,
/// or before a list of plain numbers: it needs no mark.
@derive(Copy)
pub struct WorldAttrs { pub smooth: i64 = 0, pub value: bool = false }

/// A field for the things in a world: `mark: net.Mark`. With it Blood refuses `let foe = w.foes[i]; foe.hp -= 1`, which would
/// only hurt a copy. It takes no room, in memory or in a packet.
pub struct Mark { priv here: std.cell.Cell<()> }
pub fn Mark.new() -> Mark
```

The room saves a world 60 times a second, compares it with the others, sends it to newcomers and draws it between two ticks. The derive writes all of that. `Mark` closes a trap that no test of the network can see: a change to a copy is lost on every machine alike (9.5).

```blood
/// `@derive(Copy, Default, net.Pad)` above the struct that says what one player holds down in one tick. It has whole numbers
/// and `bool`s, at most 128 bits: a stick is two `i8`, an angle a `u16`. `Default` is a player who touches nothing.
@deriver(net.derive_pad, uses: [net.put_change, net.take_change, net.mixed])
pub trait Pad { ... }

/// `@derive(Copy, Eq, net.Cue)` above the enum that lists what is heard or flashes: what happened and to whom, never where. A
/// tick that runs again puts things a little elsewhere, and a cue with a place in it would come twice. So it holds only `bool`,
/// `u8` and `u16`. Look the place up in `room.world()`.
@deriver(net.derive_cue)
pub trait Cue {}
```

The derives refuse what would go wrong on the way, in words that say what to do instead.

## 1.3 Start and end

In the signatures ‹A› stands for `<W: World + Rules<P, C> + std.Portable + std.Storable, P: Pad + Copy + Default + std.Portable + std.Storable, C: Cue + Copy + Eq + std.Portable + std.Storable>` and ‹B› for `<W: World + std.Portable + std.Storable, P: Pad + Copy + Default + std.Portable + std.Storable, C: std.Portable + std.Storable>`. The derives and a struct of plain fields fulfil them. A game never writes them down: Blood finds W, P and C by itself (checked).

```blood
/// Plays: opens a room for one, hands it to the game and says goodbye when the game returns, however it does. While the game
/// does not call `step`, because its window is being dragged or a level loads, a second thread goes on in its place, so that
/// nobody else has to wait. In a browser there is no second thread: a page uses `open`.
///
/// `main` provides `std.tasks.PoolTasks`, and the ways to other players, if there are any. Without them it is a game for one.
pub fn play<W: World + Rules<P, C> + std.Portable + std.Storable, P: Pad + Copy + Default + std.Portable + std.Storable, C: Cue + Copy + Eq + std.Portable + std.Storable, R>(move world: W, setup: Setup = Setup {}, game: (mut Room<W, P, C>) -> R from { game }) -> R needs { Net, std.tasks.Tasks }

/// What can be set about a room, by name: `net.play(World.new(), seats: 8) { mut room => ... }`.
@derive(Copy)
pub struct Setup {
    /// 1 to 8. Fewer or more are taken as 1 or 8. A tick gets exactly as many, so every program of a game names the same
    /// number, best as one constant of the game. Programs with different numbers do not meet.
    pub seats: u64 = 4
    /// `false` for a program on a server that only holds the room: it has no seat, and its presses count for nothing. When its
    /// last player is gone it begins again with the first world.
    pub player: bool = true
}
```

`play` does all that is easy to forget: the goodbye at the end, and the second thread for a busy game. `Setup` holds what cannot change later. There is no setting for ticks a second, for how far players play ahead or for the size of a packet: a game cannot choose them better, and two games with different ones could not meet.

```blood
/// A room for one, for a program that is called once per picture instead of having a loop: a page in a browser. Everywhere
/// else use `play`, which also stands in for a busy game.
pub fn open‹A›(move world: W, setup: Setup = Setup {}) -> Room<W, P, C> needs { Net }

/// Says goodbye and gives the room up. A page calls it when it is being closed. `play` does it by itself.
pub fn Room.close<W: World + std.Portable + std.Storable, P: Pad + Copy + Default + std.Portable + std.Storable, C: Copy + std.Portable + std.Storable>(move r: Room<W, P, C>) needs { Net }
```

`Room` is `linear`: Blood refuses a program that forgets `close` after `open`.

## 1.4 Once a picture

```blood
/// The room this player is in and the world that is played there.
pub linear struct Room<W, P, C> { ... }

/// Once a picture, also in menus and while loading: takes in what came, runs the ticks that are due with what this player
/// holds down now, and sends. An accepted invite, "Join Game" and an opened link take this player there by themselves, also
/// when they started the game.
///
/// `pad` is what is held down, not what has happened: between two ticks only the last one counts, and one that comes late is
/// repeated for up to 60 ticks. So hold down what happens once until `sure` shows it, with a number that the rules compare:
/// `Pad { column: u8, after: u8 }` counts only while `after` is the number of stones on the board.
pub fn Room.step‹A›(mut r: Room<W, P, C>, pad: P) needs { Net }

/// The world to draw, at the moment of the last `step`. This player's own presses are in it at once, those of the others a
/// moment later. Numbers with `@net.World(smooth: ...)` lie between two ticks, so they move evenly on every screen, and a
/// guess that was wrong is put right over a fifth of a second instead of with a jump.
pub fn Room.world<W, P, C>(r: Room<W, P, C>) -> view W from { r }

/// What can be heard and seen once and was not here before the last `step`. Each cue comes one time, also when its tick is run
/// again. A cue may come from a guess that turns out wrong: what must not be wrong, take from `sure`.
pub fn Room.cues<W, P, C>(r: Room<W, P, C>) -> view Vec<C> from { r }

/// The newest world that nobody can take back any more, about a tenth of a second old. For achievements, scores and saves.
pub fn Room.sure<W, P, C>(r: Room<W, P, C>) -> view W from { r }
```

A game keeps its world with `save(room.sure())` (checked; `games/stars_more`). `net.Shelf` is the drawer that `main` provides; names that begin with `net-` belong to the library:

```blood
pub fn save(w: World) needs { net.Shelf } {
    let bytes: Vec<u8> = []
    net.World.write(w, mut bytes)
    let _ = net.Shelf.put("save", bytes)
}
pub fn load() -> World needs { net.Shelf } {
    let at: u64 = 0
    let bytes = net.Shelf.get("save")
    let w: World = net.World.read<World>(bytes, mut at) ?? World.new()
    w
}
```

`step` is the only thing that a game must do. It may be called at any pace; the room runs 60 ticks a second by its own clock. There are three ways to look, because a picture may be corrected, a sound cannot be taken back, and a score must not be wrong.

## 1.5 Who is here

```blood
/// Somebody who has a seat, for the screen. Rules ask the seats. `id` stays theirs ("steam:7656..."), for saves; empty when
/// nobody vouches for them. `name` is often "": only Steam gives one. `here`: what they press counts now; not while they come
/// in or their line is down. `host` opened the match and may send others out. Whoever has left is not in the list any more:
/// a game that still wants to show their name keeps it.
@derive(Eq, Show)
pub struct Player { pub seat: u64, pub id: str, pub name: str, pub here: bool, pub host: bool }

/// How things stand. Printed, it is a sentence for the screen; match on it for words of your own. `Out`: a match did not let this
/// player in, or sent them out, and why. It stands for five seconds, or until they try something else.
@derive(Copy, Eq)
pub enum Status { Alone, Open, Seeking, Joining, Joined, Retrying, Out(Why) }
impl std.Show for Status {
    fn show(x: Status, mut s: str) {
        s.push(match x {
            .Alone => "You are playing alone."
            .Open => "Others can come in."
            .Seeking => "Looking for other players ..."
            .Joining => "On the way to the other match ..."
            .Joined => "You are in the match."
            .Retrying => "The line is down. Trying to get back in ..."
            .Out(why) => why.told()
        })
    }
}

/// This player's seat. A program without a player has none: then it is `seats`. When `status` becomes `Joined` and was not
/// `Retrying` before, this is another match: the seat, the others and the world are new, so a game lets go of everything that
/// it held down for the last one.
pub fn Room.me<W, P, C>(r: Room<W, P, C>) -> u64
/// Everybody who has a seat, in the order of the seats.
pub fn Room.players<W, P, C>(r: Room<W, P, C>) -> view Vec<Player> from { r }
/// How things stand.
pub fn Room.status<W, P, C>(r: Room<W, P, C>) -> Status
/// For the author, empty while all is well: what the rules computed differently on two machines ("tick 4012: animals[3].x is
/// 12.5 here and 12.25 in the room"), or that the world is too large to be sent. Show it in a corner while you build the game.
pub fn Room.trouble<W, P, C>(r: Room<W, P, C>) -> view str from { r }
```

**If one person decides** (when to begin, how long a match is), let the pad say who: `host: [p.seat for p in room.players() if p.host].contains(room.me())` (checked). A newcomer gets the lowest free seat, and whoever leaves a match keeps the number of theirs, so the lowest seat is not the one who opened the match. If nobody who is here says `host`, as on a server, take the lowest seat that is here.

Names and "is their line down" belong on the screen and not into the world. A game that shows `status` as one line of text has shown everything. When each value stands is in 2.1.

## 1.6 Other people

`Guests` is `Nobody`; `Invited`, for whoever got an invitation, the link or the code; `Friends`, for friends of anybody in the room too; or `Everybody`, and the match stands in the list of open matches.

```blood
/// Who may come in from now on: `Nobody`, `Invited`, `Friends` or `Everybody`. A match begins with `Nobody`, and with `Invited`
/// in a page that was loaded anew while its player waited for others. It opens for those who were `Invited` by itself if its
/// player has opened a link and nobody is there: then they wait there. A shut door is for strangers. Whoever has or had a seat
/// gets back to it as a rule, but do not build on that: once they have left, somebody else may sit there, a page remembers only
/// the last match that it was in, and at a plain address they are strangers again. To keep somebody out there is `ban`. Only the
/// `host` of the match can do this. Called again with what already holds it leaves the door as it is. But it always ends a
/// search, takes a refusal off the screen, and whoever still waits to leave is out at once. So call it when this player decides
/// something, not in every picture.
pub fn Room.admit‹B›(mut r: Room<W, P, C>, guests: Guests) needs { Net }
/// Invites one of the `friends` by their id. Without one it opens the window in which this player picks, if there is such a
/// window. While the door lets somebody in, guests may invite as well. A door that lets nobody in is opened only by an
/// invitation of the `host`, for those who were invited. The links for everybody else are at the `doors`.
pub fn Room.invite‹B›(mut r: Room<W, P, C>, friend: str = "") needs { Net }
/// Finds others to play with, whoever they are: goes to an open match with a free seat, or opens this one to everybody. It
/// stays open until the host calls `admit`. Only Steam has a list of open matches: without it nobody is found.
pub fn Room.seek‹B›(mut r: Room<W, P, C>) needs { Net }
/// Leaves this match for the one at `place`: a link or a code that somebody typed, or the `place` of one of the `friends` or
/// `matches`. This player's own world goes on until the other one is here, and stays if that fails; `status`
/// tells. For the match they are already in, nothing happens.
pub fn Room.join‹B›(mut r: Room<W, P, C>, place: str) needs { Net }
/// Out of the match and alone, on the same seat, with the world as it stands and all other seats empty. The others go on, and
/// nobody comes along, also while the line is down. With three or more it takes a moment, a tenth of a second or two, and at
/// most a second and a half. During a search, or on the way to another match, it ends only that, and this player stays where
/// they are.
pub fn Room.leave‹B›(mut r: Room<W, P, C>) needs { Net }
/// "Play on without them", while the status is `Retrying`: the same world goes on here, whoever is cut off as well comes along
/// by themselves, and those who are missing keep their seats. At any other time it does nothing, so a press that comes a moment
/// after the line is back does no harm.
pub fn Room.play_on‹B›(mut r: Room<W, P, C>) needs { Net }
/// Sends whoever has this seat out of the match and frees it. They may come back, as a rule also through a shut door: see
/// `admit` and `ban`. Only the `host` of the match can do that; for others, and for their own seat, nothing happens.
pub fn Room.kick‹B›(mut r: Room<W, P, C>, seat: u64) needs { Net }
/// Like `kick`, and they cannot come back into this match. Keep the `Player.id` to know them again in the next one.
pub fn Room.ban‹B›(mut r: Room<W, P, C>, seat: u64) needs { Net }
```

None of them fails or waits. What comes of it is in `status`.

**A game has to offer `play_on` while `status()` is `Retrying`**, beside "Leave the match". No room plays on by itself as long as the others might still be playing (6.8), so without it the players stand on the ice until the line is back.

**No door opens and nobody moves against the player's will.** An accepted invitation, "Join Game" and an opened link are the player's own acts. By itself a door opens only if this player had opened it before their page was loaded anew, or if they have opened a link and nobody is there. Whoever shuts their door has it shut, but for those who have been in this match before. They get back in as a rule (5.3), and what keeps them out is a ban.

## 1.7 Lists for a menu

```blood
/// The ways in, one line each for the screen: "Steam", how it stands ("Steam is not running"), and a link if it has one.
pub fn Room.doors<W, P, C>(_r: Room<W, P, C>) -> Vec<Door> needs { Net }
/// Friends who are online, for a game that draws its own list instead of the window of `invite`.
pub fn Room.friends<W, P, C>(_r: Room<W, P, C>) -> Vec<Friend> needs { Net }
/// Matches that let everybody in, for a list on the screen. The first call begins the search and gives nothing: ask in every
/// picture while the list is on the screen.
pub fn Room.matches<W, P, C>(_r: Room<W, P, C>) -> Vec<Found> needs { Net }
```

- `Door { way, open, state, link }`: the name of the way ("Steam", "Link", "Address"), whether others can come in over it now, how it stands as one sentence, and what `join` takes on another machine, ready to be sent; "" while there is none.
- `Friend { id, name, online, place }`: `place` is where they can be joined now, for `join`; "" if nowhere.
- `Found { place, name, seats, taken }`: an open match. All but the place is what its players say.

A game that shows none of these still works with invitations and links.

## 1.8 Three programs

In a window: `games/stars` with `games/stars_pc` ([first-game.md](../first-game.md)). In a page: `games/stars_page/exports.blood` ([going-on.md](../going-on.md)). On a server, without a player of its own: `floe/house` ([ways.md](ways.md), part 7). World, tick and `frame` are the same in a window and in a page; only what stands under `provide` is another. A page has no loop: `page/page.js` calls it (7.3).

## 1.9 What surprises in a tick

1. **Walk through a list by number.** `for a in w.animals` is refused, because it would copy marked things. `for i in 0..w.animals.len() { ... w.animals[i].x ... }` reads, `for a in mut w.animals { a.x += 1.0 }` changes (checked).
2. **No clock.** Count ticks: 60 are a second. Keep `rng: std.rand.Rng` in the world and draw from it.
3. **No `Map` in a world.** Keep a list, and let things name each other by their number in it.
4. **A number below zero in a `u32`, or an index beyond the end, ends the program**, and because all machines run the same tick, it ends everybody's. Use `saturating_sub` and `min`.
5. **What a pad holds is anything that its type can hold.** Somebody can tamper with their game. A stick of two `i8` can say (127, 127), which is longer than 1: cut it to length in the rules.
6. **`std.num.clamp` lets a not-a-number through.** For a fraction write `if x >= low && x <= high { x } else if x > high { high } else { low }`, or one bad number spoils everything that is computed with it, on all machines alike.
7. **A world can hold anything too.** Whoever holds the room may have a changed game and send a world with a right sum and wild numbers in it. So a tick begins by bringing every number into its bounds that something is added to, or that is used as an index: `World.tidy` in `floe/rules/tick.blood`. Without it one such number ends this player's program. The test "rules: no world and no press ends a tick" in `games/stars/stars_tests.blood` throws random worlds at a tick; copy it.
8. **Between two people a seat is `Empty` for at least one tick.** That is the moment to clear away what belonged to whoever left. Otherwise the next one goes on with their points.
9. **Each rule needs its own small test.** All machines run the same rules, so no test of the network finds a wrong rule.

## 1.10 What is not there, and why

| Not there | Because |
|---|---|
| "Am I the host machine?" | It may change in the middle of a match, and nothing in a game depends on it. `Player.host` tells who opened the match |
| Events for "somebody came" and "somebody left" | The rules see it in `seats`, and can put it into `cues` |
| Messages and chat | The library holds what a game here uses, and no game needs them. What belongs to the match belongs into the pad |
| Changing the number of seats | `Setup.seats` is the size of the match. A smaller one is a rule of the game |
| Round trip times | `trouble` tells the author when a match falls behind. Players see `Player.here` |
| Secrets | Every machine knows the whole world (`DECISIONS.md`, "What it is for") |

# 2. States

## 2.1 What the player reads

`status()` is the first line of this table that fits.

| Status | When | Sentence |
|---|---|---|
| `Out(why)` | For 300 steps after a match refused this player or sent them out. It ends earlier with `admit`, `invite`, `seek`, `join` or `leave`, or when somebody new sits down here. Steps in which the program stood still do not count, because nobody has read anything then. Not for a refusal during a search, nor for one that this player did not ask for | `why.told()` |
| `Seeking` | `seek` was called and nobody else has a seat, also on the way to a match that was found | Looking for other players ... |
| `Joining` | On the way into another match. Not while a machine comes anew into its own | On the way to the other match ... |
| `Retrying` | Not alone, and nothing has come forward here for more than 60 steps | The line is down. Trying to get back in ... |
| `Joined` | Somebody else has a seat, or another machine holds the room | You are in the match. |
| `Open` | The door is not `Nobody`, and at least one way in is `open`. The room asks `Net.doors()` once a second | Others can come in. |
| `Alone` | Otherwise | You are playing alone. |

- **Not alone** is also whoever has nobody else on the list but still needs somebody: a player who is alone on a server, and a room that has sent out all others and has not settled a tick without them.
- **"Come forward"** means: for a guest a tick is newly confirmed, or a missing piece of the room's world has come; for the holder a tick is newly settled. A room that begins or is given up brings no tick, so that alone is no sign of life.
- A guest whose line is down does not make the holder `Retrying`: `Player.here` of that seat becomes false.

## 2.2 The states of a machine

| State | What it is | What it does in every step |
|---|---|---|
| ROOM | Holds the room | Closes a tick, says it to every guest, takes what they say |
| HELD | Holds the room, but has used up its lease (4.5) | Closes nothing. Its own player runs ahead like a guest |
| GUEST | Has a chair and hears the room | Runs at most 60 ticks ahead of the room's word, says what its player holds down |
| ADRIFT | Nothing came forward for 24 steps, longer on a slow line (4.6); or whoever it said yes to has left | Runs ahead until those 60 ticks are used up, then its world stands still. Speaks to everybody, looks for a new holder |
| WAITING | Said yes to a number that has not begun here | Like ADRIFT, and is patient (4.6) |
| WRONG | A guest whose sum was not the room's | Plays on, asks for the room's world |
| KNOCKING | Wants into a match | Knocks every 20 steps |
| LOADING | Has a chair and the list there, not yet the world | Asks for pieces |
| PARTING | Has left a match | Repeats its last words, at most 30 steps |
| BUSY | The game has not called `step` for 50 ms | The stand-in does all of the above, without new presses (part 7) |
| ASLEEP | The program does not run at all | Nothing |

KNOCKING, LOADING and PARTING lie beside the state in the present match, BUSY over all of them. So a player who follows an invitation keeps playing until the new world is there. A machine that is stuck is still ADRIFT, WAITING or HELD.

A match for one is ROOM with one seat taken. It closes a tick with the player's own presses at the moment the tick is due, so nothing in it is ever guessed or corrected.

## 2.3 Every way from one to another

What the player reads changes only where it is said here.

**Alone, and the way into a match**

| From | What triggers it | To |
|---|---|---|
| start | `play`, `open` | ROOM. The first step puts up a sign, also at a closed door: by it the ways know which game this is and who sits here |
| ROOM, alone | `admit`, `invite`; or `wish()` gives "": the page was loaded anew while its door was open, or its player has opened a link and nobody is there | ROOM with another sign: "Others can come in." as soon as a way in is open |
| ROOM, alone | `seek` | ROOM; the sign says `Everybody` and `seek`. A match that a way finds comes from `wish()`; if it refuses, the search goes on (5.9) |
| ROOM, alone | `leave` | ROOM; the door is `Nobody`, the search has ended |
| any | `join(place)`; or `wish()` gives a place: an accepted invitation, "Join Game", an opened link. Whoever still waits to leave (6.6) has left first, or they would knock at the match that they want to be out of | KNOCKING |
| KNOCKING | The list is complete and has this start with this visit in it | LOADING |
| LOADING | The world is complete and right | GUEST there, with the new world at once; PARTING from the match before |
| LOADING | Nothing from that match for 120 steps | KNOCKING with the same visit |
| KNOCKING, LOADING | `leave` | The way has ended, the match before goes on |
| KNOCKING | `dial` gave `false` | The same, `Out(NoSuchRoom)` |
| KNOCKING | `Refused(why)` of the way, or `NO` of the holder | The same, `Out(why)`. Nothing is said if they are at that place already (part 0, point 9), or if the other one has sat down here meanwhile (5.1) |
| KNOCKING | 30 knocks at each who came, no answer; or nobody came and nothing was refused for 2,400 steps | The same, `Out(NoAnswer)` |

A way that a machine goes by itself (3.3, 6.8) ends after 120 steps without an answer, and the player reads no refusal, except of a match into which it has given its last words.

**In a match**

| From | What triggers it | To |
|---|---|---|
| ROOM | A knock that passes 5.1 | ROOM; the knocker has a chair, `here` is false |
| ROOM | The first press of a newcomer is in time | ROOM under a new number with them in the rule; the seat is `Here` |
| ROOM, not alone | `Hidden(true)` and somebody better is there; or a better home, or one that hears a player who is not heard here, was steady for 300 steps or more, and this room is older than 40 (6.5) | WAITING, then GUEST: it names them and stays in the match |
| ROOM | The lease is used up | HELD |
| HELD | Enough guests have the ticks after all | ROOM |
| ROOM, HELD | A word of a newer number; or it hears of one while it is adrift | GUEST or WAITING. At most 64 ticks change under its feet, faded |
| GUEST | The sum of its world differs from the room's | WRONG |
| WRONG | The room's world for that tick has come | GUEST, with a correction that fades |
| WRONG | Wrong again within 60 ticks after a fresh world, or for the fourth time in 36,000 steps | It leaves: `Out(Differs)`, and `trouble` keeps the field |
| any | `leave`, the game returns, the page closes | It leaves. The others notice nothing |

**To leave** is PARTING, with its last words to an heir (6.6), and, if the program runs on, ROOM of a new match, alone, with the world as it stands. `leave` acts only when it is clear whom the word of this machine is for: for a guest once another tick has closed, for the holder once the others have come over to its number. It waits at most 90 steps, and not at all when nothing has come forward for 60.

**When nothing comes forward**

| From | What triggers it | To |
|---|---|---|
| GUEST | 24 steps | ADRIFT. After 60 steps "The line is down ..." |
| ADRIFT, WAITING | A word that it takes brings a new tick | GUEST, with a correction at most |
| ADRIFT | It hears enough others who are adrift too, and `pick` finds somebody (6.5) | WAITING; it has named them and said yes |
| ADRIFT, GUEST | It hears a higher number from somebody it may say yes to (6.3) | WAITING |
| WAITING, for itself | Enough yes, and nobody among them knows more | ROOM |
| WAITING | Its patience is over | WAITING or ADRIFT; it names again |
| GUEST, ADRIFT, WAITING | It is sent out: a `NO` from a machine that counts, or while stuck a newer list or a `Left` of `Peer { id: 0 }`, with `Removed`, `Banned` or `Elsewhere` (3.3) | It leaves, `Out(why)` |
| ADRIFT, WAITING | Its match goes on without a chair for it, or with a holder that its list does not know (3.3) | It comes anew, or gets the list there, by itself |
| stuck | `play_on`; without effect while the status is not `Retrying` | A new match with the same world and the same chairs; the missing have `here` false. Whoever is stuck too and hears of it follows (6.8) |
| stuck | Somebody who has a chair started their game again, or left while nothing got through, and has knocked here for 60 steps; and without their old word the match can never go on (6.8) | The same, by itself; whoever knocked is back in their seat |
| stuck | The program without a player that had a chair here started again and speaks of another match, and without its old word this one can never go on; or a match shows itself that came out of this one (6.8) | KNOCKING there |
| stuck | Nothing of all this | The same. Only a line that comes back, `play_on` or `leave` ends it |

**A program that does not run, and one without a player**

| From | What triggers it | To |
|---|---|---|
| BUSY | The game calls `step` | The state below it, without a jump in time |
| ASLEEP | The program runs again | The state from before. What waited in the queue is taken in and is no sign that all is well: it is adrift until something new comes (5.4) |
| any, without a player | The last seat is empty; nobody with a seat was heard for 600 steps and somebody has asked to come in for 360; nobody with a seat was heard for 18,000 steps (6.8); or anything above that ends in a match for one | ROOM of a new match with the first world, an empty list and the door that this program itself asked for last |

# 3. Packets

Code: `net/bits.blood`, `net/packet.blood`, `net/term.blood`, `net/list.blood`, `net/parcel.blood`. Who may say what is in `net/core.blood`, `net/desk.blood`, `net/stuck.blood` and `net/agree.blood`. Sizes in headings include the head. The fields of every table stand in the order in which they travel.

## 3.1 Rules for every packet

1. **Form.** At most 1,100 bytes. Fields are packed bit by bit, the lowest bit of a field first, into the lowest free bit of a byte. Bits left over in the last byte are 0.
2. **Read everything first, then take it.** A packet is dropped whole, and is not even "heard", if it is too short or too long, has 8 or more bits left over or one of them set, or has an impossible value in any field. No number from a packet is used as an index, a length or a shift before it was checked. Only two things happen before that: the machine notes of which match the sender speaks, and of a `ROOM` from a holder that it does not know it reads the number alone, because it could not read the rows.
3. **Who speaks is not in the packet.** The way says it: `who(peer)`, and the list turns that into a place and a life. A `start` alone proves nothing, because everybody who greets hears it. The machine of a chair is the newest line whose peer has the chair's `start` **and** has proven one of the chair's ids. Only while there is none, it is the first one with that `start` that has not proven another id of the same kind (`steam:`, `key:`). Whatever comes from anybody else with the `start` of a chair here, or with my own, is dropped, their knock too. A `Peer` keeps the `start` with which it came, whatever `who` says of it later.
4. **A `PLAYER` says its life as well.** With another life than the one that I know at that place it is from nobody, and only last words may still count (6.6, point 4). Otherwise a machine with an old list gives the yes of whoever sits there now to the one before, and there are two matches out of one (measured). The holder sends its list to whoever says another life, at most every 20 steps and not after last words, whatever they say in `listed`: so they see that they are not in it, and come anew.
5. **Any order is safe.** At most 256 packets are fetched in one step; the rest waits. Of the room's words that wait the newest is taken first (4.2).
6. **Answers to strangers** (`NO`, `STRANGER`, the list) go out at most once in 20 steps for each peer.
7. **Whoever has no part in a match counts only when it does not go on by itself.** Somebody has a part in it who has a chair in my list, or whose life still has a say in my number: by its rule, or by the rule before it as long as nothing is settled under this number. The match does not go on by itself when I am adrift, or when its room has said its last words.

| Who | What their packets can do |
|---|---|
| Never had a chair here | Nothing. They are answered (3.3), and last words are kept in case a list comes that knows them (6.6, point 4) |
| Was sent out, with that very program, or is banned | The same as a member's, but for the numbers, as long as their life still has a say. That is over as soon as a tick is settled under the number that leaves them out, after some steps. Then nothing |
| Left by themselves; was sent out and has started the game again; or plays at another PC by now | Nothing while the match goes on by itself. When it does not, they are believed like a member, also about what they said before |

The numbers that somebody names, the one that they said yes to and the one in which they stand, count while the match goes on only from whoever has a chair. Else whoever was just sent out could stop the match with one packet, by the highest number that there is. In the third row it stays possible for as long as the others need somebody: without that a match whose last holder is gone would stand still although the one who has the word is there. Whoever has to be kept out for good is banned.

Lists have a rule of their own (3.3): while I am stuck the list of somebody whom mine has sent out still counts. They may have come in again since, and hold the room by now. The list of whoever is banned never does, nor one from somebody who never had a chair.

No packet ends a program, makes memory grow, gives away a seat, or lets somebody be somebody else. **What is not defended against:** a member with a tampered program can spoil the match for all, with huge numbers, false `speaks`, last words that nobody said (3.8), or a room that closes ticks too fast. Among friends that is accepted; `kick` and a new match are the answer. A guest without any line to the real machine of a chair can be fooled by one that copies its `start`. And a holder can send a world with a right sum and any numbers in it: so a tick begins by bringing the world's numbers into their bounds (1.9).

## 3.2 The head: 48 bits, in front of every packet

| Field | Bits | Meaning | Anything else |
|---|---|---|---|
| format | 8 | 1. This byte and the next keep their meaning in every later format | The holder answers somebody who has no chair: `NO` with `NewerGame` if theirs is the higher number, `OlderGame` if it is the lower one. A `NO` of another format is understood, but only from somebody at whom I knock |
| kind | 3 | 0 `KNOCK`, 1 `NO`, 2 `PLAYER`, 3 `ROOM`, 4 `PIECE`, 5 `STRANGER`, 6 `PASSED` | 7: dropped |
| why | 5 | `Why.number` in a `NO`, else 0 | A number that is not known is `Goodbye` |
| game | 32 | The number of the match: the lowest 32 bits of `mixed(start, how many matches this start has opened)` (3.4), 1 instead of 0. 0 in a knock at a match whose number is not known | See below |
| visit | 8, only in a `NO` | Which visit of theirs it is about (3.4, 3.8). 0: not known | See 3.8 |

A packet of another match is dropped, so that an old match cannot disturb a new one. What still counts:

- a `KNOCK` with 0, and a `PLAYER` if I hold the room: they are answered (3.3);
- whatever comes from the match that I am on the way to. If that is my own because I come anew, only last words count for the chair that I had;
- the answer of my heir in the match that I have just left;
- while I am stuck, a `STRANGER` from the room (3.3), and the list of a match that came out of mine, or out of the same one as mine (6.8). It has the same `kin` as mine then, and whoever is banned by mine shows none.

## 3.3 Who may say what

A **member** has a chair in my list and says the life that I know there. Whoever has lost that chair counts as one only as long as their life has a say and the match does not go on by itself (3.1, point 7). **The room** is here the machine that my term or my newest yes names.

| Kind | From a member | From somebody else |
|---|---|---|
| `KNOCK` | Their list did not arrive: the holder sends it again | The holder goes through 5.1. Everybody else ignores it |
| `NO` | `Removed`, `Banned`, `Elsewhere`: from the room at once, and once I am stuck from anybody in this match, whether my list has them or not. `Goodbye`, "I have your word": only from my heir, about the match that I have left; nothing else ends my last words early. Any other reason is ignored. One about a visit before this one says no more than a `STRANGER` (3.8) | On the way into a match, from somebody there (5.1): `Out(why)` |
| `PLAYER` | Taken (3.5) | The holder answers, and a guest may; see below. Last words are kept (6.6) |
| `ROOM` | Only from the machine that `num` names. One exception: while I hold no room, whoever said yes to a number of mine that has not begun, or whose last words name me, may send me ticks under an older number that still counts | Once I am stuck it shows me where the match is. From whoever gives way to my list it says their term (6.6, point 2). Else ignored |
| `PIECE` of a world | Only from the machine that `num` names | Only on the way into a match |
| `PIECE` of a list | From the holder; from others see "Which list counts" | The same, and from somebody there on the way into a match |
| `STRANGER` | I come anew. From the room, with my match's number: once I am adrift. From the room with another number, or from anybody else with mine: once I am stuck | On the way, from a machine of the match whose list I have: I knock with the next visit |
| `PASSED` | Like the same packet from whoever said it, but no sign of life of theirs (6.6, point 2) | Kept, 8 of them at most, and counted once whoever sent it has a chair here |

**What the holder answers to a `PLAYER` of somebody without a chair**, whatever match it speaks of. The first line that fits:

1. Last words; or I am saying my own to them; or they speak of the match that I have left or am going to: nothing. They may stand still for want of my word, and as somebody new I would be nobody to them.
2. They were told `Removed`, `Banned` or `Elsewhere` before: the same again.
3. Their `start` was sent out: `NO` `Removed`, about the visit on which they were. One of their ids sits here under the `start` of another PC: `NO` `Elsewhere`. Not when it is the same PC, by the upper half of the two starts: then they have started the game again, nothing else of theirs runs, and it is my list that is old.
4. I am a program without a player that has begun again, and they speak of my match before: `NO` with the reason that its last list gives, under its number.
5. I am stuck: nothing. I may be the one that knows too little.
6. `STRANGER`. Whoever is banned hears it when they knock.

**Whoever is out hears it from guests too.** They may have been sent out, or sit at another PC by now, and whoever holds the room may have come after that. So a guest answers a `PLAYER` of my match without a chair that says `adrift` and is no last word, at most once in 30 steps:

- with `Banned`, `Removed` or `Elsewhere`, as its list says, if it has the newest list that it has heard of and is not adrift itself. A game that was started again at the same PC is at no other place here either, nor by any list that somebody shows it;
- the same if it is adrift and knew them with this very life until a newer list came. Then it is `Elsewhere` also when that other PC has left again: nobody is there who could give the chair back, and the others need the word that they give away when they hear it;
- with the list instead of the reason, adrift or not, if they stand in the guest's own number and do not hear it, and the guest has the newest list and knows everybody in it. The two may never have known each other. Whoever reads only the reason gives their word to somebody who is gone; by the list they give it to whoever sent it.

**Which list counts**, besides the one that the holder sends. `listed` is the mark of the list that I have, `spoken` the one that the newest word has named. The sender and I must both have a chair in it, I with my place, life and start. It must have the same `kin` as mine (3.7): whoever never had a chair in this match does not know it, so whatever they make up is no list. And whoever is banned by mine hands on none, but for the machine that my newest yes names: they may have got the room before anybody there had heard of the ban, and without their list I would stand still beside all others. The host sends them out once more.

| When | Which list |
|---|---|
| At once | The one that is `spoken`, from anybody and under any number: the mark proves it, also against whoever was sent out just now (`stamp`, 3.7) |
| At once, if I know nobody | One of the history right before mine, not older than mine, from somebody who stands in the very number under which it comes and says `listed` |
| At once, if the others mean somebody unknown | One that this somebody sends under a number of theirs, or under a newer one than mine came: they will go on with the list that they have. See below |
| Stuck | One from the holder of its number, whom I do not know; or whom I know, if that number lies between two of my yes: I wait for one that never comes |
| Stuck | One under a newer number than any of which I have heard a word. But if mine came under such a number too, only under a still newer one, or under the same one with more changes |
| Stuck | One of the newest room that I know of, with more changes than mine; or, if I know nobody, any that comes under another number than mine did |
| Stuck | One of the number under which mine came, with more changes than mine, if I lack the last one: nobody may have that any more, and whoever sits on this one may have what is missing *(measured)*. But the room of that number may have gone on by itself (5.8). So not if it gives the chair of somebody who has a say in my number, and has not left, to somebody else. Nor if I do not know somebody whose life has a say in my number, and that is not the first number of its room: it may have been given to two. I go on saying that I lack the last one |
| Stuck | The same of the room in whose number I stand, back to the first number of its line. But if I know nobody, not while I hear somebody who stands in a newer number of the room that my list is from |

Under one number only its room changes the list, one change after the other. So there the one with more changes is newer, whoever has it; between two rooms the count says nothing. One with fewer changes than mine, under the very number under which mine came, is from before it and never counts, also when I have heard no word of that room: whoever held it may have gone back to an older one. Nobody may have the last list of a room that is gone, so an older one has to do: whoever refuses it stands still for good beside the only one who could help (measured). If the holder's list shows me with another chair or life, I come anew. What I may count by a list of another history is in 5.8.

**Who hands a list on.** Whoever is adrift, to each whom they heard in the last 8 steps, at most once in 20 steps. To the one that I have said yes to and that has not begun also when I am not adrift, and every 4 steps, because it does not wait for long.

| My list is | I send it to whoever |
|---|---|
| the newest that I have heard of | says `listed: false`, or stands in an older number and may not know that they miss anything |
| the same, and I am stuck | also does not hear me; or is adrift and has not said yes to my number 30 steps after I did, so that they hear somebody else at that place; or says `fit` 0, if I know everybody: they may have this very list from another room and learn by mine that it counts here too |
| not the newest, and I am stuck and know everybody | is any of these: theirs may be older still, and then they do not know everybody whose word they have |

A stuck machine with the newest list, who knows everybody in it, also shows it once in 20 steps to three kinds of people who are adrift in an older number with a life that it does not know. Nobody else tells them, because only a room says `STRANGER`, and not while it is stuck:

- those who have a word that counts here, and whose player has or had a chair in it, or beside me in the room before (6.6, point 4), and is neither sent out nor banned: the old room gave them a chair, and then its word, because they were the only one whom it heard;
- those who have a chair in it under a later life and say no word of others: they may have heard last words that nobody else knows;
- those who are themselves a word that counts here: their player has that chair at another PC by now, and the life that they say has a say at that place. They slept through it, and everybody who knew them may be gone.

**Whoever sees that they are out**, stuck, by a list from somebody who has a chair in it:

- Under the number in which I stand, and the list says why: I give my last words to whoever sent it, under the place and life that it gives them (6.6), and my player reads why. That they were sent out on a visit before the one on which I sit here says nothing: I have come in again since.
- Under a newer number than any that I have heard of, and I have words of others or the list says why: I give all my words to whoever sent it, because my own may be the one that they need. If the list says why, my player reads that. Else I go back into that match by myself, unless my player is on the way to another place, and knock on as long as anybody with a line speaks of it, because nothing else would bring me back. Whoever has said nothing of it since I set out may be gone, and then my player reads that nobody answers. If it refuses, my player reads why.
- With neither of the two I stay where I am: nobody waits for me.
- The last words that I keep of somebody whom the list names go on to whoever sent it as `PASSED`, once for each time that it comes.

**When the others mean somebody whom my list does not know.** They came while I was cut off, and my newest yes names their place and life. As long as that is so I say `listed: false` and speak to everybody with a line, also to those who are not on my list (4.2). It is not so if they have a say in my number or the one before and are not on the last list of which its room spoke: then they are out by now, and my list is good. But whoever knows nobody, or has heard of somebody in a newer number, cannot rely on that: a room there may have given them their chair back.

**While I am stuck** nobody whom I know may be left to name the holder (6.8). So whoever has a line to me and speaks with my match's number shows me where the match is.

1. **A `ROOM`** under a number not older than mine, of a holder that I do not know: I knock at whoever sent it with my match's number and my present visit, at most once in 20 steps. The answer is the list (5.1, line 4). With my start and my visit in it, it is mine from then on. My world, place, life and yes stay as they are, and nobody parts from anything. Until I stand in that room's number I count nobody and begin no room (5.8), because no word of a room that I know has named that list. If somebody with a chair here sends a `ROOM` of my own number or of a holder who has a chair here, they only hand on ticks, and I do not knock.
2. **A `PIECE`** of a list is taken by the table above, without a knock.
3. **A `STRANGER`** says that my chair is gone. I knock with my next visit and come like anybody else, with a new life. I say goodbye to nobody. It does not count from somebody whom I heard in the last 8 steps and who has said yes to a number of mine: it was sent before that and came late. Nor while I wait to leave, nor while my player is on the way to another place, unless the ways have said that I am at that place already (part 0, point 9): then that place is this match.
4. My player has not asked for any of this. A refusal is not shown, and it is tried again after 120 steps. Until then I stay in my match, also when the way led into one that I have left before. Only whoever has given all their words away (above) is out for good and knocks on.

The price: whoever was in this match, is not banned and has a line to somebody who is stuck can draw them into a match of their own. Over plain UDP alone the two may have no line at all; then the player has to leave and join again.

## 3.4 `KNOCK`: 99 bits, 13 bytes; with a note 237 bits, 30 bytes

| Field | Bits | Meaning | What the holder does |
|---|---|---|---|
| shape | 32 | The lowest 32 bits of `mixed(mixed(World.shape, Pad.shape), seats)` | Another one: `NO` with `Differs`. A liar gets in and finds out by the sums (5.6) |
| house | 1 | A program without a player | It gets no chair, unless it comes back to its own (5.1) |
| visit | 8 | Which visit of this start it is: one more for each match that this program goes to, from 1 on, and after 255 comes 1 | The same as at their chair: the list again. A later one, 1 to 127 further on: they left, forgot what they promised, and come anew (5.3), but only if nobody has sat down on that chair in the last 20 steps. An earlier one, or one that has ended: a late knock, no answer. Whoever opened the match has 0 at their chair: they never came, so each of their visits is later, or after 128 other matches they would not get back to their own. A free chair forgets start and visit after 1,200 steps: no knock is that late, and whoever went to 128 other matches meanwhile would look earlier |
| wanted | 8 | The last visit for which their player has asked: this one if they have pressed Join, an older one if the machine comes by itself (3.3), 0 if there was none | Whoever was sent out gets in again only when their player has asked since (5.7) |
| there | 1 | As far as their ways know, the receiver is where their player wants to go (part 0) | The holder takes no notice. A guest at whom they knock without it does not ask for the room (5.1) |
| note | 1 or 139 | How their life before this one ended (6.8): what this program has noted with its last words, or the program before it last. If these are about two matches, the one about the match of which the receiver speaks. A 0 if there is nothing, else a 1 and `game`, 32 bits, `num`, 32, `me`, a place in 4 and a life in 7, and `with`, a group | It counts when that life is over and the match cannot go on without them. A `game` or `num` of 0, a place above 8 or life 0: dropped |

Without the visit a machine that left and came back at once would get its old life back, while somebody else still holds the word it gave away: one machine with two votes. And a late knock would give a chair to nobody.

**How a shape is computed** belongs to format 1: whoever changes it gives `FORMAT` the next number. All of it is in 64 bits, what is above falls off:

- `mixed(h, x)`: a = (h xor x) · 0xff51afd7ed558ccd; the result is a xor (a shifted down by 32).
- `named(name)`: begins with 16; for each byte b of the name h = `mixed(h, b)`.
- `bool` 1, `u8` 2, `u16` 3, `u32` 4, `u64` 5, `i8` 6, `i16` 7, `i32` 8, `i64` 9, `f32` 10, `f64` 11, `str` 12, `Vec<T>` `mixed(13, T)`, `Option<T>` `mixed(14, T)`, `Rng` 15, `Mark` 0.
- A struct begins with 17. For each field in its order h = `mixed(mixed(h, named(field)), shape of the field)`.
- An enum begins with 18. For each form, from the last to the first, h = `mixed(h, named(form))`, then its fields as in a struct. Fields without a name are called "0", "1" and so on.
- A pad begins with 19. For each field h = `mixed(mixed(h, named(field)), bits)`, with one bit more for a number with a sign; a `bool` has 1 bit.

## 3.5 `PLAYER`: 145 bits and the pads

"Yes to `num`. I have every tick before `first` of term `state`. From `first` on this is what I press."

A **number** has 32 bits: the place of the machine in the lowest 4, its life in the next 7, the count in the upper 21. It is impossible with a place above 8, life 0 or a count above 2,097,000. A **group** has 63 bits: 7 for each place, place 0 the lowest, with the life there or 0.

| Field | Bits | Meaning | Impossible, or without effect |
|---|---|---|---|
| life | 7 | The life of whoever says this, by its own list | 0: dropped |
| num | 32 | The newest number it said yes to. 0: it has no world yet | No possible number and not 0: dropped |
| state | 1 or 33 | The number in which it stands. A single 1 when it is `num`, else 0 and 32 bits | As `num`, or above `num`: dropped |
| hears | 9 | One bit for each place: a packet of theirs came in the last 90 steps or, once it has been adrift for more than 24, in the last 8 | A bit for an empty chair is ignored |
| adrift | 1 | Nothing comes forward for it | It counts for 8 steps |
| heir | 1 or 12 | It is gone, and its word belongs to whoever has this place, 4 bits, with this life, 7 bits | Place above 8, life 0: dropped. A life that I do not know there: ignored |
| speaks | 1 or 64 | A group: whose words it holds besides its own. Of two lives of one place only one (6.6, point 5). In last words also its own (6.6, point 4) | Lives that have no say do not count |
| less | 1 or 10 | One bit for each place: which of those words it has only lent (6.6, point 4) | After the 1 no bit at all, or one for a place that is empty in `speaks`: dropped |
| need | 64 for each bit in `less` | From the lowest place on: how much whoever gave the word knew, `state` in the upper 32 bits and `first` in the lower. The word counts for nobody who knows less | The upper half no possible number, or above `num`: dropped |
| fit | 2 | How well it can hold the room. 0 not at all: it waits to leave, has no world of this match, misses one that somebody can still give it (6.5, point 2), or knows nobody. 1: it is hidden and may be stopped at any moment, or its world was wrong twice (5.6). 2 a page. 3 a program | - |
| listed | 1 | It has the list that the room spoke of last, and that names whoever the others mean (3.3) | - |
| order | 1 or 14 | The host at the door: what 2, place 4, life 7. What 0: the door, `place` is `Guests` from 0 to 3. 1: send them out. 2: ban them. It is said until the list shows it. And 3 from anybody, with place and life 0: somebody knocks at this machine and the room does not answer them (6.5) | What 3 with a place or a life, a door above 3, a place above 8: dropped. What 0 to 2 from anybody but the host, or for a life that is not there any more: nothing |
| want | 1 or 140 | It needs a world: `at` 32, the tick of which it wants one. Of the one that is coming: `tick` 32, `below` 11, all pieces before that one are here, and `have` 64, one bit for each piece from there on | A tick that is not there: the newest world. Bits for a pack that nobody sends: it begins anew |
| first | 32 | It has every tick before this one, and the pads begin here | See below |
| count | 6 | 0 to 63 pads | - |
| pads | each 1, or 1 and its changes | What it holds down from tick `first` on, up to the last tick for which its player pressed something (7.2). A 0 is the same as the one before, the first is measured from `Default` | A tick that is closed, or 128 or more after the last confirmed one: nothing |
| idle | 1 or 7 | So many ticks more, 1 to 63, it has run without a press of its player, because its game is busy (7.2). Only if all pads fitted | - |

**The changes of a pad**: for each field 1 bit, and the whole field if that bit is 1. With the bit in front a `{ x: i8, y: i8, push: bool, choice: u32 }` takes 1 bit when nothing changed, 13 when one axis moved, 21 when both did.

**What counts of a packet that comes late.**

1. A packet is measured by the highest (`num`, `state`, `first`) that its sender has said before. Whatever is below it is late: only its presses and its `want` count, and above all not its `adrift`. Otherwise somebody far away names a machine that has long been back with the room.
2. **24 late packets in a row prove the opposite** (`DOUBT`): the last of them counts and is the new measure. A single packet that says too much would otherwise make the room deaf to every true one after it. For the agreement it is as if the packets before had been lost. Only last words are never taken back.
3. Last words count from the second equal one on (6.6): the same `num`, `state`, `first` and `heir`. After them one with the same numbers and no `heir` is late.
4. If I hold the room and `state` is my number, a `first` beyond the last closed tick cannot be: the packet says only "heard". Under another number it may be anything, because it counts only up to `cut` (6.3, rule 6).

**What a lie does**, against which nothing is done (3.1): too high a `first` makes ticks count as settled that are not there, and a crash may take them back. False `speaks` make few look like enough. The highest `num` of all leaves no number: the match goes on, but nobody can come in and the room cannot move. A false `want` costs the holder three pieces a step.

## 3.6 `ROOM`: 192 bits and the rows

| Field | Bits | Meaning | Impossible, late, or missing |
|---|---|---|---|
| num | 32 | The number under which the room speaks | No possible number: dropped. Below what I still count (6.3): dropped |
| term | 1 or 295 | The whole term, for somebody who does not stand in it yet: number, `line`, `from`, `cut`, `start`, 32 bits each; the rule, then the rule before it, each a group and the chief's place, 63 and 4 bits | Its number is not `num`; `line` is no number or above `num`; `from` is neither 0 nor a number below `line`; `cut` is after `start`; a chief above 8, or one without a life in the rule: dropped. If it is missing and I do not know the term, only the number counts (6.3), not the rows |
| list | 24 | The mark of the list that is right: `changes` 8 bits above the upper 16 bits of its sum | Another one than mine: I say `listed: false` until it has come |
| first | 32 | The rows begin with this tick | See "A hole" and "A late word" |
| count | 7 | 0 to 127 rows | - |
| margin | 8 | How early my presses come: the first tick of which the room has none of mine, less the next one that it closes, plus 127; at most 254. 255: none has come, I was not heard for 8 steps, or have not said yes to this number. Then I go by what was said last (4.4) | - |
| lag | 8 | How many ticks before the end the settled ones stop. 255: not told | Settled never goes back |
| sum | 32 | Of the world before tick `first + count` | Another one than mine: I ask for the room's world (5.6) |
| rows | each 1, or more | What every seat did | A state of 3: dropped |

**A row** is one bit 0 if it is as the row before. Else it is a 1, and for each seat 0, "as before", or 1 and 2 bits: 0 `Empty`, 1 `Away`, 2 `Here`. After `Here` come the changes of the pad, measured from what that seat held down in the row before, or from `Default` if it was not `Here`. The bit in front that a pad has in a `PLAYER` is not there. The first row is measured from the one before `first`, which the reader has.

The rows for one guest begin with the first tick that it has not said to have. So whatever got lost is in the next packet, and nothing is ever asked for again. Rows go in, the oldest first, until the packet has more than 960 bytes, and end at a tick whose sum is known; pads the same. Rows that I have already are compared and not run again.

**A hole.** If `first` is after the last tick that I have confirmed I cannot read the rows. The rest counts like a word without rows that ends at `first + count`. The hole closes with my next packet, because the room starts at what I said I have. Rows may begin at a world that is still on its way (5.2).

**A late word** ends before the newest one of the same number. It brings no rows, and says nothing new about the list and the pace. But one with a hole can end anywhere, so a single spoiled one could hide all true ones after it. When for 24 steps even the newest word that comes from the room in each of them is late, the one that they are measured by was spoiled, and is forgotten. That counts steps and not packets, because after a sleep dozens of old ones come at once *(measured)*.

The room is right by definition: only the machine that `num` names is believed, and nothing defends against its lies.

## 3.7 `PIECE`: 136 bits and up to 1,083 bytes

| Field | Bits | Meaning | Impossible |
|---|---|---|---|
| what | 2 | 0 a world, 1 the list | 2, 3: dropped |
| num | 32 | The number under which it is sent. For a list: one in which the sender knows who is who, so whoever has only one from another history gives the number under which that came (5.8) | No possible number: dropped |
| mark | 32 | Which one: the tick of the world, or the 24 bits of the list | Of a list more than 24 bits: dropped |
| index, total | 11, 11 | Which piece of how many | `index` not below `total`; `total` above 485 for a world, above 6 for a list: dropped |
| bytes | the rest | Every piece but the last has exactly 1,083 bytes, the last 1 to 1,083 | Another length: dropped |

**Collecting.** A piece with another `mark`, another `total` or of another holder than those collected so far begins anew. Only a world with an older tick of the same holder is dropped, until no new piece has come for 60 steps: a spoiled piece may have named a tick that never was. A piece of a world that is here already is no sign of life, a new one is.

**Which list the holder means.** The one whose mark is the `list` of its newest word. All of its words may have got lost, so a piece from the holder itself says it as well, if its number counts (6.3, rule 4) and is newer than that of the newest word, or is the same and the list has changed more often. A word of that number that comes later names no older list again. When all pieces are here the list's own mark has to be theirs, also on the way into a match.

**A world** is put together when all pieces are here (`parcel.blood`):

| What | Size |
|---|---|
| sum of all that follows | 4 bytes, the lowest first |
| tick: this is the world before it | 32 bits |
| the term, as in a `ROOM` | 294 bits |
| settled | 32 bits |
| the row of the tick before, measured from all seats `Empty` | as in a `ROOM` |
| nothing, up to a whole byte; then the world | the rest |

It is refused if the sum is wrong, a value is impossible, a byte is left over, `settled` or the term's `start` is after `tick`, or `tick` is 2^31 or more: no match is older than a year, and whoever left one near the end of the count would take that tick along. Then all pieces are forgotten and asked for again. A world is only collected if its number counts, if it is not from before what I have confirmed in my own number, and if I need one: I have none, mine is wrong, or this one is newer.

**The world as bytes** is what the derive writes: numbers with their lowest byte first, `bool` one byte, a list and a text 4 bytes length and what is in it, `Option` and an enum one byte for the form and its fields, `Rng` its state in 8 bytes, `net.Mark` nothing. Every not-a-number is the same one: 0x7fc00000, or 0x7ff8000000000000. A length that is longer than the bytes that are left is refused, so no lie reserves memory.

**A sum** over bytes: h = `mixed(20, length)`, then for each 8 bytes, the lowest first, the last ones fewer, h = `mixed(h, them)`. Of a world the lowest 32 bits travel, in the mark of a list the highest 16. It finds mistakes, not attackers.

**The list** has the same form as a world:

| Field | Form | What it says | Refused |
|---|---|---|---|
| guests | `u8` | the door, 0 to 3 | above 3 |
| host | `u8` | the host's place | neither 8 nor a seat |
| changes | `u8` | one more with each change; after 255 comes 0, and newer means 1 to 127 further on | - |
| kin | `u64` | drawn by whoever opened the match, and the same in every match that goes on with this one (6.8). Only this list tells it, so only whoever had a chair knows it | - |
| stamp | `u64` | drawn anew by the holder whenever it sends somebody out. They have the list from before and could reckon the next one, and find another that has the same mark | - |
| out_of | list of `u32` | the numbers of the last matches that this one came out of, the newest first (6.8) | more than 4 |
| sent_out | list of `u64` and `u8` | the starts of the last ones who were sent out, and on which visit each was (5.7) | more than 8 |
| chairs | list | one for each seat and the last for a program without a player: life `u8`, taken `bool`, start `u64`, visit `u8`, `line` and `since` `u32` (since when it is held, 4.3), ids, name | not 2 to 9 of them; a life above 127, or 0 where it is taken; more than 3 ids; an id above 80 bytes; a name above 128 |
| banned | list of `str` | ids | more than 32; one above 80 bytes; an empty one, because everybody who plays their own copy has an empty `owner` |

**What a program draws** (`drawn`) is the lowest 8 bytes of a SHA-256 over what it is for (`kin` or `stamp`), its own `secret`, which nobody else ever hears, its start, and a count: for `kin` how many matches it has opened, for `stamp` its clock. Whoever has seen many of them can reckon none of the others.

`List.sit` and `List.ban` keep to the same limits and leave out an empty id, so nobody else has to look after them. A list with another number of chairs than mine is not taken: the rules count on their number of seats. On the way into a match I take none that gives my player the last chair, or my program without a player a seat.

## 3.8 `NO`: 56 bits, 7 bytes. `STRANGER`: 49 bits, 7 bytes; with a note 187 bits, 24 bytes. `PASSED`

A `NO` is only the head; one byte more and it is dropped. A `STRANGER` has the same note behind the head as a knock (3.4): a program without a player that stands again does not look for its old match, and whoever speaks to it learns by that how its old program stood (6.8).

**Every `NO` is about one visit** (3.4): that of the knock which it answers, or the one with which they had their chair here. Else somebody who was sent out, asks again and is let in would read a moment later why they had been sent out, because a late packet from before says so *(measured)*. About a visit before the present one:

- on the way into a match it is ignored;
- in the match it counts like a `STRANGER`: whoever says that does not know of this visit, and perhaps that machine is the one that lacks the last list.

**A `NO`** is said once for each packet of theirs, at most once in 20 steps and for 120 steps from the first; then the room calls `part(peer, why)`. So a lost `NO` does no harm. What is said again and again gives way to an answer about a newer visit, and that one has its own 120 steps: else whoever asks again, before the last no about their visit before was said, would hear nothing but that one. Whoever had a chair here gets it every 20 steps also when nothing is heard of them, for 960 steps or until they close the line: they may be asleep or hear nothing for a while, and once this room is gone nobody else can tell them. The line stays longer:

- as long as their word may be needed and is not here: the rule counts it, or the rule before does and nothing is settled under this number, and their last words did not come twice. A closed line would be the first that they learn of it, and their last words would find no way back;
- while this machine is on the way into another match, or is in there by now: they may be on the way to the same place, and the two need their line there.

When they sit down again before that, both end. After a `STRANGER` the line stays. 64 peers are remembered with what they were told; one more pushes the oldest out, and its line is closed if it was a `NO`.

**`PASSED`**, somebody else's last words handed on (6.6):

| Field | Bits | Meaning | Impossible |
|---|---|---|---|
| place | 4 | That of whoever has left | Above 8: dropped |
| start | 64 | Their `start`: the same life at the same place may be somebody else in another history (5.8) | - |
| said | the rest | Their last `PLAYER` as it was, with the one whose word it is now for `heir` | No `heir`, or pads: dropped |

A member with a tampered program can hand on last words that nobody said (3.1).

## 3.9 Sizes

Reckoned from the bit counts, with the pad of 3.5, 60 packets a second and 120 ms round trip: 11 pads and 8 rows are on the way at any time. All of it once for every open line, and without what a way wraps around each packet: 28 bytes for UDP, while WebRTC about doubles small packets (measured).

| What the players do | `PLAYER` | `ROOM` for 2, 4, 8 players | A guest sends | A guest gets, 2, 4, 8 | The holder sends to all, 2, 4, 8 |
|---|---|---|---|---|---|
| Nobody changes anything | 20 bytes | 25, 25, 25 | 1,200 B/s | 1,500 | 1,500, 4,500, 10,500 |
| Every stick moves in every third tick | 29 | 41, 56, 87 | 1,740 | 2,460, 3,360, 5,220 | 2,460, 10,080, 36,540 |
| Every stick moves on one axis in every tick | 36 | 55, 85, 145 | 2,160 | 3,300, 5,100, 8,700 | 3,300, 15,300, 60,900 |
| Every stick moves on both axes in every tick | 47 | 71, 117, 209 | 2,820 | 4,260, 7,020, 12,540 | 4,260, 21,060, 87,780 |

At 40 ms the last line is 34 and 42, 59, 94 bytes, and the holder of 8 sends 39,480 B/s.

When everybody changes everything in every tick 63 pads fit into a packet, and so many rows with 2, 4 and 8 players: 127, 89, 44 if 16 bits change (a stick), 71, 35, 17 with 48, 58, 29, 14 with 64, and 30, 15, 7 with 128. So with 8 players and 128 bits the guests fall behind above about 100 ms, and `trouble` says so. Up to 48 are fine for everybody.

A world of 27,000 bytes, 1,000 round bodies, is 26 pieces and goes out in 9 steps, 0.15 s. 48,000 bytes: 45 pieces, 0.25 s. 100,000: 93 pieces, 0.52 s. The most, 524,288: 485 pieces, 2.7 s. The usual list of 4 people has 310 bytes, 8 people with two ids each 1,166, the longest possible 6,474, 6 pieces.

# 4. Time

The waiting times and limits stand in `net/numbers.blood`. Section 4.9 lists them with their reasons.

## 4.1 Two clocks

A **tick** is due every 16,666,667 nanoseconds of `Net.now()`. A **step** is as long, counted on the machine's own clock (`Core.clock`). Waiting times count in steps, so they do not depend on how often a game calls `step`. On Windows the clock also runs while the machine sleeps; that is how a machine learns that it slept. In pages on phones, Macs and Linux it stands still: there `Hidden(false)` tells the same (4.2, point 3).

`Room.step` may be called 20 or 240 times a second. A call in which no step is due takes in what came, runs this player's tick if one is due, and makes the picture. Everything else happens once for each step. So on any screen a machine sends nobody more than 60 `PLAYER` and 60 `ROOM` a second for the match it is in. Pieces and last words come beside them.

## 4.2 One step, in this order

1. `Net.wish()`; if there is one, `join` it. An empty one opens the door as `invite` does, but no window of Steam's. Nobody has pressed anything, so what the player reads stays.
2. Without the lock: once a second ask `Net.who` about this machine and everybody with a line, and `Net.doors`; fetch at most 256 news. Then take the lock.
3. If more than 24 steps passed since the last step, or `Hidden(false)` is among the news, what lies there is old: it is taken in, but does not count as "something came forward". Unless it is alone the machine is adrift until something new comes, and all its waiting begins in this step.
4. Take in the news as they came, except for the words of the room (`ROOM`): those wait until everything is read, or until a `Left`. Then the newest is read first, because it has all that the older ones have. If it could not be taken, all are read once more, the oldest first: last words bring the ticks in several packets that follow on each other. The words count before the `Left`, because a page that is closed says its last words and ends its line in the same moment. Else the heir lacked ticks, and of two players the other one stood still for good *(measured in real browsers)*.
5. If this machine waits to be the holder: begin, if it can (6.3).
6. Decide whether to name somebody (6.4 and 6.5), then point 5 once more. Look whether a new match has to be opened (6.8). As the holder do what the host wants and see to the chairs (5.7, 5.8).
7. If it is the holder: close the ticks that are due (4.3).
8. Look how early its presses come, and run its own ticks (4.4).
9. Write the packets of this step as errands, by the table below.
10. After points 5 to 9 for each step that is due: make the picture and the cues (part 8), let go of the lock, run the errands `send`, `open`, `part`.

Reading comes before deciding and closing, so that a machine that slept decides nothing by what it knew before.

**What goes out in point 9.** For each pair the first line that fits, except where it says "beside".

| Who | To whom | What | When |
|---|---|---|---|
| KNOCKING | whoever may let it in (5.1) | `KNOCK` | every 20 steps |
| stuck | whoever shows a room that it does not know (3.3) | `KNOCK` with its present visit | at most every 20 steps |
| LOADING | everybody on the list of the other match | `PLAYER` with number 0, and `want` | every step |
| ROOM, HELD | a chair that was silent for 60 steps, also if it asked for a world | `ROOM` without rows: whoever comes back learns who the room is | every 16 steps |
| ROOM, HELD | a guest who lacks the list | its pieces, at most 6 | all at once every 20 steps, a newer list within 4; in between the next line that fits |
| ROOM, HELD | a guest who needs a world | up to 3 pieces of it; if none is due, a `ROOM` with the rows from that world on (5.2) | every step |
| ROOM, HELD | every other guest | `ROOM` | every step |
| HELD and adrift, or waiting for its own new number | everybody on the list | `PLAYER`, beside the lines above | every step |
| GUEST | the holder | `PLAYER` | every step |
| GUEST | every other guest, also one who has just come from another match | `PLAYER` | every 30 steps, at another step for each place |
| ADRIFT, WAITING | everybody on the list | `PLAYER` | every step |
| stuck; or the others mean somebody unknown; or adrift without the last list of the room (3.3) | everybody else with a line | `PLAYER` | every step |
| ADRIFT, or has said yes to them, and has the last list of the room (3.3 has the cases without it) | whoever was heard in the last 8 steps and misses it, or stands in an older number | its pieces, beside the lines above | with the yes, then every 4 steps to whoever has that yes and every 20 to everybody else |
| stuck, and has the newest list of its own history | somebody who is adrift in an older number, is out by that list, and is needed here (3.3) | its pieces | in every 20th step |
| WAITING | the one to whom it said yes, if they name the same number and have fewer ticks | a `ROOM` under the old number with those ticks, beside the line above | every step |
| ROOM of a match that came out of another | whoever has a chair and has not come yet (6.8) | the pieces of its list, beside the `ROOM` without rows | every 16 steps |
| whoever says `PLAYER` in every step by these lines | somebody who was last heard in another match; while its player is on the way to another one also who has said nothing yet or may have left | the same | every 10 steps instead |
| PARTING | everybody of the match it leaves, and anybody else with a line who is not in the match into which it goes | its last `PLAYER`; ticks and the list as in 6.6, point 2 | twice the first time, then once in every step, at most 30, until the heir answers |
| whoever has heard last words | the one who has to take that word and does not say that it has it; if that one is silent or unknown and this machine is stuck, everybody (6.6, point 2) | `PASSED` | every 8 steps, as long as the leaver has a say in the rule or the rule before, or left out of a number above its own |
| stuck, and keeps last words of somebody whom only a newer list knows | whoever sent that list (3.3) | `PASSED` | once each time that it comes |
| whoever has the word of somebody who left | them | `NO` with `Goodbye` | for each of their packets, once in a step |
| the holder | whoever is not let in, was sent out, or speaks as a member without a chair | `NO`; or, unless the holder is stuck, `STRANGER` if they only have to knock | when they speak, at most every 20 steps (5.7); whoever had a chair gets a `NO` as often without speaking (3.8) |
| the holder | whoever speaks with another life than their place has | its list (3.1) | at most every 20 steps |
| GUEST, with the present list | whoever is out by it and adrift (3.3) | `NO`; its list if they stand in the same number and do not hear it | when they speak, at most every 30 steps; the list in every 20th step |

## 4.3 When a tick closes

The room never waits for a player. In a step in which a tick is due it closes one. For each seat it takes the first of these that fits:

1. the press that came for this tick: `Here(press)`;
2. else the last press it took from this start of the program, for at most 60 ticks: `Here(last)`;
3. else `Away`, as long as the chair is somebody's;
4. `Empty` for a chair that is free or whose owner has said their last words (twice, 6.6), for one tick when a chair goes to another person, and for a newcomer until their first press is in time. Whoever comes back while the chair is still theirs is `Away` until then; if it had been freed, `Empty`. In the first tick of a chair nobody is there, however early their press is.

That row is the truth from then on, also for the player whose press came too late. A machine keeps the last 512 rows with their sums.

**A new room repeats no press of whoever had the chair before.** For everybody it counts the 60 ticks of point 2 from its own first tick, because it does not know when the press in the last row came. But if the chair has changed hands with that first tick, that press is from another program, and a figure would go on for a second with what was held down when its player's game died. The rows do not tell it: they come before the list or after it, can be taken back, and a newcomer has none. And a press for the very first tick would hide it, which is why point 4 gives that tick to nobody.

**So the list says of every chair since when it is held.** `Chair.line` is the line (6.2) of the room that gave it. `Chair.since` says which tick of that room came next, with a mark if the chair was somebody else's until then. Each machine remembers the last eight lines of which its own history is made, each with its `from` and its `cut`. So it knows since when somebody is there:

- The chair is from one of these lines, or from one before all of them: since that tick, or since the first tick of a later line, if that began with an earlier one.
- It is from another line, a room whose ticks were never here. A line comes from none that is newer than its `from`, so what lies between the two numbers is of another history. Here they are there since the first tick of the line that took this list along.
- Both are 0: since before the first tick. So it is for whoever opens a match, and for everybody when a new one goes on with an old list (6.8), where numbers begin again.

If an older list gives the chair back (5.8), it also says since when, and the press in the last row goes on.

**The room has no world of its own.** The world of the core is the room's: the holder's own player runs exactly at the room's tick, their press goes straight into the row, and nothing is guessed or run twice there. For a tick without a press of theirs (7.2, 4.8) points 2 and 3 hold as for any other seat.

**The sum** of a tick is taken the first time a word ends there, and kept with the row. A new holder needs no sums for the ticks before it.

## 4.4 How a guest stays early enough

A guest runs ahead of the room's word, so that its presses reach the room before their tick closes. The room tells in every word how many ticks early the newest press came (`margin`). The guest looks at it in every step, but after a change of its pace not again for 16 steps:

| How early | What it does |
|---|---|
| 2 to 5 | nothing |
| below 0, so 3 or more ticks are missing | runs the missing ticks at once, at most 6 |
| 0 or 1 | until the next look each tick comes 1/16 of a tick earlier for each missing tick |
| 6 or more | until the next look each tick comes 1/16 later; 2/16 if it was giving back already and is no less early than at the look before |

Leaving out whole ticks would let the picture jump. The smooth change is assumed to be invisible.

The room speaks of a press that was made one round trip ago. So:

1. **The guest adds what it has gained since that press, and takes off what it has given back.** The room had every tick before the last one in its word, so the guest knows for which tick that press was. A tick that it ran at once counts as one, one that came earlier or later as a sixteenth or two; the sum is rounded. Else a guest over more than 16 steps there and back made up for the same ticks two or three times and was up to 13 ticks too far ahead: then each change of the others shows as a larger correction *(measured)*.
2. **The room says nothing** (`margin` 255) about the presses of somebody who has not said yes to its number yet, or of whom nothing has come in the last 8 steps. What a new room knows of the guests is old, because they speak to each other only every 30 steps; and over a line that is cut in one direction the newest press gets older without being late. Else everybody ran up to 18 ticks too many after each change of the room *(measured)*. Less than 8 steps are too few where packets vary by 6 (measured).
3. **When the room says nothing any more, the guest goes back to what it heard when its newest press came.** All that the room said after that was this press getting older.
4. **A guest that stood still knows by itself that it is late** (4.8). It takes off by how much less it is ahead of the room's word than before. If it waited for the room to tell it, 8 of its presses came too late instead of 2 with 100 ms there and back, 77 instead of 55 with 330 ms (measured).
5. **Whoever holds the room forgets what an earlier one has said of its presses.** As a guest again it waits until the new room says how early they come.

**Why 2/16.** Where the lease stops the room once in 17 ticks (4.5), the match loses just what a guest gives back with 1/16. Somebody 21 ticks too early was still 20 too early after 1,000 steps, and ran as many more ticks again in each. With 2/16 it is 7 after 400 steps (measured).

At 120 ms round trip a guest is ahead 7 ticks for the way and 2 to 5 for the margin, and 13.5 old ticks are run again in every step (measured; 6.4 at 40 ms, 9.7 at 80).

**After it became the holder** a machine is still ahead of the room's tick. Its own ticks then come 1/16 later each until the two are the same. Its presses for those ticks are known already, so none is lost.

## 4.5 How far ahead, and how far a room goes alone

**A machine plays at most 60 ticks ahead of the room's word.** After that its world stands still. The change of the room takes 28 to 35 steps from the crash to the new room's first word (measured). How many pictures stand still for the others, middle value and most, with 4 players (measured, 100 crashes each and more):

| Ahead at most | 40 ms | 80 ms | 120 ms |
|---|---|---|---|
| 32 | 4, 6 | 9, 12 | 15, 18 |
| 48 | 0, 0 | 0, 0 | 0, 2 |
| 60 | 0, 0 | 0, 0 | 0, 0 |

With 60 nothing stands still up to 200 ms (measured). The price: up to 50 ticks are run again in one step after a crash, 3 ms for 1,000 things (part 10). More is not possible: 60 and the 64 below have to fit into the 128 worlds that a machine keeps.

**The lease.** A room closes tick t only if

    t < max(settled, start) + 32   and   (t < settled + 64 or t == start)

`start` is the first tick of its number. The first half keeps a room that is cut off from going on alone for long. The second half is for one that is cut off and names itself again and again: it would get 32 fresh ticks for each number, about 1,600 after 30 seconds, and nearly always all of them were taken back (measured). So it closes at most 64 beyond the last settled tick, and one more for each number, which a number needs so that it can be settled at all. No machine runs a tick 127 or more beyond the last settled one. So going back never needs a whole world.

**So a match keeps the pace only over so far a way.** A tick is settled when enough of those with a say have it and the room knows that, which takes a round trip. The match runs by the clock as long as enough of them, the holder among them, are within 500 ms there and back of whoever holds the room. Beyond that it goes on, but slower: at 570 ms about 93 of 100 ticks. No world differs. After a crash the plan's quarter of a second holds for 120 ms; beyond 500 ms it may take a press.

## 4.6 When a room counts as gone, and patience

**Gone after 24 steps**, 0.4 s, in which nothing came forward (2.1). A new piece of a world is a sign of life like a new tick; the same piece once more is none. A silence of 300 ms never replaced a room in 1,200 tries, one of 500 ms did in 118 of 120 (measured). It is shorter than the 60 ticks ahead, so there is time to change the room before anybody stands still.

**Gone at once**, when the one that this machine said yes to last has said their last words, for example in the same moment as the room.

**Patience.** A new room needs three ways: the naming, the yes to it, its first word. If a machine always named another one after 24 steps, the names would overtake each other over far lines: with four players 400 ms apart 30 of 30 matches stood still for good after a crash (measured). So:

    tries      how often this machine has said yes since a tick was last settled
    patience   24 << min(tries - 1, 3) steps, from the last yes; 24 while tries is 0
    gone       24 steps while tries is 0, else min(2 * patience, 192);
               in both cases at least 8 steps more than the longest pause of the room lately

The `min` stands inside of the shift, because `<<` loses bits without a word and a shift by 64 ends the program.

`gone` is larger after a yes because a new number settles its first tick only when the farthest one it needs has answered. `tries` goes back to 0 when a tick of the present number is settled. At 120 ms all this changes nothing. With five players 500 ms apart 12 of 12 matches went on after a crash, and none when the patience stayed 24 (measured).

**A pause that the room made lately does not say that it is gone.** When the way there and back takes longer than the 32 ticks of the lease, the room waits in every round trip, and more than 24 steps once it has closed many ticks at once, because their answers come at once too. Everybody would take it for gone each time and ask for the same machine again, for as long as they play *(measured)*. So each machine remembers how long the room paused when it was more than 24 steps and the same holder then went on; more than 60 count as 60. It forgets that when there was no such pause for 240 steps, and at once when somebody else holds the room. The time for which its own program slept is no pause of the room. The price: a crash of such a holder is known up to 44 steps later.

**What brings nothing forward, and when a yes stays:**

- *Whoever gives the room up has heard nothing by that.* A room counts what is settled, a guest what it has; that a machine counts otherwise from then on is no sign of life. Else it said yes to the next one up to 192 steps later, and the others were not enough without it *(measured)*.
- *Whoever would be named again keeps the number.* When the patience is over and the choice (6.5) falls on the same machine, that is one more try but no new number, unless somebody has spoken of a higher one. That machine may have begun with the last yes already, and under another number its first word would count no more (6.3, rule 4).
- *Whoever hears the room of a newer number waits for it as for somebody it has named.* The patience runs from that word on, and the yes is not given up for what that machine lacked when it was heard last (6.5, point 7): a room that has begun lacks nothing, and may have to send a whole world first. Else whoever comes back names another one in the next step, the room asks everybody again, and so on without end *(measured)*.

## 4.7 The first steps of a new room

Everybody ran on while there was no room. So for its first 30 steps the new room may close more than one tick in a step: after the first one each further tick t only while

    t + 3 <= low   and   t + 3 <= the next tick of its own player

`low` is the first tick for which a press is missing. Only seats count that were `Here` in the last closed row, have not said last words, and were heard in the last 8 steps; in the first 30 steps of a room that began after a goodbye, in the last 90, because until then the guests spoke to each other only every 30. The ticks that a guest has run without a press (`idle`, 3.5) are not missing: no press will come for them. The players are with the new room after one word (measured).

**In the first 12 steps it closes a tick only if it is before `low`.** After a goodbye the presses of the last round trip went to the old room only, and the new one has to get them first. Else 2 to 7 of 100 presses of the 40 ticks after a goodbye were replaced by the last ones (measured). After a crash hardly any are, because the change takes longer than the way.

**It catches up in the same way, for 30 steps, after every hold and every stall of the room (4.8).** Else everybody stays ahead of it: after one second without any line, with three players at 120 ms, its own player for 10 s and the guests' presses for 7 (reckoned).

## 4.8 After a stall

A machine that is more than 250 ms behind does not make up for it: the next tick is due at once, and the steps between count as passed. What that means:

- **A guest** takes the room's newest word, runs up to 128 ticks of it in one step, and is in the present. Its lead is gone, so its presses come late until the pace has made up for it, about half a second at 120 ms (reckoned). The room repeats their last press for that time.
- **A holder** that stood still for more than 24 steps finds a new room and becomes its guest. Its own ticks that nobody has are taken back, at most 64.
- **A room that is still the room afterwards**, because it was shorter or because only two are left, is as many ticks behind the others as it stood still, and would stay so (measured). So it runs the ticks that its own player missed at once, at most 60, without a press of theirs (4.3), and catches up (4.7). What its game presses in that step is for the ticks after them. Whoever is alone in a match makes nothing up.
- **A game that is busy** is no stall: the stand-in goes on (part 7).

**Who gets a world instead of rows:** a guest that is more than 128 ticks behind, unless what it has goes on from a packed world that the room still keeps, because so long the rows and sums from there on are kept too. And a guest in an older number when one packet does not hold all rows up to the first tick of the present one: it takes those at once or not at all (6.3, rule 7), so fewer would never help it.

## 4.9 All limits

| Name | Value | Why this value |
|---|---|---|
| `TICK` | 16,666,667 ns | 60 a second |
| `STALL` | 250 ms | A picture that stood still for longer jumps anyway. Assumed |
| `RING` | 128 worlds | 60 ahead + 64 not settled + 4 |
| `KEPT` | 512 rows | The ticks after a world must still be there when it arrives |
| `AHEAD` | 60 ticks | 4.5, measured |
| `LEASE` | 32 ticks | More than a round trip: 533 ms |
| `DEPTH` | 64 ticks | 4.5 |
| `EARLY_LEAST`, `EARLY_MOST`, `PACE` | 2, 5 ticks, 16 steps | 4.4. After 16 steps a sixteenth of a tick is a whole one |
| `REPEAT` | 60 ticks | Shorter, and a bad line makes a figure stutter; longer, and somebody who is gone runs on. Assumed |
| `GONE` | 24 steps | 4.6, measured |
| `PAUSES` | 240 steps | 4.6. A pause that belongs to the way comes again after one round trip, 60 steps at most |
| `PATIENCE`, `PATIENCE_MOST` | 24, 192 steps | 4.6. 3.2 s are more than four round trips of 700 ms |
| `WELCOME`, `CATCH_UP` | 12, 30 steps | 4.7. 12 is a round trip of 200 ms |
| `LATELY` | 8 steps | "Heard just now": some packets in a row may be late or lost |
| `REACH`, `GREET` | 90, 30 steps | Two of three greetings may get lost. `REACH` is also the longest that somebody waits who wants to leave (6.6) |
| `SELDOM` | 10 steps | A way takes ten packets a second from somebody without a seat there, and a knock has to get through beside these six |
| `DOUBT` | 24 packets in a row | A bad line brings one packet of five late (11.3). 24 in a row are something else (3.5) |
| `SILENT` | 60 steps | Whoever was silent for so long loses their say until they are back (6.4) |
| `STUCK` | 120 steps | Whoever hears but takes nothing for 2 s must not block the others |
| `TOLD`, `OUT` | 60, 300 steps | A line that is down for less than a second is not worth a word. Assumed |
| `GIVE_UP` | 600 steps | When a program without a player that hears nobody with a seat begins again (6.8). Steam itself gives up a line after 10 s (read). Assumed |
| `TURN` | 60 steps | Three knocks, before a knock may open a new match (6.8). Assumed |
| `TOGETHER` | 600 steps | So long two halves that both played on become one again (6.8). Assumed |
| `PARTING` | 30 steps | 1.5 times a round trip of 300 ms. Assumed |
| `STEADY` | 300 steps | So that a room does not wander (6.5). Assumed |
| `KEEP_SEAT`, `HOST_GONE` | 18,000, 3,600 steps | 5 minutes, 1 minute. Assumed |
| `KNOCK_AGAIN`, `KNOCKS` | 20 steps, 30 times | 10 s until "Nobody answered." |
| `NOBODY_THERE` | 2,400 steps | Only a net under the ways: they tell within 35 s (`ways.md`) |
| `STRANGERS` | 64 | So many are remembered, so that each gets an answer only once in 20 steps. Assumed |
| `COME` | 1,200 steps | The largest world takes 3 s, and a chair for a knock that arrived late must not stand in the list for ever (5.2, 5.8) |
| `REFUSE` | 120 steps | 6 times `NO`, so that one arrives; eight times as long for whoever had a chair (3.8). A machine that knocks at its own match by itself gives up after as many, and tries again after as many (3.3) |
| `NEWER` | 4 steps | So late at most a list goes out that has changed |
| `PIECE_AGAIN`, `PIECES`, `PIECES_ALL` | 20 steps, 3, 6 | Pieces in one step to one, and to all: 400 KB/s at the most, for a third of a second |
| `PACK_OLD` | 480 ticks | A little less than `KEPT` |

`ELSEWHERE` there is no limit but a mark: a line that no number can have (5.8).

These stand where they are used:

| Name | Value | What |
|---|---|---|
| `BUSY`, `FETCH` | 50 ms, 256 news | `busy.blood`. Three ticks, of the 2 to 5 that guests are early (part 7). 8 machines on two lines are 960 news a second |
| `LINES`, `STAYS`, `ROWS` | 8, 64, 960 bytes | `core.blood`. The lines of its history (4.3) and the last stays (5.8) that a machine remembers. Rows or presses in one packet |
| `OVER` | 64 | `desk.blood`. Lines that are gone for good (7.2) |
| `LONG` | 180 steps | `desk.blood`. So long somebody is silent who may have left the place where this player seems to be already (5.1). A program that stands still for a moment does so for less. Assumed |
| `TERMS` | 8 | `stuck.blood`. The last numbers in which it stood (6.6) |
| `UNKNOWN` | 8 | `agree.blood`. Last words of somebody whom its list does not have (6.6) |
| `KEEP`, `NEAR`, `STALE` | 0.85, 12, 30 ticks | `picture.blood`, part 8. Assumed, to be judged by eye and ear |
| `PART`, `LARGEST` | 1,083, 524,288 bytes | `packet.blood`, parts 3.7 and 10 |

# 5. Coming, staying, going

## 5.1 At the door

**Setting out.** `join(place)` calls `Net.dial`. It does nothing if the place is the link of one of this player's own doors and nobody with a line speaks with the number of another match. What the ways' `wish()` gives does nothing there either as long as somebody with a seat in this match is heard: a click on a friend's name may mean one with whom this player plays already.

- `false`: `Out(NoSuchRoom)`, and nothing else happens.
- `true`: the ways try to reach the place, and tell `Came` for each machine there or `Refused` once, at the latest after 35 s (`ways.md`).

A new `join` ends the one before. Until this is decided no new sign goes up; it follows afterwards (part 0, point 9).

**Knocking.** The machine knocks at everybody who has a line and whose newest packet carries the number of another match, or who has sent none yet and has no chair here: every 20 steps, at most 30 times each. Also at somebody who has a chair here and speaks of another match: after "Play on without them" the old link brings the two halves together again. It does not knock over a line on which it has just said its last words; whoever comes back at once waits for a new one. What the one who has these last words answers about that match only ends the goodbye, unless it is a `NO` about this very visit.

It knocks as well at whoever is `there` and has said nothing for 60 steps since it set out, also when their newest packet was of this match. They may have left it while no word of theirs came through, and whoever has left does not answer those who speak of that match: without a knock this player would stand still, or read that nobody answers, while their friend waits *(measured)*. A second of silence is enough to tell it from a friend who sleeps for a moment.

When the ways say that this player is at that place already, it is as a rule the place of this match, and the way ends at once. But an address leads to one machine, and that one may have left and opened another match, with the line from before. So if anybody with a line has been silent for three seconds the way goes on for two more, and a machine that is `there` and as silent is knocked at, unless somebody else of this match is heard at that place: a link or a lobby leads to all of them, and one may only sleep. It takes three seconds, because whoever knocks at the room of the match in which they sit gets another life there.

Such a way leads to nobody else, and nobody has to wait for it, but for one case: while it lasts the room does not come to this machine's door (6.5). Whoever presses on the link of their own match every two seconds or more often keeps out somebody who knocks at their plain address while the room is elsewhere *(measured)*. Somebody who only comes to that place is not knocked at, and gets an answer after 60 steps like anybody else; only a machine that is `there` and has said something since this player set out may still have another match, and is waited for. And a machine that stands still opens a new match all the same (6.8). Without this rule whoever pressed on the link of the match in which they were, just when a friend came back to it, kept that friend out *(measured)*. The way is over as soon as somebody has sat down here since it began. Without that the player read "Nobody answered." a few seconds after the friend for whom they had waited was back *(measured)*. As a rule that friend had to wait those 60 steps, so whoever else is there has had time to let this player in. Not when the friend names this match, when this machine is a guest and the room is elsewhere, or when this machine has just become the room, which counts like somebody who sits down. Whoever wanted to another match at that place presses once more then.

**What answers count:**

1. **Only whoever is `there` has a say**, by a list, a `NO` or a `STRANGER` (part 0): the ways know since the `dial` that they are at the place that was asked for. Else somebody who only stands at the door could end every way of this player, or lead it into a match of their own. The machine knocks at the others all the same, because the ways may learn a moment later that they are there; in that moment a `NO` that they have said already counts as if it had just come, and whoever has said nothing yet is asked anew. Once a list is complete, whoever has a chair in it counts too. Where a machine goes by itself (3.3) it knocks only at those who speak of that match, and all of them count.
2. The first match whose list is complete is the one to go to. A chair that it was given elsewhere is free again after 1,200 steps (5.2).
3. A `NO` is the answer of the place, unless its sender has knocked here in the last 60 steps: then it is somebody who came to this player's own door in the same moment. After the first `NO` everybody else there has 60 steps to answer, and any other reason counts more than `Closed`, which everybody says who plays alone. Once a world is on its way only a `NO` of its own match counts, and ends the way at once: whoever else is `there` may have said theirs long before the ways knew that they are.
4. If nobody has answered by the last knock: `Out(NoAnswer)`.
5. If somebody who is `there` and at whom it has knocked sits down in this match meanwhile, the way ends without a word: the friend is here. By the list alone they may have left it long ago. So this machine has just given them a chair, or they have said something in this match since this player set out, and not only their last words. Whoever only stands at the door is not asked any more, or a line to somebody whose program is gone would keep a guest waiting at this player's own door for ten seconds. But whoever else is `there` may still answer first, because a lobby can have two matches. When it was somebody of whom the ways do not know that they are there, everybody else may.
6. A newcomer who hears nothing more from the other match for 120 steps knocks again. If a machine there says `STRANGER`, or a later list of that room lacks this visit, the chair is gone with the room that gave it: it knocks with the next visit.

**Two who are on the way.** Whoever is on the way itself does not answer a knock while one of these holds:

- somebody else may still let it in, or it has a chair in another match already;
- the other one has not been knocking for 60 steps;
- the other one is not known to be `there`, and this machine has not been on its way for 300 steps, because a chair for a stranger would end its way. That is not counted from their knocks: a few lost ones would begin it anew, and after 600 steps they give up *(measured)*;
- the other one has the lower `start` and has not refused this machine. So of two who knock at each other only one answers, and they do not change places. The way of the one who answers ends without a word when the other one sits down here.

Unless this machine is stuck, none of this holds for whoever names this match in their knock: they come by themselves (3.3) and want in here and nowhere else. They get their chair at once, as long as this machine has none in another match, and its own way goes on, unless it was to them. Else they waited up to 40 seconds because the room's player had asked for a place where nobody was *(measured)*.

**The limit.** Three friends who each press Join on another one within two seconds may end in two matches: in about a quarter of the orders that were tried, whatever rule stood here *(measured)*. One of them presses once more, and they are together. With four or more who come from several matches it is worse. Each waits for everybody at that place who may still let them in, and that includes guests, who never answer. So when all of them press in the same second it happens that nobody gets to anybody, and they read "Nobody answered." *(measured)*. Then one after the other has to press, each only when the one before is in: when two of four pressed one to three seconds after the other two, one of them still stayed alone in 3 of 8 tries *(measured)*.

**The answer.** Only the holder answers a knock, and none that names another match. The others keep silent: as a rule a newcomer has a line to every machine of the match, first to the one in `Sign.host`. Whoever comes by the address of a guest has none to the holder. So a guest at whom somebody knocks for 180 steps says so in its packets, and the room comes to that door (6.5). Only if the knock says that this is where their player wants to go (3.4). Whoever has a line to everybody knocks at everybody, but takes an answer only from there: a friend who came back to four others by the address of one of them sent the room from door to door, and it came to the right one when they had given up *(measured)*. Not if they were given a chair here in the last 180: they may only not have heard it yet. Whoever has a chair for longer and still knocks can do nothing with it. They left while nothing got through and have set out once more since, or the list comes from a machine of which their ways do not know that it is `there`; without an answer at this door they read "Nobody answered." each time *(measured)*. When the door is `Nobody` all of that holds only for somebody who has a seat here, or had one. Not if the same one has knocked there in the last 1,200 steps while the room was there and could answer: then they have heard it, or there is no answer for them, and it would be the same once more. A holder that is stuck lets knocks go on for 68 steps before it answers, and 60 longer for each stuck machine at a lower place and each that said goodbye a moment ago: if the match runs somewhere else after all, that room answers first (6.8). The rows are in the order in which the holder looks, and the first that fits decides; the numbers are only names.

| | Question | Answer |
|---|---|---|
| - | Somebody here has that `start`, and this is not their machine (3.1) | No answer |
| 1 | Another format | `NO` `OlderGame`: "Your game is older than theirs. Update it, then join again." Or `NewerGame`: "Their game is older than yours. They have to update it." |
| 4 | They are the machine of a chair (3.1), and the visit is the one of that chair | The list again. If that visit has ended, or it is one from before: no answer. But whoever has closed their last line with a goodbye since may know nothing of that chair: they were still leaving when they got it. They come back with the same visit (line 5) |
| - | They had a chair with that visit or with a later one, less than 1,200 steps ago, and by now somebody else has it. Not over a line that has come after they closed the last one with a goodbye: nothing from before comes over that one | `NO` `Elsewhere` if that is another machine of theirs, else no answer. A knock from before must not throw their player out there |
| - | This machine is stuck or on its way, and has to wait as above | No answer yet |
| 2 | Another `shape`: another world, another pad or another number of seats | `NO` `Differs`: "The two games do not compute the same. Are both up to date?" |
| 3 | One of `ids`, or `owner`, is on the list of bans | `NO` `Banned`: "You cannot join this match." |
| - | They were sent out, and the knock names this match: their machine comes by itself, and its player has not asked since (`wanted`, 5.7) | `NO` `Removed` |
| - | The room is new and has not settled a tick yet, or stands still with the list of another room: until then it leaves its list alone (6.6, 5.8) | No answer |
| - | The world is too large to be sent (5.2), and they have no chair | `NO` `Closed` |
| 5 | They are the machine of a chair with a later visit, or have proven one of the ids of a chair | They come back (5.3), but only when this room has given that chair to nobody in the last 20 steps, because each chair costs every machine a new list. No answer from a program without a player that has heard nobody with a seat for 600 steps and is stuck: they would sit there and wait for the others (6.8, point 4) |
| 6 | The door is `Nobody`, or no number is left for a change of the room (10.1) | `NO` `Closed`: "This match lets nobody in." |
| 7 | `house` | `NO` `Closed`. Place 8 belongs to the program that opened the match, and comes back by line 5, also after a goodbye. Nobody can check the bit `house`, and place 8 is the best home of a room (6.5) |
| - | This is a program without a player that has heard nobody with a seat for 600 steps | No answer: either one of them calls again, or it begins again (6.8, point 4) |
| 8 | A seat is free | The lowest one |
| 9 | The chair of somebody who has been `Away` for 18,000 steps, the longest first | That one, after one `Empty` tick |
| 10 | else | `NO` `Full`: "This match is full." |

Whether somebody was invited or is a friend, the ways have asked before the room hears of them. `Refused(NotInvited)`: "This match is only for people who were invited."

## 5.2 Coming late

1. The holder gives the chair a new life (5.8) and the list a new count. It sends the list in pieces after every knock, and to every guest that says `listed: false`.
2. The newcomer finds its own start and visit in the list: that is its place. A list with another number of seats, or one that gives it the wrong kind of place, is no list for it. Now it speaks as a player: `num` 0, `state` 0, and `want` for the newest world.
3. The holder packs its world and sends pieces: 3 a step to one guest, 6 to all together, the lowest missing ones first, one again after 20 steps. The guest says with every packet which it has: all below `below`, and of the 64 after that those with a bit in `have`. In a step in which no piece is due it gets a word, so that it hears the room. That word begins at the world that is on its way, so that the ticks after it are there with the next packet; until then the rest of the word counts (3.6). Else they came one more way there and back later: from a room 15 steps away the guest took it for gone meanwhile (4.6), again and again *(measured)*. When these rows are too many for one packet, that does not count as a match that falls behind (10.1).
4. When the world is whole and right, the newcomer leaves its old match (6.6), shows the new world at once, runs the rows that come after it, and is in the present.
5. When its first press is in time, the seat becomes `Here`. Then the holder asks everybody again with the newcomer in the rule (6.4). Before that it has no say: a match does not hang on somebody who is still loading. If the seat is still `Empty` after 1,200 steps, and nothing was heard of them for as long, the chair is free again, and `start` and visit are forgotten with it: they may have slept, and knock on with the same visit when they wake up. Whoever is heard keeps it: a match that stood still had no tick in which their press could count. A new holder counts the steps anew.

With 1,000 bodies the world is there after 13 to 17 steps, and the newcomer's presses are in time after 32 to 56; the others lost no picture in 160 joins. A world of 400 KB is there after about 350 steps over a line that loses 30 of 100 packets (measured).

**Packed worlds.**

- There are at most two. A guest gets the one before the tick that it asked for by number (5.6), else the one that is on its way to it, also when it has not said yet that any of it has come, else the newest, as long as one packet brings it from there into the present number.
- Whoever has stood in another room since a world was packed gets one of the present number, and a new one if there is none: nobody goes back into an older number (6.3, rule 7), so they would refuse the old one again and again *(measured)*.
- A pack lives until everybody who takes it has it and has come after, or for 480 ticks. A new room begins with none.
- A new one takes only the place of one that nobody else is taking. If there is none, whoever asks for it waits: else a guest who asks for another tick in every packet would keep everybody else from getting a whole world.
- Whoever has not been heard for 60 steps takes none. Where no tick is closed no pack grows old, and packs for those who are gone would keep the one whom the room needs from ever getting a world *(measured)*.

**A world above 524,288 bytes is not sent.** The newcomer hears `NO` with `Closed`, also one who has a chair already, and the author reads in `trouble` on the holder: "the world has 600123 bytes, and at most 524288 can be sent: nobody can join". The holder looks once in 60 steps whether it fits again.

## 5.3 Coming back

A chair belongs to a person, by the `start` of their program or any one of their ids. So whoever comes back gets their old seat as long as the match goes on and nobody else has been given it, also when the door is `Nobody`. Whoever still has it gets it over any way. Whoever has left or was sent out may be turned away before the room hears of them: at a plain address they are strangers once their line has ended, and a page shows only the ticket of the last match that it was in ([ways.md](ways.md)). Whoever signs Steam in to another account in mid-match has two numbers there: for a chair only the present one counts, for a ban both ([ways.md](ways.md#under-another-number)). Once a second the holder takes over what the ways know of somebody by then, another id or a name. A way that is down just now takes no id away.

- **The line was down, the program ran on.** The same start: nothing to do, also when the ways give them another `Peer` after a minute of silence. It has kept what it promised. It gets the rows it missed or a world (4.8). In between its seat was `Here` with the last press for 60 ticks and then `Away`.
- **The program was started again, or they left and came back.** Another start, or a later visit of the same one: the chair gets it and a new life. For the rule it is somebody new, because it has forgotten what it promised; the old life drops out when the holder asks again. The world is sent as to a newcomer. A game that was started again at the same PC is never told that it plays at another place, whatever list the room goes on with (3.3).
- **The same person sits down at a second machine.** The same. The old start hears `NO` with `Elsewhere`: "You joined from another place." If it is the holder's own chair that they ask for, the holder first names somebody else (6.5), and that one gives the chair when the newcomer knocks there. The newcomer hears `Elsewhere` if there is nobody else, or if the room is here again and the same knock still comes: then the next one cannot hear them, and the room moves only once for each visit. But while somebody who could hold the room is only not in this number yet, because somebody else has just left and the holder has asked everybody again, the newcomer gets no answer: a few steps later there is somebody.
- **Without an id** nobody can be recognised. They get a free seat, and the old one goes to somebody else after five minutes.

## 5.4 Sleep

A PC that sleeps, a phone that is locked and a Steam Deck with its button pressed all stop the program. The start stays the same.

- **Before.** `Hidden(true)` may come in time. A holder gives the room away at once, if somebody better is there (6.5).
- **After.** More than 24 steps have passed at once, or `Hidden(false)` comes. What waited is no sign that all is well (4.2, point 3). If the others went on without this machine, the first word of the new room makes it a guest: after 1 to 17 steps (measured), and at most 64 of its ticks are taken back. If it does not know that room, 3.3 says how it gets there.
- **After a long time** the chair may be gone. The holder answers `STRANGER`, the machine knocks, and gets a seat like anybody else. If the same person plays on at another machine by now, the answer is `NO` with `Elsewhere`: a machine that wakes up in the evening must not throw its own player out at the other one.

Steam, and a browser's direct line, may need some seconds after a sleep to find the others again; the ways do that by themselves.

## 5.5 A restarted game

Its match is gone from its memory. It opens a room for one. The place to go back to is a link, an invitation or the friends list, as for anybody else; the ways may offer the last place by themselves (`ways.md`). The match lets it in by 5.3, whichever machine is the holder by then, because everybody has the same list. If the match cannot go on without the program that is gone, this knock opens a new one, with everybody in their seats (6.8).

## 5.6 A world that differs

After each word a guest compares the sum of its world with the room's. The room is right by definition. The guest takes its sum anew each time, also for a tick that it closed itself before, as the room: a sum from then says nothing of the world that it has now.

1. **The first time.** The guest keeps a copy of its world for that tick, takes back the ticks of that word, and asks for the room's world of exactly that tick (`want.at`). Meanwhile it plays on, and its `fit` stays what it was: if the holder's world is the odd one, everybody else differs, and somebody must be able to take over. If another machine is to hold the room before the world is there, the copy and the wish are dropped, also the wish of whoever missed a whole world, and the first word of the new room decides. When the world is there the guest notes the first field that is not the same, takes the world over, and runs to the present. The player sees a correction. Nothing is said: one bit that fell over in the memory of one machine is no news.
2. **The second time** in the same match `trouble()` says it: "tick 4012: animals[3].x is 12.5 here and 12.25 in the room". It stays until this player goes to another match. (`World.differs` gives ".animals[3].x is ..."; the core leaves out the first dot.) From then on its `fit` is 1 at most: a machine that computes wrongly gets the room only if there is nobody better. Not after the first time, because one fault of the holder makes everybody else wrong once.
3. **It is no use** when it happens again within 60 ticks after a fresh world, or for the fourth time in 36,000 steps. The guest says goodbye and plays on alone, with `Out(Differs)`: "The two games do not compute the same. Are both up to date?"

If the holder does not have that tick any more, it sends its newest world, and `trouble` says only the tick: "tick 4012: the world here is not the one in the room". In 1,000 matches with a spoiled world all were together again within 150 steps (measured). The holder has no second copy of its world (4.3): if its own memory is at fault, all others take over its world, and still see one and the same match.

## 5.7 Full, another build, sent out, banned

**Full.** `NO` with `Full`. The knocker plays on where they were. When a seat gets free they have to join again.

**Another build.** Another format of the packets: line 1 of 5.1. The same format but other fields: line 2. The same fields but other rules: nobody can see it at the door; 5.6 finds it at the first tick that comes out differently.

**Sent out** (`kick`). Only the host can. If they are a guest, the wish goes in their packets (`order`) until the list shows it, so a crash of the holder does not lose it. The holder frees the chair, takes the life out of the rule with the next number, and sends `NO` with `Removed`: "You were removed from this match." The seat is `Empty` from the next tick on. They play on alone and may come back, as a rule also when the door is `Nobody` (5.3).

- The `NO` is said every 20 steps for 960 steps (3.8), then the line is closed with the same reason, which counts like the `NO`, but only for the match of which whoever closes it spoke last, or if they never spoke at all: the same two may have met in another match since. It stays open for longer while this machine is on its way itself, and as long as the match may need the word of whoever is out: their last words would find no way back.
- **Whoever was sent out while their line was down** reads the same when it is back, whoever holds the room by then, and has no seat until their player asks for one. So the list keeps the starts of the last eight who were sent out, each with the visit on which they were (`sent_out`), until they sit down here again, and the holder answers them with `Removed` instead of `STRANGER`. A machine that finds back by itself (3.3) names the match in its knock, and a player who asks for a place does not. Without this they stood still for good *(measured)*. A player may have asked and got a chair, and their machine has to find back by itself a moment later, to a room that has only the older list. So each knock also says for which visit the player asked last (`wanted`): whoever asked after they were sent out gets in.
- A program without a player begins again as soon as the last one is out, and its new match has a new list. So it keeps the last list of the match before, with its number, and by that it tells whoever still speaks of that match why they are out.

**Banned** (`ban`). The same with `NO` `Banned`, and their ids and the owner of their copy go on the list of bans, at most 32; the oldest makes room. The sign has the bans too, so the ways know them. They travel with the list and outlive a change of the room. When the ways learn an id of somebody who sits here and it is banned, they are sent out for good.

**The holder is sent out.** The host may be a guest and send out the machine that holds the room. Then that machine leaves like any holder (6.6) and reads the same. A tampered program could refuse; then only leaving helps. Whoever is banned in the very moment in which they get the room has it until the others have their list (3.3) and the host has sent them out once more. A program without a player is sent out by nobody, whoever has the say: the match is its own.

**What becomes of an order:**

1. **The last wish for the door stays until there is another one.** Of older orders the host's machine drops with each new one those that its list shows as done. But that list can be from before an earlier wish. When the host shuts the door, opens it again and sends somebody out before the first list is back, the door was never shut by the list here: the wish for the open door would be dropped, and the door stayed shut for good *(measured)*.
2. **An order is for one stay, a ban for a person.** Whoever is banned may have come in once more before the room heard of it. Their chair has another life then, so the order finds nobody. So the host's machine remembers the ids of everybody whom its player has banned in this match, and sends the order once more for the chair of whoever has one of them.
3. **While the room is adrift, or new and without a settled tick, no order is carried out:** somebody else may hold the room by now, perhaps the one who is to go. If the host's own machine was that room and somebody else holds it afterwards, the order is over, and the host gives it once more if they still want it. For the same reason nobody is sent out before the next step has begun: until then a machine that slept takes itself for the room. The door is shut or opened at once, and that alone, also when somebody was to go before it. Else that one would be out too early, and the door would wait for a step in which a friend is told that it is shut.
4. When somebody else becomes the host, the wishes of the one before are over.
5. Whoever turns to the number of somebody else forgets whom it was about to show the door, and leaves their line as it is. It may need that line now.

## 5.8 The list, lives, and who is the host

**One list.** The holder alone changes it. Each change adds 1 to `changes`; a call that changes nothing adds nothing, or no guest would ever have the newest list. Every word carries the mark of the newest list, every guest says whether it has it, and gets the pieces if not. A machine that takes over goes on with the list it has. If it knows that it misses the newest one, and somebody who says yes to it has that, it waits for it (6.3, rule 5).

The price: a change that nobody had yet when the holder crashed is lost. Whoever sat down in that moment has no chair, hears `STRANGER` and knocks again. If somebody else has the last seat by then, or the door is shut by the list that counts, they read that the line is down, get the next seat that is free without doing anything (3.3), and may play on without the others.

**A holder's list under its own number counts without a word as well**, if no word of that number was heard yet or if it has changed more often than the last one named. Like a word it is a yes to that number. For when whoever leaves sends an heir who is far behind a world of its last tick (6.6, point 2), there is no tick left to say after that, and the heir would never hear that the list counts *(measured)*.

**Lives.** Two different starts must never have the same life at the same place while anybody still counts it, and neither must two stays of one start: whoever comes anew has forgotten what it said, and its word would count twice.

1. Whoever opens a match has life 1. Whoever sits down gets the next of the room's own numbers after the chair's last one; after 127 comes 1. A chair that nobody had yet goes on from `mixed(start, visit) % 127`, so that two histories seldom give the same one.
2. **A room's own numbers are those that leave its place when they are divided by nine**, 14 or 15 for every chair. Two rooms that do not hear each other go on from the same last life, and so they never give two people the same one.
3. Left out is each number that the list, the present rule, the rule before, a given word or the last words of somebody without a chair still have at that place. A given word that nobody needs any more is dropped first (6.6, point 6): a guest can name a life that never was with each word that it leaves with, and coming and going 64 times would stop the room for good. If all are still counted, nobody sits down there in this step, and the next knock is heard.
4. Nobody takes a life at a place where this start had it before in this match. It knocks once more, on another visit, and gets another life. A program remembers its last 64 stays.

The same place can still give the same life in two histories that parted long ago. There another `start` is somebody new.

**Whose life it is.** A life says no name. A machine turns starts into lives by its list, and that is right only for the history in which the list was made. In these cases it knows everybody:

| Its list | Why that will do |
|---|---|
| is the one that the room's newest word names, by its mark | |
| is of its own history and lacks the last changes | It says `listed: false` and keeps its `fit`, or every change would leave nobody to name for a round trip |
| is certainly of the history right before: the new number grew right out of the line in which it was made | One change of the room lies between. A room gives only its own numbers, so nobody in the new list can have a life that this machine knows for somebody else. It says `listed: false` |
| came under the number in which it stands now, or under an earlier one of the same room | Whoever hands on a list under a number stands there with it and knows who is who |
| is the very one of which the room before spoke last, it knew everybody there, and the last room goes on with it | Nobody has come or gone since. It ends when that room changes the list |
| is the one with which it has begun a number of its own, wherever that came from | Whoever comes over into this number gets it under this number |

Where two of these machines each had what the other one lacked, a match without these rows stood still for good *(measured)*.

In every other case **it knows nobody** (`strange` in the code), also when somebody has a life in a new list that this machine knows with another `start`: that list is from another history. But for the exceptions below:

- It says `fit` 0, begins no room, counts nobody's yes and takes no word. It hands its list on under the number under which that came.
- When it holds the room and stands still it changes nothing in that list (`may_change`): no chair gets free, and whoever knocks waits. With one change it would pass for a list of the room's own number, and there may be another one of that number with as many changes already *(measured)*. When the room goes on under a new number that list is its own.
- When it goes over into a number of another history and knows nobody before or after, it forgets in that step every word that it was given, whose old program is gone for good (6.8), and the numbers in which it stood: in another history the same life may be somebody else's.
- With every change of the history it forgets those who had a chair before, but for whoever has a say from before the first tick of a history that grew right out of its own (6.6, point 4).
- If nobody who is left has the right list, they name nobody. One press helps (6.8).

**What it may still do while it knows nobody.** Each of these was the only way on for some match *(measured)*:

1. It takes the word of somebody who stood in the newer number under which its list came, but only lent (6.6, point 4): it counts for nobody in this machine's number, and is right for whoever knows as much as its owner did. The same goes for whoever stood in any other number that is newer than its own, if their last words say which place and which life they had there: they say that only with the right list of that number.
2. It takes the last words of whoever stood in a number of its line or of the line right before, if they say which place and which life they had: there that is the same person without any list. If nothing has come forward for 60 steps and these words are enough, it begins with the list that it has, for there may be nobody left who has the right one. The yes of somebody whom it does not know does not count for that, and nobody else gets a say in its first rule. The price is that of every list that is lost.
   - **A word that somebody else has only lent counts in the same way, with their yes.** It says how much its owner knew, and so in which number they stood. If that is a number of these two lines and this machine knows as much, it is certain whose word that is, though not who has it. As soon as such words and its own are enough, after the same 60 steps, it no longer says `fit` 0, so that it can be named. Without this one machine had every tick and knew nobody, and the only other one had every word that was needed but had slept through two rooms: both stood still for good *(measured)*.
   - A word that nobody calls lent does not count here. It may be from a room of which this machine knows nothing, and with it two halves went on *(measured)*.
3. Whom it knew by its own list it goes on knowing in the numbers that it remembers (`TERMS`), as long as they have the same place, life and `start` in each list that it gets. It takes their last words.

**How it knows everybody again:**

1. The right list comes. While nobody holds the room, whoever has it gives it to the others (3.3). If it came under a newer number too, because the next room began with the very same one, whoever stands in a number of that room gets it under that number: under an older one it says nothing about the people there *(measured)*. Whoever has the same place and life in it but another `start` than before is somebody new: what they said, and a word of theirs, is forgotten.
2. Then the words that it forgot count again, because they were given to this machine and nobody else may ever take them. Whoever gave one must have the same place, life and `start` in the right list. Or they were there when this machine came, and nobody else has that life by the right list: a history that has this stay of the machine in it has everybody whom it found there.
3. Somebody who still stands in a number of the line right before, and says there that they have the newest list, hands that one on (3.3). `listed` stays `false`. Whoever has a list that came under a newer number than that one keeps it.

**A word that is only lent can keep a machine where it is.** Without the right list it does not go over into a number in which it would know less than the owner of such a word did (6.6, point 4). The word may already have helped to begin that number, and whoever sees this machine leave without it would count it once more. With the right list it forgets nothing, and goes.

**A chair can come back with a list.** If the next room goes on with an older list, whoever lost their chair with the last change has it again, with the same start and life, and that is the same stay. So a machine keeps what whoever had each place right before has said, and pressed for the ticks to come. Else the next room closed ticks without presses that everybody had *(measured)*. Not in another match.

**When a chair gets free.** When its owner has said their last words twice, when their line ended with `Goodbye`, when they are sent out, and when a newcomer has pressed nothing and was not heard for 1,200 steps. A free chair keeps its life, and for 1,200 steps also `start` and `visit`, so that a late knock is known for what it is. Only when nobody had said goodbye these two go at once (5.2, point 5). A new room changes none of this before it has settled its first tick (6.6), and one that stands still with the list of another room none of it before it has a new number.

**The host** is whoever opened the match, wherever the room is now. Only their machine's orders count. When their seat is `Empty`, or `Away` for 3,600 steps, the lowest seat that is here becomes the host's. In a match opened by a program without a player, place 8 is the host, unless it was not heard for as long; when it is back it is the host again.

## 5.9 Quick match

`seek()` puts up the sign with `Everybody` and `seek: true`, and the game goes on, alone or with its bots. The ways search as long as `Sign.taken` is 1 (`ways.md`). A match that they find comes out of `Net.wish()`, and the room goes there at once: whoever looks for any match has said yes already. If it refuses, nothing is shown and the search goes on. Of two lonely players the ways send only one.

The search ends when somebody else has a seat here, whichever machine holds the room, or this player has one elsewhere, and with `admit`, `join` and `leave`. The door stays open to `Everybody` until the host closes it. In a match with others `seek` only opens the door, and only the host can.

A dedicated server is in no list of open matches (`ways.md`), so quick match never leads to one.

# 6. The change of the room

When the machine that holds the room leaves, crashes or falls silent, another one takes the room over. The machines have to agree on that by themselves, over lines that lose packets, and never may two rooms go on out of one match. The rules are in `agree.blood`, `term.blood` and `pick.blood`; what whoever leaves does is in `desk.blood`, and what somebody does whom too few are left is in `stuck.blood`.

## 6.1 What always holds

| | | Basis |
|---|---|---|
| a | Two halves of a match never both go on as that match | proven in the model for small matches, and in millions of random stories (11.5). No random match of the code has shown two (11.3) |
| b | A settled tick is never taken back. A confirmed one is taken back only on the old holder, on whoever was cut off together with it, and, from five players on, on a survivor whose yes came too late | the same. The late yes: in 1 to 4 of 100 crashes *(measured)* |
| c | A holder that slept comes back as a guest | random matches |
| d | A broken line between two guests who both reach the holder changes nothing | random matches, equal to the last bit |
| e | Late words of an old holder do nothing | random matches |

The price of (a): when more than half are gone at once, nobody goes on by itself. Part 6.8 says what happens then, and how a new match comes out of the old one.

## 6.2 What a machine keeps

| Field | Meaning | In a match for one |
|---|---|---|
| `game`, `opened` | The number of the match. How many matches this program has opened | `match_number(start, 1)`, 1 |
| `term` | The newest term it stands in, see below: it has every tick of it before `confirmed`, and at least all before its first | Count 1, its own place and life. Both rules: only itself |
| `agreed` | The newest number it said yes to | that number |
| `least` | Words under a number below this count no more | that number |
| `top` | The highest number it has heard of, in a word of a player or of the room or in a piece | that number |
| `promised`, `tries` | When it last said yes, or first heard the room of a newer number. How often it has said yes since a tick was last settled | 0, 0 |
| `room`, `began` | Whether it is the holder, and since when | yes, 0 |
| `mark`, `since` | The newest thing that came forward, `rank(term.num, holder ? settled : confirmed)`, and when | |
| `others`, for each place | `life`; when it was last heard; since when it says `adrift`; its newest statement by (num, state, first); when (state, first) last grew; how many last words in a row | |
| `given`, `lent` | The words of machines that gave it theirs. Of those that it has only lent, how much their owner knew (6.6) | nothing |
| `former`, `unknown` | Last words of those whose chair has somebody else by now, and of those who are not on its list (6.6, point 4) | nothing |
| `trail` | The last eight terms in which it stood or of which it was told, the newest one that a room told it, and the highest number in which anybody said that they stand. Whose old life has ended because they started the game again or left while nothing got through, with what was noted then (6.8) | nothing |
| `past`, `noted` | What the next program of this player has to know (6.8), and what of it is written down by now | what the program before had noted |
| `parted` | What this program has noted with its last words to the match that it left last. Its player may come back into that one (6.8) | nothing |

A term has these fields. `num`: its number. `line`: the number under which this room began; it names the history. `from`: the line it grew out of, and `cut`: up to which tick it kept that one. `start`: its first tick. `rule`: who has a say, and `before`: who had one in the term before.

`rank(num, tick) = num << 32 | tick`: who knows more, the newer term first. How much a machine *knows* is `rank(term.num, confirmed)`.

It *waits* when `agreed > term.num`. It is *adrift* when nothing came forward for `gone` steps (4.6), when the machine that it said yes to has left, or when it slept. It is *stuck* when for more than 60 steps no tick was closed here, or for the holder settled, and no new piece of a world came; that is counted anew after a sleep.

A machine is *alone*, and then never adrift and never stuck, when nobody else has a say in `rule`, its last yes was for itself, and it does not need the rule before any more: a tick of its term is settled, or it is enough there by itself. The last yes matters: it may have given the room to somebody who has just sat down (6.5).

## 6.3 The rules of the agreement

**0. Nobody.** Life 0 and a place above 8 are nobody: they have no say, cannot be named, and nothing is waited for from them.

**1. A number.** `number_above(top, place, life)`: one more than the highest count it has heard of, then the life and the place of whoever is to hold the room. The *owner* of a number is that place with that life, `num & 2047`. Whoever names somebody says yes to that number in the same moment. When the next count would be above 2,097,000 nobody asks, and nobody says yes to one above it.

**2. A yes binds.** Saying yes to number n:

    if n names me:              if my last yes was not for me: least = agreed
    if n names somebody else:   if they do not hold my term, or least > term.num: least = n
                                if I hold the room: my room ends here
    agreed = n;  top = max(top, n);  said = now;  tries += 1

It binds from this moment, also when the packet with the yes is lost. When n has another owner than the last yes, what the last one said of my world is void, and so is the wish for a world of theirs (5.6). A room that ends while it is adrift also drops what its player wanted at the door.

**3. Who may say yes.** A machine that hears a number above `agreed` in somebody's packet says yes to it if one of these is true:

- It is adrift.
- The speaker holds the number in which it stands.
- The speaker has the word of the machine that held that number (`speaks`).
- It holds a room under whose number nothing can be settled any more, see below.

Otherwise it hears its room and does not help to replace it. The number may name anybody, not only the speaker. Before it says yes to the number of somebody who leaves it may have to wait for their last ticks (6.6, point 4).

*Nothing can be settled any more* (`deserted`): no tick of the number is settled yet, and those who may still take a word of it are not enough, by its rule or by the one before. That is this machine with the words given to it, and everybody who was heard in the last 60 steps, with the words in their `speaks`. Whoever has left does not count; their word does, if one of these has it. Nor does whoever has said yes to a higher number, unless they named themselves (rule 4). Such a room could only keep everybody else from beginning, because they need its yes. If it kept to its number until it is adrift, the others would just have named the next one each time, without end *(measured)*.

**4. Which words count.** A word or a piece under number n is taken if

    n >= term.num  and  ( n >= agreed  or  ( n >= least  and  my last yes was for the owner of n, or for me ) )

If it is taken and n is newer than `term` and names somebody else, its own room ends. Then `agreed = max(agreed, n)` and `least = max(least, n)`.

Two of these conditions are a second lock, and nothing breaks without them: this `least = max(least, n)`, and `or least > term.num` in rule 2 *(20 million cases and a million stories of the model)*. They cost nothing and stay.

A word counts from the owner of its number. A machine that holds no room also takes ticks under an older number from somebody else: from whoever says the number for which it waits as its own (rule 5), and from whoever leaves and names it as their heir (6.6).

**Three holes** that these rules close. Each of them makes two matches out of one:

| Hole | Closed by |
|---|---|
| A machine says yes to somebody, hears nothing, names itself, and goes on counting the words of the room in between. The other one may have begun without it | Rule 2, first line: `least` becomes the number it said yes to before |
| A yes that got lost, or reached somebody who had begun long ago, is treated as if it had not been given | Rule 2, second line: it binds from the moment it was given. The one exception is the holder of its own term that asks everybody again |
| Any word between `least` and `agreed` counts | Rule 4: only if the last yes was for the same machine, or for itself, because then it needs whatever makes it know more |

**5. To begin.** A machine that waits for its own number looks at everybody whose newest statement says `num == agreed`:

- **Somebody knows more:** `rank(state, first)` above its own. It waits. They see in its packets what it lacks, and send it those ticks as a word under the old number. Whoever was not heard for 8 steps may be dead: it does without them, and their yes does not count.
- **Somebody has the newest list, and it knows that its own is not that:** it waits for the list too, but only for half of its patience since the last yes. By an old list whoever came last has no chair, and none is given to them if the door was shut in it or the match is full by then. Whoever says yes to somebody who misses the list sends it along with the yes, and again every 4 steps until they say that they have it. A machine that is the holder already does not wait for a list. To begin later is always safe.
- `yes` = itself, all of them, the words given to it, and the words given to them (6.6). A word that is only lent counts only if this machine knows at least its `need`. So one that it has only lent itself never does.
- `had` = everybody, itself included, who stands in the same term and has a tick of it; of those whose `num` is that term too also the words that they have; and, if there is anybody, the owner of the term.
- The old term *counts* if `settled > term.start`, or if both its rules have enough with `had`.
- It begins if the old rule has enough with `yes`, and, unless the old term counts, the rule before that one too.

The new term: `num = agreed`, `start = confirmed`, and `least = num`. If the machine was the holder already, the history goes on: `line`, `from` and `cut` stay. Else `line = agreed`, `from` = the old `line`, `cut = confirmed`.

If the old term does not count, both rules are repeated as they were. If it counts, `before` = the old rule, and `rule` has this machine as its chief and these members:

- as the holder that asks again: whom 6.4 wants;
- as a new holder: everybody whose yes it counted, who has a chair and is not leaving, and whom 6.4 wants. In 6.4 "heard" means here the last 60 steps, but only the last 8 if it was adrift. After a goodbye the heir begins long before the others have said yes. If it alone had a say then and crashed in the next half second, nobody could ever go on, although all others are there *(measured)*.

Any rule with the new holder in it is safe: the model tries all of them.

A machine that stands in another history without its list knows nobody (5.8). It begins only once it is stuck, `yes` is then only itself and the words given to it, and only itself gets a say.

**6. To settle.** The holder settles tick t when enough have every tick before t: enough of `rule`, and, as long as no tick of this term is settled, enough of `before` too. A guest counts with its `first` if its `state` is this number; the holder with its own closed ticks. t must be after `start`. For whoever has left see 6.6, point 5.

What a guest says it has under another number is worth less. If its `state` has the same owner and is not older than `line`, it is the same history, and its `first` tells where its rows may begin. If not, its `first` counts only up to `cut`: what it has beyond that is of another history. So its rows begin at `cut` at the latest. A new holder takes the owner of the number before for somebody who has all of the ticks that it has itself: that one made them, and needs no world. A guest's `want` is heard however far ahead of the room it is, or it would never get the world that it needs. Only a packet that claims more ticks of the present number than were ever closed is dropped whole.

**7. To go over into a newer term.** A guest gets a word with term t.

- What it keeps: if the histories are the same, all that it has confirmed; if t grew out of its own history, what it had before `cut`; else, or if it no longer has a world that old, it needs a world.
- It takes the word only if the rows begin at or before what it keeps and reach at least to the first tick of t. So it goes over in one go, or stays as it was: others count on what it said it has.
- All rows are read before anything is touched. Then it goes back to the first tick that was different, and runs again from there. If the sum is wrong then, it stays in its old number (5.6).
- Without the right list it does not go into another history where it would know less than the owner of a word that it has only lent (5.8).
- Within one history nobody goes back behind what they have said that they have. A world for a tick before `confirmed` is an old one that comes once more, also when a world is wanted because the own one differs, and also under a newer number: a room packs its world once and sends the pieces on after it has asked everybody again. The world itself tells of which history it is. Without this somebody goes back behind what was settled with their help *(measured)*.

**8. When its own holder asks again.** Rule 2 lets a guest take the older words of its holder also after it has said yes to the holder's newer number, and also when that number has begun already. Without it a guest would have to wait for the first word of the new number: a round trip of guessing at every join. The model has the rule in this form (11.5).

## 6.4 The holder asks everybody again

It names itself under a new number when a tick of the present one is settled, its patience since the last yes is over (4.6), it is not adrift, and

- somebody used a higher number, or
- the rule should have other members, or another chief.

Who should be in the rule, besides itself (`wanted`). Each of them has a chair with that life, was heard in the last 60 steps and has not given their word away. And:

- **Whoever is in it** stays while their (state, first) grew in the last 120 steps. A word of theirs as the room counts like that growth only under the present number or a higher one. Otherwise somebody who was the room before and has crashed keeps their say as long as anything from then still comes in *(measured)*.
- **Whoever is not** must stand in the present number, and must have been `Here` in the last closed tick, or be the program without a player.

Nobody names anybody in a step in which something has just come forward, such as a number that has begun. Whoever says yes to the next number at once can never take the first word of this one, and if the holder leaves in that moment they wait for good *(measured)*.

Until the new number begins it goes on as the room: it takes no ticks from others and keeps its own list.

**Why a member stays although they are behind.** To want only those who stand in the present number at this moment asks without end. A slow member comes into a number later than enough others settle its first tick. So it is not wanted, a new number begins, by then it stands in the one before and is wanted again, and so on. For that it is enough that the round trip of the slowest member and that of the others are together longer than the 24 steps between two numbers. Every picture moves meanwhile, so nobody notices, until the numbers run out and nobody can take over after a crash *(measured)*. The test "rule: a slow member does not set off new numbers" plays such matches, and the referee of the random ones looks for it too.

## 6.5 Who is named, and with what lines

**How players tell whom they reach.** Guests speak to each other every 30 steps, all the time, with their ordinary packet. `hears` has a bit for each place from which a packet came in the last 90 steps. A machine that is adrift speaks to everybody in every step; after 24 steps of that its bits mean the last 8 steps. So everybody knows at the first attempt which lines work, in both directions, without asking; from the second attempt on they know what works by then.

**The choice** (`pick`) is made by whoever is adrift and whose patience since the last yes is over (4.6). Enough means here: by the rule of the number in which the one who chooses stands. The rule before it is looked at only by whoever begins.

1. **Who counts:** whoever was heard in the last 8 steps, is adrift too, and has not said goodbye. Nobody asks alone: they must be enough together, by their own say or by the words that they hold. Whoever has no say counts with those words as well: they may have come a moment ago, and somebody who left has given them theirs.
2. **Who can be named:** whoever has a chair and a `fit` above 0, and whom enough of those both hear and are heard by. The chosen one need not reach everybody, but enough to settle a tick. The words that all of these hold count as well, as in rule 5: those that are only lent if the one who is to be named knows at least their `need`. Else somebody is named who can never begin.
   - *No chair:* whoever was sent out a moment ago speaks on for a round trip. As the next room they would be gone at once, and a word given to them nobody could give again. Until the rule has changed their own word still counts for others.
   - *No say:* they can be named only if nobody who has one can. Perhaps those alone have the last ticks, or know enough for a word that is lent. In the new number they have a say like every room.
   - *Misses the world of a room:* they say `fit` 0 only as long as it can still come: they are not adrift, or they hear somebody who knows more and can hold the room. When all of those are gone, what they have is the best that is left. Otherwise everybody waits for ever for a world that nobody has any more *(measured)*.
3. **The best of these**, by the first point that differs: whoever has a say; whoever may not be stopped at any moment (`fit` above 1); whoever has the newest list; whoever knows most; the better home (a program without a player, a program, a page); the lower place. The list comes before the ticks because the others can send ticks. By an old list a newcomer has no chair any more, or stands still for more than two seconds *(measured)*.
4. **Turns:** at the first two attempts since a tick was settled the equal best take turns, from the third on all who can. What the chosen one lacks, the others send.
5. **If nobody can, nobody is named.** All stay adrift, and look again in every step.
6. **Whoever waits for its own number, but lacks ticks and may no longer take them by rule 4**, names at once the one who has them, with a say or without: of those who said yes to it, were heard in the last 8 steps and have a `fit` above 0, whoever knows most. It could never begin itself.
7. **Whom my packets cannot help.** Somebody who is heard may lack ticks that I have, and be too far behind for rows, or stand in an older number while the rows up to the first tick of mine do not fit into one packet. Only a room sends a world, so they can never begin while I am there. For me their `fit` is 0, and when I have said yes to them I name somebody else at once, without patience, unless I have heard that somebody stands in that number or a newer one (4.6). Without this the change of the room takes twice as long with eight players *(measured)*.

Each machine chooses for itself. If two choose differently, the higher number wins and the room changes twice. When the choice falls on the same machine again, it keeps the number (4.6).

To name simply whoever has the newest tick is not enough: when a line between two survivors is dead, also in one direction only, hardly any match goes on then *(measured)*. By point 2 the one who reaches both is named, and gets the tick sent.

**A holder that goes looks at the lines first.** Of those who have a say and may not be stopped at any moment it names whoever reaches the most of all whom it still hears, in both directions. Whoever has just come and waits for the world counts among those too. Only then come the better home, the list and the knowledge: a list and ticks it can send along (6.6, point 2), a line it cannot. A room that went to the first one with the newest list left somebody behind who had no line to that one, although a third one reached both *(measured)*. After a crash it stays as in point 3: nobody is there who could send along what is missing.

A guest that loses every line to the holder, but not to the others, stands still until one is back, or until the room moves to somebody who has a line to both. So the ways keep more than one way open for each pair.

**The room moves by itself**, and the holder stays in the match as a guest:

- `Hidden(true)`: `fit` is 1, and the holder names somebody with a better home at once, if there is one.
- A better home than itself has been heard for 300 steps without a gap of more than 8: a program instead of a page, a program without a player instead of anything.
- A home as good as itself has been heard for 300 steps in the same way, and hears a player with a chair whom the holder has not heard for 300 steps. Not as long as somebody else has fallen silent in the last 300: they may be out of reach from there.
- A guest says that somebody whom the door lets in, or who has a seat here, has been knocking at it for 180 steps and the room does not answer them (5.1). Then any home will do that may not be stopped at any moment. Over plain UDP an address leads to one machine only, and after a short break somebody else holds the room: whoever used the address of the one who opened the match read "Nobody answered." for the rest of the evening *(measured)*. Not while the holder is on its way to another match itself: then the two may be on their way to each other. Nor as long as somebody without a chair has knocked at the holder itself in the last 180 steps: if it is the same one, the room has its reasons for no answer, and so would the next one have. Else the room only went from door to door.
- A player asks for the holder's own chair from another machine (5.3). Then any home will do.

**After a loss it waits longer.** The best home of a match may be one with a bad line. Each time that a holder has fallen silent and this machine has taken over, it notes the place. The first return is after 300 steps, and after each further loss there it takes twice as long: 600, 1,200, 2,400, and 4,800 from then on. Else the room went back and forth for the whole evening, and each time everybody's picture stood still *(measured)*. A new match begins without any of that. Nor does it count when somebody knocks there, because they give up after 600 steps: then 300 steps without a gap are enough.

In all of these `pick` counts every member who stands in its number, adrift or not, and the home comes before the list and the knowledge. The holder says yes to the new number, and its room ends. Conditions of all but the last:

- The other one hears, and is heard by, everybody else whom the holder has heard in the last 8 steps. Whoever has no line to the new room would stand still there, and is well here.
- The room has been here for 40 steps since the others came over and it can answer at the door. It may have come because the player of the holder before sits down at another machine, and that one has to have knocked here before it goes back.
- The room has settled a tick (`followed`, 6.6).

And of every one: the other one has the newest list and every tick up to its last change. Whoever has just sat down would have no chair any more otherwise. Until then the holder waits.

From then on it waits for that room like anybody who has said yes, also when nobody but itself had a say: somebody who has just sat down may get the room and crash with it, and then this machine has to take it back.

## 6.6 Goodbye: a word that is given away

A machine that crashes takes its say with it. One that leaves gives its word to another machine, the *heir*, with its *last words*. So a match of two goes on with one, and a page can close at once.

What always holds:

- **A match with a given word is a match in which the leaver is still there.** It hears what its heir hears, and says yes to what its heir says yes to. Any machine may do that at any time, so it is safe.
- **A word is used by one machine only.** Used twice it makes two matches out of one. So where nobody can be certain the word is lost, and somebody may have to press (6.8).
- **Last words never change.** So it does not matter from whom somebody has them, how late, or how often.
- **A word is a life at a place, not a chair.** By now somebody else may have the chair of whoever left, or of the heir.

When a condition in points 3 to 6 is missing, the model finds two halves that go on (11.5).

**1. To whom.** The first line that fits decides:

| Who leaves | Its word is for |
|---|---|
| Whoever opens a new match by itself, because the old one is over | somebody who has started their game again (6.8, point 2) |
| Whoever is out by a newer list that somebody has shown it (3.3) | whoever has shown it that list, under the place and life that they have in it |
| The holder, and a guest whose last yes was for itself | whomever `pick` finds as in 6.5 when the room moves, with its own `fit` as 0 and the lines first; if that is nobody, by the order below. It names that one under a new number and says yes to it itself |
| A guest who has heard the one it last said yes to in the last 8 steps, unless that one says goodbye too | that one, as a rule the holder |
| Any other guest | by the order below |

*The order* (`nearest`) goes through everybody who has a chair and has not said goodbye. The first group in which there is anybody decides:

1. Heard in the last 8 steps, `fit` above 0, and in this history or a newer number: whoever knows most. Whoever stands in this history and says `fit` 0 only because they lack the list counts here too: the list goes along with the last words (point 2).
2. The same, but heard in the last 60 steps, and not the one that this machine last said yes to: whoever was heard last. Guests speak to each other only every half second. The one that it last said yes to speaks in every step, so its silence says that it is gone.
3. Heard in the last 8 steps, `fit` above 0, in an older number: whoever knows most. They can use the word only when they have come over.
4. Heard in the last 8 steps, `fit` 0: whoever was heard last.
5. All others, also whoever has just got a chair and has no world yet: whoever was heard last.

Whoever reads a `NO` that puts them out (3.3) counts its sender as heard in that moment. That one is there, although it may not have spoken to this machine for long.

*When.* A holder goes at once if a tick of its room is settled (`followed`: in its first number, or it has asked again since). Everybody else plays on for a moment, with `fit` 0, until one of these is true:

- The room has closed a tick that this machine had not run yet when its player wanted to leave (only for a guest).
- 90 steps are over.
- It is stuck.
- Nobody else could need its word: everybody who has a chair, but for the one it last said yes to, has said goodbye or was heard before and not in the last 90 steps.

As a rule that is a round trip, and after a crash it lasts until there is another room. The holder may just have crashed, and the word would be lost with it. And whoever missed a new room altogether would need a whole world from the next one. So `play` may wait up to 1.5 s at its end. A page that closes cannot wait, and goes at once.

*Whoever comes back into the same match with another life* (3.3) gives the word of the one that they were, in the step in which they move in, over the same lines and beside what they say from then on. A room may give a chair away in the very round trip in which the first tick of its number still needs whoever sat there, and nobody else can give that word.

**2. What is said.** The last words are its ordinary packet with `heir`. `fit` is 0, and `num`, `state` and `first` never change again. `speaks` has the words it was given and also its own: by that somebody who never had it on a list learns which place it had. Its own is left out if it stands in another history without the list, where somebody else may be meant by it, and if it has the word of somebody who sat there before: of two lives of one place `speaks` shows only one.

| What | To whom |
|---|---|
| Its last words | Everybody with a chair, and everybody else with a line, also if they were last heard in another match: they may have come while this machine heard nothing, and can hand its word on. Not those of the match into which it goes: they would take it for somebody who has not come yet |
| The ticks that the heir may lack, one packet in each step | The heir, unless it made the number in which the leaver stands: then it has all of them |
| Its list | The heir, with the same exception, and only if the list is of the history in which the leaver stands. An heir who lacks it may not know who leaves, and perhaps nobody else is there to send it |
| One packet with the ticks they lack, if it made the number in which it stands | Everybody else with a chair. If only the heir had them and does not hear this, nobody could give them to it |

*The ticks for the heir* begin after what it has said that it has. The exceptions:

- *A world is on its way to it*, sent by this machine as the room, and newer than what the heir has said that it has. Then the ticks go out twice, from what it has and from that world on: from before a world that it takes it can read nothing. If it has nothing yet or has asked for a world, they go out only from that world on, and not at all if none was sent. A world from ticks that this machine has taken back since counts no more, and nobody gets it.
- *It stands in an older number, and one packet does not hold all rows up to the first tick of the present one.* If this machine made the present number it sends a world of up to 15 pieces and the rows after it. Not if it has gone back behind that first tick: nobody can come into a number with less. If it sends no world, the rows begin at most 127 ticks before that first tick, because the heir may have more by now than was heard.

*How often.* The first time twice, because nobody believes one packet alone (point 4), and in the next step this machine may be asleep or its program gone. Then once in every step, until the heir answers `NO` with `Goodbye`, "I have your word", but for 30 steps at most. They count from the first time: whoever falls asleep right after leaving says it when they wake up. `play` waits for that at its end, at most half a second by the clock. A page says it three times at once, with the newest three packets of ticks, and is gone. Whoever leaves two matches in one step says its last words to the first one twice before its lines there end. Whoever is out by a list that somebody has shown it says them to everybody too, because the line to that one may be cut just then, but sends no ticks. That one gets the term of its number along with them, a `ROOM` without rows: they may have come later and never have stood in that number.

*Then the lines end.* The room calls `part(peer, .Goodbye)` for everybody to whom it said it; of those who were not on its list, only for whoever has spoken of that match. These lines stay:

- to whoever has a chair in its new match, or in the one into which it is moving: the goodbye would count for the new stay, and only the holder would have a line to it;
- all of them, if its new match came out of the one that it left (6.8);
- to whoever speaks of the match for which it has set out by itself since, also when that is the one that it left.

Over a line on which it still says goodbye it neither knocks nor asks for a world. A knock would come before the last words, and they would count for the next stay.

**Whoever has heard last words hands them on**, every 8 steps in a `PASSED`. The heir may hear nothing of whoever leaves, while others do.

- They go to the one whose word it is (point 4), until that one's `speaks` has it and what the leaver had from others; only over a line, and only to somebody with a chair who was heard in the last 8 steps and has not left.
- They are as they were, but `heir` is the one whose word it is by now: the one who was named may have left without it, and whoever has to take it may not know that.
- Only as long as the leaver, or somebody whose word they had, has a say in the rule or the rule before, or if they left out of a number above its own: who has a say there this machine cannot know. Its list may be of another history: the packet has the `start` of the leaver, and whoever gets it judges.
- **They go to everybody it hears** when this machine is stuck and has not heard the one who has to take the word for 8 steps. That one may have left in the same moment, and only somebody else knows it: two who leave together name each other. The same when it is stuck and cannot tell whose word it is, because it does not know the number in which they left, or never knew the one they named. Then `heir` stays as it was. If that is this machine itself, it sends nothing.
- **They go to everybody it hears also as long as nobody has the word of somebody else who has left**, when this machine is stuck: whose that word is hangs on who has left without it. Else whoever knows that names the right one, somebody else goes on naming the one who has left as well, the two take turns, and nobody hears the same twice in a row *(measured)*.
- Not by a machine that is on its way back into the same match with another life.

For whoever gets them they count like the leaver's own packet, but they are no sign of life of the leaver's, and get no "I have your word". A member with a tampered program can say them of somebody who is still there; that is not defended, like a false `speaks` (3.1).

**3. It stops for good.** After its last words a machine closes no tick of that match, says yes to nothing and takes no word.

**4. Who takes the word.**

*Belief.* Two packets in a row have to say the same goodbye: a single one may be spoiled, and somebody who is still there would lose their word. The first words of a stay may be its last: late ones of an earlier stay are known by their life (3.1). Whoever has said yes to somebody who has left is adrift at once. But in each step the heir first takes the word and then looks whether it is adrift. As one who is adrift it would begin as after a crash: wait for nobody's presses (4.7), and give a say only to whoever was heard in the last 8 steps.

*Whose word it is* (`rightful`):

1. The one who was named, as long as I know that very life there and they have not left. Also if I know somebody else there: then I cannot tell, but whoever finds themselves named may take it.
2. If that one has left *without the word*: whoever has the lowest place with a say in the `rule` of the leaver's number, leaving out the leaver and each who has left without the word as well. If the next in line has left *with* it, or perhaps with it, it is lost: the word is for them, and they are gone.

Who has a say in a number never changes, so it does not matter where the next one stands by now. For this each machine remembers the last eight terms in which it stood, until it goes over into one where it knows nobody (5.8). It also remembers those that it was only told, by a room or by whoever gives it ticks, if they are of its own history or grew right out of it: it may miss the ticks of such a number and stand in a later one when somebody leaves out of it *(measured)*. The same holds for the one that somebody says who gives way to its list (3.3), if it is of its own line or of the one right before, and if it believes them about the words of others (`trusts`, below). Of any other number, or when it stands in another history without its list, it cannot tell whose word it is, unless it is named itself. And as long as it remembers the number out of which somebody has left it keeps their last words, also when they have no say any more and somebody else has their chair: whoever has not heard of that may still name them, and then it has to know that they left without that word *(measured)*. Of those without a say it keeps only the last one of each place.

*Left without the word* is seen in somebody's own last words, and all three must be true: their `speaks` has nobody at the leaver's place; their `state` is the leaver's number or an older one; and the leaver had a say in that number or the one before. Everybody else may have had it: whoever left out of a newer number may have used the word and forgotten it, a word without a say may be forgotten at once (point 6), and of two lives of one place `speaks` shows only one.

*Taking it* (`inherit`). A machine takes the word of whoever left once all of this is true:

- It believes the goodbye, and the word is for it.
- It knows who that is. With the list of its own history it does. Without it, only in the cases of 5.8.
- Its `agreed` is at least the leaver's `num`. If rule 3 lets it, it says yes to that number for this, but **not while it lacks ticks that the leaver has and that it may still take**: after its yes they would count no more. That happens when the holder asks again and leaves before that has gone round. It waits only as long as it has heard the leaver in the last 8 steps: after that nobody sends it those ticks before there is a room again, and for that the others may need the word. When it is the holder who leaves everybody else waits in the same way, so that somebody has the ticks if the heir gets none, but not once the heir asks for itself.

With the word it takes all that the leaver had from others (point 6). From then on its packets carry these lives in `speaks`. It answers each packet of the leaver "I have your word", once in a step however many have come.

*A word may be only lent.* An heir that has said yes to somebody else may never take the leaver's last ticks any more (rule 4), while somebody else has them. So it takes the word also when it knows less than the leaver did, and keeps with it how much that was: `rank(state, first)`. As long as it knows less, the word is *lent*: its bit stands in `less`, and that rank in `need`, for each such word its own.

- As a yes a lent word counts only for a machine that is to hold the room and knows at least its `need`: that one begins with everything that the leaver had. So it never counts for whoever has it lent.
- One `need` for all words would have to be the highest, and a word that nobody can use any more would take the others with it.
- The heir does not answer "I have your word" yet, because the leaver still sends the ticks.
- Once the heir knows as much, the word is like any other, for good.

*When the list here does not have whoever leaves*, their word may still be needed. In the first three cases it counts as long as the old life has a say in the rule or the rule before:

- **Their chair has somebody else by now, or they have it again with another life.** Their last words count from their `start` and one of their ids. The same goes for whoever was named and for the others in line 2 above: whether they had the word say their own last words, whoever has their chair by now.
- **They were out before this machine came.** Their own word in `speaks`, if it is not lent, says which place they had. About themselves only those are believed who have been here: one of their ids has or had a chair (`trusts`, below), or they were sent out or banned since. Anybody with a line could say that they had one. That counts when they stood in a number in which the same place and life is the same person as here: the one in which this machine stands or comes to stand, any older one of its line (all of them are its room's, and a number says whose it is), the first number of the line right before, or one that it remembers of that line (`same_people`). It counts also when they stood in any newer number than its own: then it is only lent, and whoever knows as much knows who had that place there. Not if it knows somebody with that life there. It counts also without a say here if somebody who has left named them as the heir: by it that heir is gone, and the word goes to the next in line.
- **Somebody else says which place they had:** whoever hands the words on stands in this machine's own number and has the newest list. They know who had which place there, wherever the leaver stood. Again not if it knows somebody with that life there.
- **For each place and life there is one such entry**, whatever `start` they are handed on with: under one number that is one person, and else a member could make as many as they like. The first one that was said twice stays.
- **It cannot tell yet.** It keeps the newest words of up to eight such people, for this match only, with how often they came and which ids were proven on that line. When a list comes that has that `start` with that life, and one of those ids or the place that a `PASSED` names, they count as often as they came. By then nobody may say them any more. By that list this machine may have no chair, or another life. Then it cannot go on with it, and hands the words to whoever showed it the list (3.3). A machine on its way back into its own match hears nothing else of that match, but last words it hears all the same: it may be the only one.
- **The one who hands them on is not on the list.** The words are kept as well. Once the match does not go on by itself (3.1, point 7), and never about somebody who was heard in the last 8 steps, they count as soon as one of the ids proven on *that* line has a chair here, also the chair of another start or another machine of theirs. The chair may be free by now, but then only if they were neither sent out nor banned (`trusts`). A chair beside mine on a list of the room right before mine does as well: my room may have begun with an older one and never have heard of them, and while it is stuck it lets nobody in. They show it to me themselves (3.3), and nothing else counts by it.

*A stranger may bring the words of others* (`brings_words`). A room gave them a chair, and crashed before anybody here had that list. Their own word is worth nothing here, because nobody gave them a say, but the words that they had count as from anybody else who leaves, with `less` and `need`, and the heir says yes to their number as well. All of this has to be true:

- They named this machine, twice in a row.
- One of their ids has a chair here or had one, as above (`trusts`), or somebody who sits here has handed on what they said. Nobody else could be believed (3.1).
- This machine knows the number in which they stood, or in another history the same life may be somebody else's.
- Nobody with a say in that number has their life at a place where this machine does not know it. That could be them. This machine could not say that it has their word, so by its own last words it would look as if it had left without it, and somebody else would take all of the others once more.
- They do not say in `speaks` that they are somebody whom this machine knows otherwise.

Their own word may be among these, if they got a say later than in the number in which they stood. It counts by the rule of this machine, like the others.

*The price* of all this, one press each: nobody who is there has heard the word; the heir has crashed, or come back with another life; the heir has left without it, and nobody else with a say is there; nobody who is there has the leaver's last ticks; the heir is somebody whom only an older room let in, and nobody who is there ever had them on a list. A word that was only lent is lost with its heir as well: that they had it is seen in their last words, so nobody else takes it. And a word that a leaver brings along counts only for whoever knows as much as that leaver did, because they may have used it themselves. If nobody who is left knows as much, nobody can use it.

**5. What the word is worth.** Whenever the heir says yes, the leaver has said yes. When the heir's packet has `num == state`, the leaver has the ticks that the heir has, in rule 6 and in `had` of rule 5; so it is for the words of the holder itself while its `agreed` is its `term.num`. That is so for a lent word too, because its owner knew more. While the two differ the leaver has nothing new.

A group of lives goes through `Rule.of` before it is put together with another one with `|`: two lives of the same place would make a third one.

**Of two words for one place only one goes out**, because a group has room for one life there (`turn_of`). First comes the word of whoever stood in a newer number than this machine, if somebody knows as much as they did, was heard in the last second and has not left: only from there the match can go on. Then comes the word of whoever has a say here, and then any other. Nobody concludes from a word that is not shown that it was not given, so this order can only help. Without it a match stood still for good: a machine had just the word that was needed, and told an older one of the same place *(measured)*.

**6. How long it counts.** The heir forgets a word only when all of this is true (`drops_words`):

- Neither the rule nor the rule before has that life.
- It knows at least as much as the owner did. Whoever knows less has an older rule, and perhaps never heard of the one in which the word still counts. If it forgot the word and left, somebody else would take it for one who had left without it, and use it once more: two matches *(measured, on real cores and in the model)*.
- Its list no longer has that life in that chair, or is the list of another history, which does not tell who sits where (5.8). A room gives a say to whoever sits there (6.4), perhaps in a number of which neither the heir nor the owner has heard.

On the way into another history without its list it forgets all of them at once; how they count again with the right list stands in 5.8.

When the heir leaves, all words it has go on to its own heir, each with what its owner knew: the `need` that the leaver says of it if it was lent, else the leaver's own rank. **Out of an older history than the one right before the heir's own such a word does not count.** It says only a place and a life, and there the same life may have been somebody else's: a room gives somebody a seat with its last change, the next one never hears of it, and a later one gives somebody new the very same life. The number that decides is the one in that rank. This is not about the leaver's own word.

**What follows for the match.** With two to four players the heir and the leaver are enough, and the new room begins with the packet that brings the goodbye. From five on one more yes is needed, that is a round trip, in which everybody runs ahead.

The seat of whoever left is `Empty` from the next tick on, and their chair is free from the next change of the list on. **A new room leaves its list alone until it has settled its first tick**, a round trip after it began, and until then a knock waits as well. Whoever comes over while the marks differ counts nobody until the new list is there (5.8), and if the heir went in that round trip, nobody could be named *(measured)*. Seat and chair go the same way when only `Left(peer, .Goodbye)` came and no last words. `Left` for any other reason changes nothing: the chair stays theirs (5.1, line 9).

## 6.7 What comes out

All of it is measured, at 120 ms there and back where no other time is named. The last row has tests of its own, "again: .." in `net/lab/stuck_tests.blood`.

| What happens | What follows |
|---|---|
| The holder crashes, 3 or 4 players | The match goes on, after 43 to 55 steps. No picture stands still up to 200 ms |
| The holder crashes, 5 to 8 players | The same in 94 to 97 of 100 crashes. In the others the room changes twice, and a picture can stand still, for at most 45 steps with up to 20% loss *(reckoned from 72 with 32 ticks ahead)*. With 1% loss all of 400 matches went on, and no picture stood still for more than 2 steps |
| The successor crashes too, in its first step | 4 players: goes on in 191 of 200, from its second step on in 200 of 200. 5 to 8 players: always, after at most 121 steps |
| The holder says goodbye, 2 to 8 players | The match goes on, no picture stands still |
| Everybody leaves, one after another; or all but one of 8 in the same step; or one crash after another, from five down to two | Goes on with the rest each time. When 7 of 8 leave in the same step, the last one goes on alone in 1 of 1,000: the heir has left before the words of the others reached it |
| A guest crashes, leaves, or sleeps | The others go on |
| Somebody leaves, and the machine that took their word crashes before a rule without them is settled, one or two round trips later; or two leave at once, and the machine that is to have the word has crashed | Their word is lost: of four, two are left. They stand still, and one press of either takes both on (6.8). In 13 of 75 matches of four in which the holder crashed within half a second of a goodbye. No rule can give it |
| Four players, a guest crashes and the holder less than 72 steps later. Three players, one was silent for more than a second, and the holder crashes before they are in the rule again, about 20 steps after they are back | Two are left, and two are not enough. The same |
| The holder crashes 10 steps after a third one joined two | Goes on in 15 of 40; 20 steps after it in 40 of 40 |
| All lines are dead for two seconds | Goes on after at most 116 steps |
| The holder crashes, and a machine is 400 ms or more away | Goes on: the second or third attempt is patient enough (4.6). Beyond 500 ms it may take a press |
| Two players, the holder crashes, or the line breaks | The guest cannot tell one from the other. It stands still, and after a second its player may play on without the other one (6.8). If the line comes back, it is in the match again |
| Three players, both guests crash within 66 steps | The holder is held up, and hears nobody: its player decides, or both come back (6.8). A program without a player waits for them, and begins again for whoever comes |
| Two players, the holder crashes and starts the game again; three, and both guests do; four, and the holder and a guest do | All are back in their seats by themselves, in a new match with the same world (6.8) |

## 6.8 When too few are left: a new match

A match in which not enough are left can never go on. But whoever is cut off cannot tell that from a line that is down: perhaps the others play on without them. So no program opens a match by itself as long as that may be (`docs/DECISIONS.md`, 10). The machine stands still, says so, and is back in its seat as soon as a line is. Its player reads "The line is down. Trying to get back in ..." (`Retrying`) once it is *stuck* (6.2).

What always holds:

- The way on is always **another match** with another number. Packets carry the number of their match, so the two never mix, and 6.1 a is not broken. If the others did play on, the two never become one again.
- A machine opens it without its player only when it is certain that the old match is over (point 2) or that nobody else is left (point 3). Otherwise somebody has to press.

**1. The player says so.** The game offers "Play on without them" while the status is `Retrying`, and calls `play_on`. It happens at once. If the line is back by then, nothing happens. `leave` is something else: whoever leaves goes alone, stuck or not.

**2. It is certain that the old one is over** (`renew`). Somebody who has a chair started their game again **on the same PC**: they come with another `start`, of which the upper half is the old one. So their old program is gone for good, and its word with it, if it had not given it away. With another upper half too, only the person is the same: they sit down at a second PC, and the first may be asleep with its word. That proves nothing.

Or somebody has left, or went on without the others, while nothing got through. Nobody has heard their last words, and now they come back with the same `start`. They say themselves, by their note, that they have left, and with which life: if it is the one of their chair here, nobody will speak with that one any more either. Without this two friends of whom one had left like that never came together again, whatever they pressed but "Play on without them" *(measured)*. All that follows about somebody who has started again holds for them as well.

*Whoever has started again* is known in three ways:

- They knock here: last at most 40 steps ago, and nothing of their old program was heard for 60 steps.
- This machine, as the room, has given them their chair again. It has kept the life that they had before (`trail.ended`).
- It is the player here: this program, or the one before it, had another life in this match (`before_me`).

**What a program notes for the next one** (`to_note`; part 0, `note`). How the old program stood at its end only that one knew. After this machine was cut off the match may have gone on in a newer room, with somebody of whom nothing was ever heard here. Then one of them crashes, starts again and comes here first, and the others play on: two matches, and nobody had pressed anything *(measured, on real cores)*. So every program keeps one note on its PC, about the last match in which it had company:

| What | |
|---|---|
| `game`, `num` | The match, and the number in which it stood last |
| `me` | Its own place and life |
| `with` | Who else may go on from there: whoever has a say in that number and, until something is settled under it, whoever had one before |

- It is written before anybody hears from this machine out of that number (7.2).
- With its last words a program notes that too: `num` is then the highest that 32 bits can hold, above every number that there can be, and whoever is to have its word stands in `with` as well. They may go on with it wherever it stood. This one it also keeps itself as long as it runs (`parted`), and says it at every knock (3.4): on the PC the note about the next match takes its place.
- Whoever comes back into the match of which the note speaks may stand in an older number at first. So what the old program had noted goes on into the new notes, until something is settled here under a number in which the new life has a say. After that no room from before can go on.
- A group shows only one life at each place. If there would be two, `with` is everybody at once, and nobody ever knows of everybody that they are gone.
- In a match in which nobody else ever had a chair nothing is noted. The note from the match before stays: somebody there may still wait for just that.

The note goes along with every knock and every `STRANGER` (3.4, 3.8), and a room that gives somebody their chair again keeps it with their old life.

**What a note decides.** Whoever has started again and has none, or one about another match, has nothing to say about how their old program stood here. Then they do not count as somebody who has started again, and a player has to press. If it stood in a newer number than this machine, or had said its last words, everybody in `with` has to be this machine or has to have started again as well, with a note of which the same is true. A note speaks of one life. If that is not the one that is known here, this player had come back in between, where nobody here heard of it, and the note counts like one after last words.

A machine opens a new match by itself under six conditions:

1. It is stuck, and on no way to another match. To have asked for the place of this very one is no such way (5.1).
2. Its list is the newest one that it has heard of, and of its own history.
3. Nobody has left a moment ago: of whoever says or said goodbye, also in a single packet, nothing was heard for 60 steps. With their last words they may still give somebody a tick, or their word. And they may have opened a new match in that moment: then its list is on its way.
4. The knocks have gone on for 60 steps without a pause of more than 60, and for 60 more for each stuck machine with a lower place that it hears, so that one of them goes first.
5. The notes of all who have started again allow it.
6. Nobody is missing. That asks for everybody who

   - has a say in the rule or, as long as nothing is settled under this number, in the rule before. Once something is, enough have said yes to it, and nobody goes on without it any more (6.3, rule 5). Else whoever had left, was sent out or had crashed an hour ago was still missing here, and a player had to press *(measured)*;
   - has a chair and was `Here` in the last closed tick, and so may have a say by now;
   - was named by somebody who left;
   - has a say in a number out of which somebody left, as long as nothing is settled here. An older room may still go on with that word, if the one who was named had left before *(found by the model)*.

   Each of them has to be one of these:
   - this machine;
   - a machine that is stuck too and was heard in the last 8 steps;
   - somebody whose word one of these has. A word that is only lent counts only if this machine knows at least its `need`: its owner may have stood in a number of which this machine knows nothing;
   - somebody whose last words it believes;
   - somebody who has started again.

   And nobody has said that they stand in a newer number than this machine: its rule may have somebody whom this machine does not know. It may be one in which somebody has stood who has started again, or an older one: their note says who else may go on from there, and condition 5 asks for all of those. After last words that goes for every number. *(Measured: one of two slept, the other one went on under a newer number, fell over and came back. Without this exception their friend, awake again, stood still until somebody pressed.)* But nobody who is stuck here and nobody who has left may have stood in a newer one than this machine. A stranger without a chair counts as well, whether they speak as the room or as a player who stands in it, but only for a number that there can be (6.3, rule 1), and only as long as they have a line here. Else one packet of theirs would keep everybody waiting for good.

   Without this condition the match may have gone on to smaller rules meanwhile, with somebody whom this machine does not reach. The price: if three of four crash and two of them come back, the one who is left has to press once.

*And the match must be over* (`Term.over`):

```blood
/// Whether a match can never go on, when only the lives in `there` can still say anything: nobody could settle a tick of this term,
/// or begin another one, any more. `counts`: enough may have its first tick, so that nobody needs the rule before it any more. Those in `older` may go on without this term.
fn Term.over(t: Term, counts: bool, there: [u64], older: [u64]) -> bool {
    (!t.rule.have(there) || (!counts && !t.before.have(there))) && !t.rule.have(older) && !t.before.have(older)
}
```

- `there` has every life that may still say something: for each chair the one that the list knows last, also when the chair is free by now, but nobody who has started again or said goodbye. And every word that somebody may still use (`words_left`): those that this machine has, those that others say they have, and of each who said goodbye their own and those that they had. Whoever says goodbye and then starts again has given their word away, and it counts. **Such a word is gone only with its heir:** when the heir has started again, and by its note had not said goodbye before.
- `counts` (`may_count`): enough may have a tick of this number, or may still get one, and then the rule before does not matter any more (6.3, rule 5). That is so if this machine or anybody who is stuck here has one: they can still give it to all others. It is so as well if somebody who left had one, or if somebody who has started again stood in this number or a newer one by their note: a packet of theirs may be on its way for long. If none of that is known, those who are not here may have had one, and told somebody, if they are enough in both rules.
- `older` has whoever has not started again, has not said goodbye, and stands in an older number than this machine, with every word that they have, or may still get from somebody who left out of an older number, unless this machine has that word itself. They never had a tick of the present number, and by rule 5 they may go on as if it had never been. If they are enough by themselves nobody opens anything: they go on, and this machine follows. If one of them takes ticks of the present number they stand in it too, they are not enough without it any more, and somebody opens. The price: if they are enough only with a word whose heir has crashed, a player has to press.

**The word of this machine is then for nobody.** Whoever is here and stands in an older number may have the yes of somebody who has started again since. With it they can begin a room there, and with this machine's word they could settle a tick in it: two matches. So the heir in its last words is somebody who has started again and by their note had not said goodbye before, whether they still knock or have their chair again. Their old program is gone, and nobody else takes what is for them. If there is nobody like that, nothing opens while anybody stands in an older number.

*A program without a player* seldom looks for its old match. It stands there again, empty and with the first world, and answers whoever speaks to it with the number of its new match. By its start and its id it is the one that had the last chair here, and how its old program stood is told by its `STRANGER`. If all of the above holds with that instead of a knock, and nobody knocks here, this machine goes over to it like after a `STRANGER` (3.3), and says nothing here any more. It must have been heard in the last 60 steps: the line of a program that is gone stays open for a minute, and the last word on it may be about a match that is long over. So the only player on a server is back on it by themselves, a second or two after it stands again and there is a line. If anybody else might still go on with the match, a person decides, as always.

**3. Nobody else is left** (`left_alone`). Then there is nobody whom this player could wait for, and it goes on without a press. Conditions 1 to 3 of point 2 hold, and:

- Everybody else who has a chair here, or a say in the rule or, as long as nothing is settled under this number, in the one before, has said their last words (believed as in 6.6), or has started their game again and had their chair again here. If they did both, their last words count: their word is with somebody. For whoever has started again the note decides as in point 2.
- The same is true of everybody with a say in the number in which this machine itself stands, if that is an older one, and of the one it said yes to last. It leaves the old match as well, and its own word would be for one of them *(found by the model)*.
- Whoever was sent out while they had a say counts like anybody else. They may not have heard it, and may go on with words of which this machine does not know, or by the rule before. Once they have a say in neither rule, or only in the one before while something is settled here, they do not matter any more.
- That is the rule of the newest number that a room told this machine, also if it could not follow there. And nobody has said that they stand in a newer one; for a stranger that counts as in point 2.
- Each of them gave its word, and its last yes, to this machine or to somebody who has left too or has started again, and so on from one to the next. Otherwise the old match may go on with whoever was named *(measured in the model)*.
- Everybody with a say in a number out of which one of them left is gone in the same way: if the one who was named had left before, that word is for them. It does not matter when the word is for this machine and came out of an older number than its own, because nobody takes a word after somebody who stood in a newer room (6.6, point 4) *(found by the model)*.

The new match begins with the world that this machine has, also when it lacks ticks that the others had, or when its world is wrong: with nobody to compare there is no right and no wrong. As long as somebody is there who can use the word, the word and the room are theirs. Somebody who only fell silent is still missing, and the player has to press.

**4. A program without a player** begins again with the first world, an empty list and the door that it asked for itself: a guest who had the say meanwhile may have closed it. With the door of somebody else it would turn everybody away until it is started again, because a server calls `admit` only once. It begins again when the last seat is free, and whenever it leaves a match, also when its world differs or somebody in the match says that it is out. Whoever had a chair there and never came in is still on the way to it, on the same visit: that counts in the new match like anybody's first knock.

*When it hears nobody with a seat* (in the last 8 steps) it cannot know whether they are gone or its own network is, and they play on without it. So it waits for them as long as a seat is kept anywhere, 18,000 steps. If it began again sooner, a server whose cable was out for half a minute would have an empty match at the same link, while its guests play on without it and every friend of theirs is led into the empty one. After more than 600 steps of that

- nobody new gets a seat there: they would sit beside somebody who may never come back, and read "The line is down". Whoever had a seat and knocks, because their game was started again, gets it only if this machine is not stuck, so if the match goes on with it alone, as it does with one guest. Else they would wait there for good for the others;
- its sign counts nobody in, so that whoever searches does not read "The match is full.". The ids stay on it: the ways keep calling them, and none of them counts it as alone. But while a guest holds the room or has shut the door, the sign stays as it is, and so does the door, for as long as the seats are kept;
- it begins again as soon as somebody whom it lets wait has knocked for 360 steps without a pause of more than 60. The ways of whoever has a seat call at least every five seconds (`ways.md`). So if the lines are only just back, one of them is heard before that, and all is as it was.

Within the first 600 steps nothing of this is so: whoever comes then sits down beside those who are missing, as in every match, and may have to press "Play on without them".

A player who was away for longer hears `STRANGER` and comes in again (3.3). Whoever is sent out as the last one hears of it with the number of the match that they are in, although the program is in another one by then: they read a `NO` only about their own match, and the first one may be lost.

**Why 60 steps of knocking.** A program that has just started reaches everybody of its old match whom it can reach at all (part 0, point 13). A room that still runs answers its first knock with the list, and then it stops knocking here. For the same reason a holder that is stuck answers no knock before it has gone on for as long as in condition 4, and 8 steps more; after that it gives chairs like any holder. `Left(peer, .Goodbye)` proves nothing: whoever slept finds an old goodbye in the queue, and the word went to somebody they have never heard of.

**What happens** (`open_anew`). The machine says its last words to the old match like anybody who leaves (6.6). Then it opens another one:

- a new `game`, and a first number with itself as the only one in the rule;
- the world as it stands here, with its guesses;
- the same list and the same door, with the old `game` as the newest of the last four numbers that it came out of. Whoever has said goodbye has no chair in it. Everybody else keeps theirs, and their seat is `Away`. Whoever opens it has the chair that they have in the world, also when they were out by the last list of the old match: a room can be gone before it has said so. As long as somebody with such a chair has never been heard in it, the holder sends them the list every 16 steps, if there is a line to them.

**Who follows** (`go_along`). Nobody has to press anything a second time. What counts is a complete list of another match, from the machine that holds it, with a chair for this `start`.

- Whoever is stuck, and gets one that has the `game` of their own match among those four numbers, knocks there and has their seat back by 5.3.
- Two may press in the same moment. Whoever gets the list of a match that came out of the same one as their own goes there if its `game` is the lower number, but only in the first 600 steps of their own. If whoever holds that match has no chair on the list here, they go there also when it is the higher one: those will not come here, because they had said goodbye before this match was opened. Both sides have to look at the two in the same way. So nobody goes from the higher number to the lower one if the list there has no chair for whoever holds the match here, unless they are stuck.
- Nobody goes back into a match out of which their own came, not even if both came out of a third one: whoever is stuck there comes along. Else two may be on the way to each other's match and knock for good, because nobody answers while they are on the way themselves (5.1).
- Everybody else drops such a list. Whoever is not stuck has no reason to go.

**What it costs.** Some matches are over, and nobody who is left can know it. Each of them waits for one press of a player:

- Somebody has started again and has no note about this match. They have played in another one since, or nothing could be written.
- They stood in a newer room with somebody of whom nothing was heard here, and that one has crashed as well.
- The holder crashed in the round trip after the room had changed its number, with three players or more. Its note is about that number, and those who are left do not stand in it yet.
- Somebody who left, or this machine itself, has named somebody whom nobody here knows.
- Somebody left while nothing got through, and comes back. The match cannot go on without their word, because the room had got smaller before that, but two others are still here. Their note names both, and any of them may have the word or get it yet.
- Whoever held the match has closed it, and of its last packets exactly one came through, and not the goodbye of the line. One is not believed (6.6), but the word counts as given away. So whoever stays has neither the word nor may open a new match *(measured)*.
- All the others have crashed, and whoever is left could not be reached at the link when they came back, as when the meeting server was away. So they met there in a match of their own. This player has a line to them soon after that, but it is not the match out of which theirs came, and Join on the link leads there as well.

**What it takes for granted:** that the note is on the disk before anybody hears of what it says. The program may end in any moment after that, and the whole PC as well, because the file is written through to the disk (`ways.md`). Two cases are left, and in both the program has to end in that very moment: a disk that needs more than a tenth of a second for this one small file (7.2), and a browser, which writes down what a page keeps when it likes, if the browser itself or the PC ends before that. Then an older note speaks, and a match may open beside one that goes on.

# 7. A busy game

The game on the holder's machine does not call `step` for five seconds: its window is being dragged, a level loads, a debugger stops it. Nobody else may stand still for that. Code: `net/busy.blood`.

## 7.1 What Blood allows

A task of the pool stands beside the game, and both reach the core behind one lock. `fork` never runs a task on the thread that made it, and a task that sleeps gives its thread to another one. So the task runs also while the game computes, and while its other tasks fill the pool *(read: Blood's `std/tasks.blood`, `std/rt/sync.blood`)*.

| Rejected | Because |
|---|---|
| The room always on a thread of its own, and the game only looks | Every press waits for the other thread, a page has no other thread, and the usual case pays for the rare one |
| `std.sys.Thread.spawn` | It may use only layers without state, and the ways are layers with state |
| `par_map` or a `scope` in each `step` | They end with `step`, and a busy game does not call it |
| The room as a plain value without a lock | Only the game's thread could reach it |

The price: `play` needs `std.tasks.Tasks`, and `main` provides `std.tasks.PoolTasks`. World, pad and cue have to be `Portable` and `Storable`, which plain structs are. Every layer below `Net` has to be `Shareable` (part 0).

## 7.2 How it works

1. `play` forks `stand_in` in a `scope`, and cancels it when the game returns. That ends its sleep, and with it the loop.
2. The stand-in sleeps 8 ms, looks when the game last called `step`, and sleeps again if that was less than 50 ms ago (`BUSY`). That costs one lock every 8 ms.
3. Else it does what `Room.step` does, but without a pad: it fetches the news (`fetch`, 256 at most), takes the lock, calls `Core.step(now, mail, .None)`, lets go, and runs the errands (`run_errands`). It makes no picture and hands out no cue.
4. The lock is held only during `Core.step`: under 1 ms as a rule, 3 to 4 ms after a crash with 1,000 things (10.3). `Net.next` and `Net.send` are never called inside it. So a game that comes back waits a few milliseconds at most.
5. The next `step` of the game finds the present: the world of now, and the cues of the last half second.

The stand-in takes over 58 ms after the last `step`, on a PC with one processor 72 ms, and then looks at least every 53 or 71 ms. So 3 or 4 ticks close late, once *(measured with real threads)*. Nobody else stands still, with two players or with eight.

**What the stand-in presses: nothing.** It never invents a press. For the ticks that it runs, 4.3 holds as for anybody whose press is missing: the last one again for 60 ticks, then `Away` until the game is back. That is so for the holder's own player too. When the game is back, a guest fills the hole in front of its first new press with the press before the hole, for at most 60 ticks, then with `Default`. The room has decided those ticks by then and ignores it.

**For which ticks a press is.**

- For every tick that is due when the game calls `step` with it. If none is due, for the next one, whoever runs that, also the stand-in. So no press is lost when the two take turns.
- A guest names in its packets no press for any tick after that. It says how many of those it has run (`idle`, 3.5).
- A press belongs to its match. Whoever goes into another match has pressed nothing there yet.
- A press belongs to its tick. A tick that the stand-in runs once more, because a world has set the machine back, has no press. Nor has one that came with the room's words before this machine got there, also when its world turns out to be wrong and it takes back that it has them. A press that waits is still waiting after that.
- After more than 250 ms without a step (`STALL`) the holder catches up with up to 60 of the missed ticks, and its own player has no press in them (4.8).

**A game that is only slow.** It calls `step` every 40 ms: it is never busy, each call runs two or three ticks, and the others get their words in bursts. Its presses are still in time, because `margin` counts that (4.4). At 60 ms for each picture the stand-in and the game take turns, which looks the same to the others.

**Two threads, one order.** The lock keeps the core whole. It does not keep the order in which the two hand in news and run errands, because both happen outside of it. One of them may be held up inside a way for half a second, while Steam starts, and then hand in or carry out something old. Packets do not mind (3.1). Three things do:

1. *News.* `Left(5)` can be handed in before `Came(5)`. Then somebody who is gone for good would stand among those with a line, and everything for that player would go to a dead number. No number of a line comes twice. So the last 64 numbers that have left are remembered, and every `Came` for one of them is dropped. Every one and not only the first: once a second the core asks again who everybody is, and that comes as `Came` too. Whoever has no `start` by the time it is asked has left already and is not handed in.
2. *Signs.* An older sign can go up after a newer one. So the core only notes that a sign is due. Whoever has let go of the lock puts it up: one thread at a time (`Doorway`), always the sign as it is at that moment, and at the end that thread looks whether another one has become due. The other thread leaves it to them and goes on, so nobody waits for a way.
3. *A sign and a `dial`.* The next `open` ends the way to another match. So no sign goes up from the moment in which `join` is decided until the way is over, also not one that was due before. The `dial` goes the same way as a sign: the core notes the place, and the thread in the doorway calls it. After every `dial` that found something a sign is due, and it goes up when the way is over, however it ends. A refusal that comes while the ways are still being told of the place is kept until they have been told, or the player would never read it. Whoever thinks better of it in that time goes nowhere: only a sign takes a `dial` back.

`now` may be a little older than in the step before, because it is read before the wait for the lock. The core takes that for no time at all.

**What the next program has to know** (6.8) is written down before anybody hears of it: whenever something new has to be noted, whatever this machine wants to say waits until it is. A disk may be slow, and the game must not wait for it. So the stand-in writes: it looks every 8 ms, also when the game is not busy, writes without the lock, and lets the packets go. They wait for 6 steps at most (`HOLD`). If it takes longer they go out all the same, and the note comes after them. What could not be written is tried again after a second. Where there is no stand-in, in a page and at the end of a program, `step` writes it itself before it hands anything out.

**A wish from outside.** Before everything else `Room.step` asks the ways once what the player wants (`Net.wish`): a place to go to, as by `join`, or "", which opens the door for those who are invited. The stand-in never asks.

**The end.** When the game returns, `farewell` takes over, with a step every 8 ms. If it is not known who is to have this machine's word, because the room may just have crashed, it waits for that first, for three rounds at most. Then one round says goodbye until somebody has heard it (6.6). A round is half a second by the clock and not a number of steps: a sleep may last twice as long as it was asked to, and nobody waits for a program that they have closed.

**A debugger** that stops the whole program stops the stand-in too. Then the machine is silent, and with three or more players the room moves on after 0.4 s, as after a crash.

## 7.3 A page in a browser

A page has one thread, and a task made by `fork` runs at once in its place. So nobody can stand in for it, and `stand_in` returns at once there: it would run in front of the game and never end. Instead:

1. **The beat comes from a worker.** `requestAnimationFrame` stops behind another tab, and in a frame that was scrolled out of sight. `setInterval` in the page falls to once a second, and after five minutes to once a minute. A worker keeps 56 to 62 beats a second for seven minutes, in Chrome 159 and Edge *(measured)*. `page/page.js` calls `frame` once for each picture. While nobody sees the page, that is while it is hidden or has had no picture for 200 ms, it calls it for each beat and for each packet that comes in. Calls that find nothing due return at once.
2. **`Hidden(true)`** comes when the page goes behind another tab. If it holds the room, it gives it away to somebody better at once (6.5). If nobody is better, it goes on: the worker's beat is enough for that.
3. **No call may take longer than 100 ms.** Whatever loads does so in slices, and calls `frame` in between. That is a rule for the game, and the game tests it (`game.md`, 7.4).
4. **On `pagehide` the script calls the page's `leave`, which is `Room.close`.** The goodbye goes out three times at once, with the page's word for its heir (6.6).

**What is left.** The page that holds the room is blocked after all, for example by the browser's own dialog. With three or more players the room moves after 0.4 s, and nobody stands still. With two, the guest runs ahead: at 100 ms round trip it has 52 of its 60 ticks left, 0.87 s. Then it stands still until the page is back. So a block of up to 1.3 s keeps the others' picture still for less than half a second, a longer one does not *(reckoned)*. Nothing can be done about it in one thread. The choice of the home (6.5) is why a page seldom holds a room in which a program plays.

# 8. Picture and sound

What a game sees of all this is `world()`, `cues()`, `sure()` and the word `smooth` before a number. Code: `net/picture.blood`, `net/cue.blood`.

## 8.1 Between two ticks

The game draws at any pace, the world has 60 states a second. `T` is the newest tick that this machine has run. `part` is how much of the way to the next one is over, 0 to 1.

1. **The draft** is a copy of world `T` that runs one tick more, with what this player holds down at this moment and what the others did last. Its cues are thrown away.
2. **The picture** is world `T`, moved by `part` of the way towards the draft.

So a press shows in the very next picture. Between the last two ticks the picture would be a tick late. The draft is made anew for each picture and never becomes a real tick.

While the world stands still because this machine is too far ahead (4.5), `part` stands at 1, and the picture stands with it. If it went on running from 0 to 1 without a new tick, everything smooth would tremble by one tick.

## 8.2 What moves and what jumps

```blood
@net.World(smooth: 60) pub x: f32
```

- A number **with** `smooth: N` lies between the two worlds, if they are at most N apart. A longer way is a jump: a new place after a respawn, or an angle that goes from 6.28 to 0. Then the draft's value shows at once.
- Everything else shows the draft's value.
- It works for `f32`, `f64`, `i32`, for a struct with such numbers in it, and in lists: entry `i` belongs to entry `i`. So a thing keeps its place in the list as long as it lives. Taking one out of the middle moves the others up, and for one picture each of them seems to slide to its neighbour's place, unless that is farther than N. A game that minds keeps an `alive: bool`.
- In an `Option` or an enum nothing is smooth.

Take for N ten to fifteen times the longest way of one tick: then a correction still fades when a guess was wrong for ten ticks, and a new place still jumps. A thing that moves at most 4 a tick takes 60.

## 8.3 A correction that does not jump

When a guess was wrong, the ticks run again and world `T` is suddenly a little different. The last picture is still on the player's screen. So for each picture:

    mistake = what the last picture showed - what it should have shown, by today's worlds
    picture = the picture of 8.1 + mistake * 0.85 ^ (ticks since the last picture)

- Only `smooth` numbers, and only if the mistake is at most N.
- After 6 ticks a third of it is left, after 15 a tenth. The next picture's mistake contains what is left of this one, so only the last picture and its moment have to be remembered.
- For an `i32` the fraction of what is left is cut off, not rounded. Rounded, a mistake of 1 would never go away.
- The mistake is measured against today's worlds and not against yesterday's. So an ordinary movement is no mistake, and an evenly moving thing stays even on a screen with 144 pictures a second.

**When there is nothing to compare with, the new world shows at once**: the match is another one, a server has begun again, or a whole world came that sets this machine forward, or back by more than 60 ticks. The same when the last picture is 64 ticks old or more, or newer than the present tick. A world of the same match that repairs a wrong one (5.6) is faded like any correction.

One picture costs one tick, four copies of the world and three walks over its smooth numbers: 0.1 ms for 1,000 things natively, 0.2 in a browser *(reckoned)*.

## 8.4 A sound that happens once

A tick puts cues into a list each time it runs. For every tick of which a machine keeps the world it also keeps the cues of the last run, and beside them a list of what it has told the game already. Each time the game asks, for the ticks from the last settled one on:

1. **Each cue finds itself in the list of told ones**: an equal one in the same tick first, then in the nearest tick, at most 12 away (`NEAR`), of two equally near ones the earlier. Each told cue is used only once, so two equal cues in a row stay two.
2. **What has no partner is new**, and the game hears it, unless its tick is more than 30 ticks old (`STALE`). Half a second late, a splash only confuses. One case stays silent that should not: a room takes the first of two equal cues back, the second one finds what was told of it, and the next room puts the first one in again when it is older than that.
3. **What was told and whose tick is settled leaves the list**, and so does what was told and never came true, 12 ticks after the settled ones have passed it.
4. **A confirmed tick is not final.** When a new room takes it back (6.7), what was heard of it is still on the list and finds itself again. What the new room puts into it is new, and is heard. Without this a goal that the old room had missed and the new one had in time would be silent. When the machine takes the world of another match, the list is emptied.
5. **When a match of its own begins** (after `leave`, or 6.8), what was told of the ticks before its first is never the partner of a cue after it. A guess that the old room had not said by then comes true no more, so the press of a moment later is another one. What was told of the first tick and of later ones is forgotten: a world may have put this machine back just before, and then it plays those ticks anew. It is the same when a whole world comes for the match that it is in: nobody ever says whether a cue from before it was right, so it would swallow an equal one right after it. And what was told of a tick after that world is never the partner of a cue before it: the ticks before it may come in the same step, with a press of which this machine never knew. That one would take the place of the later one, which would then be heard twice *(measured)*.

So a cue comes once, also when its tick runs ten times, moves by some ticks, or is run by the stand-in. What cannot be taken back is the cue of a guess that was wrong: a bump that did not happen. It is rare and short.

**What must not be wrong the game takes from `sure()`**: scores, achievements, the end of a round, a save. Its world is about a tenth of a second old, and nobody can take it back. There is one exception: whoever has just got a whole world sees that one until the next tick is settled, and if another one comes before that, the other. Else `sure()` would show the world from before, with ticks that nobody has any more.

**A cue says what and whom, never where.** Its derive takes only `bool`, `u8` and `u16` (9.6): a tick that runs again puts the thing a little elsewhere, and the same bump would be a new cue. The place is in `world()`.

A cue that comes from another player's press moves by as much as the press was late, 7 ticks at 120 ms. That is why the 12 are not less.

# 9. What a world is made of

`@derive(net.World)` stands above every struct and every enum in the world. Code: `net/world.blood`, `net/pad.blood`, `net/cue.blood`. The folder `tools/refused` makes each mistake once, and its `messages.txt` holds what the author reads: 33 of 33 are refused, word for word (11.7).

## 9.1 What may be in it

| Type | As bytes | Note |
|---|---|---|
| `u8` to `u64`, `i8` to `i64` | 1 to 8, lowest first | |
| `f32`, `f64` | 4, 8 | 9.3 |
| `bool` | 1 | Anything but 0 and 1 is refused when read |
| `str` | 4 for its length, and the text | Has to be UTF-8 when read |
| `Vec<T>` | 4 for its length, and the entries | 9.4 |
| `Option<T>` | 1, and the value | |
| A struct of the game | its fields in order | Needs a mark, or `value: true` (9.5) |
| An enum of the game, with or without fields | 1 for the form, and its fields | At most 256 forms |
| `std.rand.Rng` | 8 | 9.2 |
| `net.Mark` | nothing | 9.5 |

A length above the number of bytes that are left is refused at once. So everything in a world has at least one byte, or a list could claim any length: that is why a struct with nothing but a mark is refused, and a list of marks.

Not there: tuples, arrays with a fixed length, `Map`, `Set`, functions, handles, shared things. A tuple becomes a small struct with a name; an array becomes a `Vec` with as many entries as the first world puts in.

**A world has no hidden part.** Whatever the rules remember stands in it. What only the picture needs, sparks or a camera, does not belong into it: it lives beside the room and follows the cues.

**`shape`** is a number made of the names and the types of all fields and forms, in their order. It leaves out `smooth` and `value`. It travels in every knock (5.1).

## 9.2 Chance

`rng: std.rand.Rng` in the world, begun with `std.rand.seeded(1)`, and drawn from in the rules: `w.rng.range_f32(-100.0, 100.0)`. Every machine draws the same numbers, also when a tick runs again, because the state goes back with the world.

A match that always begins with the same number would always go the same way. Two cures, both allowed:

- The first world holds a number from outside. `main` draws it and hands it to `World.new`. Only the machine that opens the match does that; everybody else gets the world itself.
- Draw one number in every tick of the lobby. Then the moment in which the players start decides how the match goes. A program without a player needs this one, because it begins again and again with the same first world.

## 9.3 Fractions

A world may hold fractions, and rules may use all functions of `std.f32` and `std.f64`. Twelve million results of `sin`, `cos`, `sqrt`, `atan2`, `exp` and `pow` were the same to the last bit in a release build, a dev build and WebAssembly, and `a * b + c` is never pulled together into one step *(measured)*.

**The one difference is not-a-number.** `0.0 / 0.0` has other bits in a dev build than in a release build, `atan2` and `pow` too *(measured)*. So `World.write` writes every not-a-number as the same one. The sums then agree, and so do comparisons, which say `false` everywhere. What a rule must not do is look at the bits with `to_bits`. A not-a-number does not split a match; it makes a figure vanish on all screens alike. That is a mistake in the rules, and the small test for that rule finds it.

**Browser builds** need `BLOOD_CPU=-mno-simd128`, which `b` sets. Without it, loops that shift `u8` or `u16` lists come out differently there *(measured)*.

## 9.4 Lists

- A thing is named by its number in the list, never by a reference. Two lists of the same things keep the same order.
- Taking a thing out of the middle gives all later ones another number: whatever named them names somebody else, and the picture slides (8.2). Keep it, with `alive: bool`, or put a new one in its place.
- No `Map`: the order in it depends on how it was filled. Two equal ones gave 1234 and 4321 *(measured)*. `for k in map` is refused by Blood, but `keys_view` is not, so the derive refuses the map itself.

## 9.5 The mark against silent copies

`let foe = w.foes[0]` and `foe.hp -= 1` looks right, and changes a copy. Every machine makes the same mistake, so all worlds stay equal, and no sum and no test of the network ever finds it.

With `mark: net.Mark` in the struct Blood refuses to copy it: the mark holds a `std.cell.Cell<()>`, which cannot be copied and takes no room. All seven ways to lose a change are refused then *(measured)*. The derive sees to it that nobody forgets it: a struct in the world needs a mark, or a field that has one, or `@net.World(value: true)`.

`value: true` is for a small struct that is only ever replaced as a whole, `Pair { x, y }`, and for a list of plain numbers. There the trap is open: `let v = a.speed` and `v.x += 1.0` is lost. Whoever writes `value: true` promises to look.

The price is that the usual loops do not work on marked things: 1.9, point 1.

## 9.6 What is refused, and what the author reads

`messages.txt` has every message word for word. The derives name the field or the struct first, then what is wrong with it, then what to write instead. Blood's own messages need a translation:

| What they wrote | What Blood says | What it means |
|---|---|---|
| `std.sys.Clock.now()` or `std.rand.below(...)` in a tick, also inside a helper; files, network, printing, arguments, threads, a global that changes, raw memory, C | this call needs `std.sys.Clock`, which the enclosing definition does not hold. For the others the name of that service, or that it is not allowed | A tick takes nothing from outside |
| `let foe = w.foes[0]`; `for f in w.foes`; `w.clone()` | `.clone()` on a type parameter needs `std.Clone` in its bounds ... | This thing has a mark and is not copied. Read it by number |
| `for f in w.foes { f.hp -= 1 }` | cannot mutate local `f` through an immutable borrow ... | `for f in mut w.foes` |
| `w.foes.any { ... }` | a cell view argument that is not a place cannot be expanded yet | Walk through it by number |
| A function or a handle in the world | no impl of `net.World` for `fn(u64) -> u64` | Not in a world |
| `open` without `close` | linear value `room` must be consumed before scope exit | |

What the derives refuse, and why:

| What they wrote | Why, and what to write instead |
|---|---|
| A struct without a mark; `hits: Vec<u32>`, also in an `Option` | A change to a copy would be lost without a word (9.5). A mark, or `value: true` |
| A `Map`, `Set` or `OrderedMap`, also in a list or an `Option` | 9.4. A list |
| A thing that holds things of its own kind | One list, in which they name each other by a number |
| A thing with a mark itself in an `Option` or in a form of an enum | Blood cannot look at it there. A list, which may be empty, or `value: true` |
| An array or a tuple, also in a list or an `Option` | A `Vec`; a small struct with names |
| A struct with nothing but a mark; a list of marks; an enum with more than 256 forms | 9.1 |
| `smooth` before anything in which no `f32`, `f64` or `i32` can move; before something in a form of an enum; with an N of 0 or less | 8.2 |
| A fraction, a text or an enum in a pad; a pad of more than 128 bits | It travels 60 times a second. A stick is two `i8`, an angle a `u16`, a choice a `u8` |
| Anything but `bool`, `u8` and `u16` in a cue, such as a place | A tick that runs again would give another place, and the sound would come twice (8.4) |

## 9.7 What Blood accepts and what splits a match all the same

| In a tick | What happens | Who notices |
|---|---|---|
| `std.perf.now_ns()`, a `Span` | Another number on each machine | The guard; the sum in the first tick |
| `heap_allocs`, `heap_bytes`, `rss_bytes`, `thread_id` | the same | the guard |
| `std.hot` handles, `std.cpu.has_aes()` | Differ between builds and PCs | the guard |
| `std.os.target_os()` | Windows here, a browser there | Only the sum, in a mixed match |
| The bits of a not-a-number, `to_bits` | see 9.3 | Only the sum |
| `dbg(...)` | Harmless | - |
| A number below zero in a `u32`, an index beyond the end, a division by zero | The program ends, on every machine | Nobody, before it happens |

**The guard** is a test that runs the rules in Blood's own engine: `blood test --engine vm --tag rules`. Blood grades every test by all the code that it can reach, also branches that never run, and refuses one that reaches the machine: "host effects require native execution". Each game has one test with the tag `rules`; the pattern is in `games/stars/stars_tests.blood`. The two that it does not see, `target_os` and `to_bits`, a game has to look for as words in the files of its rules. For Floe `accept.refused.main` does that (11.7).

## 9.8 Another version of the rules

Two builds with other fields never meet: `shape` differs at the door. Two builds with the same fields and other rules do meet, and find out by the sum. So whoever changes a rule raises the number in `net.game("floe", 1)`, which the ways compare before a line stands (`ways.md`).

# 10. Limits and costs

## 10.1 Limits

The numbers with a name stand in `net/numbers.blood`, and 4.9 has their reasons.

| What | Limit | Beyond it |
|---|---|---|
| Seats | 1 to 8, and one program without a player | `Setup.seats` is cut to 1 or 8 |
| World as bytes | 524,288 (`LARGEST`) | Nobody can join or come back. `trouble`: "the world has N bytes, and at most 524288 can be sent: nobody can join". The match itself goes on |
| Things that move | about 1,000 | No limit in the code: the time per picture is the limit (10.3) |
| Pad | 128 bits. With 8 players at most 48 of them that change in every tick (3.9) | More than 128 are refused by the derive. If the packets have been too small for about 300 steps, `trouble`: "what the players hold down changes too fast for one packet: the match falls behind" |
| Cues in one tick | no limit | |
| Packet | 1,100 bytes | Rows and pads are left for the next one |
| Ids of a person | 3, each of 1 to 80 bytes | An empty or longer one is left out, and of more than three the weakest |
| Name | 128 bytes | Cut at a letter |
| Bans in a match | 32 | The oldest makes room |
| List | 6,474 bytes, 6 pieces | The most that 9 chairs, 32 bans and the rest of it can have (3.9) |
| New numbers in one match | 2,097,000 | The match goes on, but nobody can come in and the room cannot move |
| Length of a match | 2,147,483,647 ticks, 414 days | Nobody can take its world any more, so nobody can join or come back. At 4,294,967,295 ticks, 828 days, the 32 bits of a tick are full. Neither is dealt with: a program without a player begins anew whenever it is empty |
| Pads from outside | for 128 ticks beyond the last closed one | The rest is ignored |

A world of 265,175 bytes arrived in 87 steps and one of 530,175 in 187, at 80 ms and with 1% loss; from about 900,000 bytes on none ever arrived *(measured)*. So 524,288 is well inside. Whoever needs three seconds to come in plays on in their own world meanwhile.

## 10.2 Bytes a second

The table is in 3.9. The worst line of it: with 2 players a guest sends 2.8 KB/s and gets 4.3; with 8 it sends 2.8 and gets 12.5, and the holder sends 88. A packed world adds at most 3 x 1,100 x 60 = 198 KB/s to one guest, 396 KB/s to all, for as long as it takes. Steam is asked for 512 KB/s for each connection (`ways.md`). Over the meeting server the same bytes go through the server once more.

## 10.3 Time per picture

One thing costs a square root, an `atan2`, a sine, a cosine and a random number per tick: 52 µs a tick for 1,000 things in a release build, 58 to 60 in WebAssembly, 249 in a dev build *(measured)*. The library adds a copy of the world, 2 to 5 µs with marks, and the world as bytes with its sum, 120 µs for 1,000 things of ten numbers, once for each word and not for each tick *(measured)*. From that, at 60 pictures a second *(reckoned)*:

| | 64 things | 1,000 things | 1,000, browser | 1,000, dev build |
|---|---|---|---|---|
| The holder: 1 tick, 1 sum, 1 picture. Alone without the sum | 0.02 ms | 0.3 ms | 0.35 ms | 1 ms |
| A guest at 120 ms round trip: 14 to 15 ticks, 1 sum, 1 picture | 0.1 ms | 1.0 ms | 1.2 ms | 4.6 ms |
| The worst step after a crash: 60 ticks | 0.3 ms | 3.4 ms | 3.9 ms | 15 ms |
| The most that one step may run: 128 ticks | 0.7 ms | 7 ms | 8 ms | 32 ms |
| Packing the world for a newcomer, once | - | 0.1 ms | 0.1 ms | - |

So a game has 15 of its 16.7 ms left, and rules that cost ten times as much for each thing still fit in a release build at 120 ms. A screen with 144 pictures a second pays for the picture each time, 0.1 ms.

**`rooms time` measures it** (`net/lab/measure.blood`): four players, 1,000 things, 120 ms. It writes how long a step takes for somebody who is alone, for the holder, for a guest, for whoever was asleep for 110 steps, and for those who are left when the holder crashes; how long packing a world takes; and how long it takes to read one of 256 of the largest words. It ends with 0 only if a guest's middle step takes less than 2 ms.

## 10.4 Memory

| | 64 things | 1,000 things | the largest world |
|---|---|---|---|
| 128 worlds | 0.4 MB | 6 MB | 64 MB |
| 512 rows with 8 seats, pads of 16 bytes | 0.1 MB | 0.1 MB | 0.1 MB |
| 2 packed worlds at most, and one that comes in | 10 KB | 150 KB | 1.6 MB |

*(reckoned)* Everything has a fixed size after the first seconds: the rings are filled in place (`World.become`), a packed world is let go when it has arrived or is 480 ticks old, and no list grows with the length of a match. The test "memory: a thousand matches need no more than two hundred" looks at the room alone, and `accept.thousand.main` at a whole server (`checks.md`).

## 10.5 Against a flood

- 256 packets in one step, the rest later: at 1,100 bytes that is 17 MB a second. `rooms time` says what reading one costs.
- A stranger costs one answer of 24 bytes at most in 20 steps. A knock costs nothing until it has passed all questions of 5.1.
- Nothing is stored for somebody who has no chair, except when they were last answered, of at most 64, and their last words, of at most eight (6.6). The oldest is forgotten first.
- How many people may stand at the door at once is for the ways (`Busy`).

# 11. Tests

How tests are run, and what proves which promise of the whole library, stands in `checks.md`. This chapter says what the tests of the room show, and how to write one more.

## 11.1 How they work

No test opens a socket, needs Steam or a browser, makes a sound or waits for real time. A room needs no service at all to be tested: `Core.step(now, mail, pad)` is plain computing. There are four kinds, and each finds what the others do not:

| Kind | What it is | What it is for |
|---|---|---|
| A **scene** | One real machine among puppets, whose packets the test writes | One rule alone (11.2) |
| A match in the **lab** | Real machines on a made-up network, with one thing that goes wrong | How the rules work together, and how long something takes (11.2) |
| A **random match** | Everything goes wrong at once, and a referee watches | Cases that nobody thought of (11.3) |
| The **model** `agree` | The rules without the code, in every order that there is | That the rules themselves are right (11.5) |

**Each rule has a small test of its own**, and that is no luxury. 18 rules were left out one at a time: 4,000 random matches found 8 of them, three small tests found 3 more, and 7 were found by nobody *(measured)*. So a rule that comes in brings a scene with it, and a planted bug that shows that the scene fails without the rule (11.4).

**A number that a test asks for stands in it as a number**, never by its name from `numbers.blood`. Else a wrong number in that file is found by nobody. Where a test only waits for something it may use the name.

The tests lie in the package, in the namespaces `net` and `net.lab`, because only there they see what is not `pub`. A game that uses `net` gets nothing of it.

## 11.2 The small tests

**Where a test goes.** The names of the tests say what they show. Each file of this table ends in `.blood`.

| File | What it shows | How it is written |
|---|---|---|
| `net/packet_tests` | Everything that travels (part 3) is read back the same, and is never a danger when it is broken | Every field by chance, its lowest and highest value often. A few packets as bytes that were worked out from the tables of part 3 by a script and not by this code: so two mistakes that cancel each other show |
| `net/term_tests` | Who has enough, which life and which number comes next, who is named (6.3, 6.5) | Plain values, no machine |
| `net/world_tests` | What the derives write, read, compare and refuse to read (part 9, 3.7) | Bytes written out by hand |
| `net/picture_tests` | Part 8 | One machine alone; the test does to it what a room's word would do |
| `net/busy_tests` | Part 7 | Made-up time, and a network that holds its caller up |
| `net/why_tests` | The numbers of the reasons, which travel to other versions | |
| `net/greeting_tests`, `keys_tests`, `lines_tests`, `shelf_tests` | What stands between the ways and the room; its rules are in `ways.md` | |
| `net/lab/scene_tests` | The change of the room, 6.3 to 6.6, each rule alone | Scenes |
| `net/lab/word_tests` | Whose word counts: who has left and to whom they gave it, whose chair it is, which list (5.8, 6.6) | Mostly scenes |
| `net/lab/lent_tests` | Words that are only lent (6.6) | Scenes |
| `net/lab/part_tests` | Who has a part in a match, and that whoever has none changes nothing in it (3.1, point 7) | Matches in which somebody has a tampered program, most of them played twice: once it speaks and once it does not, and both have to end alike. And a few scenes |
| `net/lab/away_tests` | Going after a friend when the room does not know everything about it: they left while I was away, they sleep, their game was started again (5.1 to 5.3) | Quiet matches under the eyes of the referee, and a few door scenes |
| `net/lab/stuck_tests` | Finding back, and going on without the others (3.3, 5.4, 6.8) | Scenes and matches, and evenings that are drawn: somebody leaves, crashes or is cut off, and then it is calm for as long as nobody has calm in a random match |
| `net/lab/door_tests` | Part 5: who comes in, who goes out, what they read; whole worlds and lists on their way; what a stranger may send | Matches; also two whole `Room`s with their services |
| `net/lab/time_tests` | Part 4: who stands still, who runs ahead, and for how long | Matches of a game whose pads have so many bits that packets get full |
| `net/lab/match_tests` | Whole matches, each with one thing that goes wrong | `started(n, line, seed)` is a match five seconds in, `apart(..)` the machines before anybody has joined |
| `net/lab/farewell_tests` | The end of a program as `net.play` says it | A program with its services, on the lines of the lab |
| `net/lab/storm_tests` | That random matches do what they say, and that the referee sees what it is there for (11.3) | A quiet match in which one machine is spoiled by hand; then the sentence has to come |
| `net/lab/measure_tests` | That `rooms still` would notice a room that got worse (11.7) | Made-up measurements |
| `net/lab/known_tests` | The known match (11.6) | |

**The game that they play** is `net/lab/toy.blood`: a stick and a push, things that move, a text, chance and one cue. Every press stays in its chance for ever. So no mistake about a press can heal, and a sum that agrees at the end says that all presses were right.

**The made-up network** is `net/lab/lab.blood`. Every machine in it is a real `Core`.

- `Lab.new(world, n, setup, line, seed)` makes `n` machines that have nothing to do with each other. `Line` says how packets fly: `way` steps, up to `more` on top, so many of a hundred `lost`, `twice` or `late`. The seed decides everything, so the same seed is the same match on every computer.
- `join(i, other)` lets machine `i` set out for `other`. `turn(pads)` is one step of all, in another order each time: each gets its mail, takes its step, and its errands are carried out. `play(steps)` in `match_tests` does that with presses by chance.
- `crash(i)` ends a program, `again(i)` starts it anew as the same person, with what it had noted last, `gives(i, person)` as somebody else. `meet` and `part` open and close a line. `asleep` and `busy` of a machine hold the step until which it sleeps, or its game does.
- `holder()` is the machine that holds the room and that more than half of those who run follow. `whole()` says whether all follow one room, are at most 60 ticks behind, and have the same list and the same settled sum.
- The starts of the machines lie 1,000 apart: 1,000, 2,000 and so on. With 1, 2 and 3 two matches could get the same number. The first line to a machine has its start as its number, so a test can speak for it: `net.Peer { id: 2_000 }` is B.

**How to write a scene** (`net/lab/scene.blood`):

```blood
// A has crashed. C knows one tick more than B and says yes to B.
test "begin: waits for whoever knows more" {
    let s = scene(3, 1)                                  // A, B, C. B is real.
    let (m, t) = (s.num(), s.first())                    // the number of the match, and the first tick that B does not have
    let mine = s.names(m, 1)                             // the next number, for whoever sits at place 1
    s.steps(LONG)                                        // 25 steps of B in which nobody says anything
    for _ in 0..5 { s.says(2, lost(mine, m, t + 1)); s.steps(1) }
    assert s.said(2)?.num == mine && s.said(2)?.state == m && s.sent(net.ROOM) == 0
    s.rules(2, s.word(m, t, 1))                          // C sends the tick that B lacks
    for _ in 0..3 { s.says(2, lost(mine, m, t + 1)); s.steps(1) }
    let x = s.ruled(2)?
    assert x.num == mine && x.term is .Some(b) && b.start == t + 1
}
```

1. **The beginning.** `scene(n, me)` gives `n` machines A, B, C in the seats 0, 1, 2 of eight. A holds the room, nobody touches anything, a packet takes 2 steps. All of them are real until the match runs well. From then on only `me` takes steps.
2. **Time.** `s.steps(n)` are `n` steps of the real machine. Whoever says nothing in them is silent. `s.sleeps(n)`: it sleeps, and what is sent to it waits.
3. **What a guest says.** `s.says(from, voice(num, state, first))`: "yes to `num`, I have every tick before `first` of the term `state`, and I hear everybody". `lost(..)` is the same from somebody for whom nothing comes forward any more. Another field is written over it: `net.Said { heir: .Some(..), ..voice(..) }`. A life that is left out is the one that the real machine knows at that place.
4. **What a room says.** `s.rules(from, s.word(num, first, rows))`, with `rows` ticks in which everybody goes on as the real machine has guessed. `s.lists(peer, num, mark, list)` sends a list, `s.hand(from, bytes)` any bytes. All of it arrives in the next step.
5. **What came of it.** `s.said(to)` and `s.ruled(to)` are the last packet of that kind to that place, `s.sent(kind)` says how many went out. `s.core()` is the machine from inside, `s.row(t)` what it takes each seat to have done, `s.taken()` how many chairs it knows as taken, and `s.sum_after(t, rows)` the sum that a right word has to carry.
6. **The names of rules.** `s.names(num, place)` is the number above `num` for whoever sits there, `s.rule(places, chief)` a rule, `s.group(places)` a set of lives, `next_of(place, life)` the life that a room at that place gives after this one.

A scene asks for the other side as well: that the rule does *not* bite one step earlier, or with one player fewer. Most mistakes in a rule are that it forbids too much, and then a match stands still.

## 11.3 The random matches

`net/lab/storm.blood` plays one, `net/lab/referee.blood` watches it, `net/lab/main.blood` plays many, `net/lab/tale.blood` makes one that goes wrong small. Everything about a match is drawn from its seed before its first step (`Plan.draw`). So the same seed is the same match, and what happens in it can be left out piece by piece. The fate of a packet depends only on its step and on who sends it to whom, so it stays the same when something else is left out. The players play the toy.

### The match

- 2 to 8 players, 0 to 2 more seats, 8 at most, and two more machines for those who come late. In one of eight matches a program without a player is there too. Each machine is a page or not, by chance.
- Each direction has a way of its own: 1 to 3 steps, and up to 6 more. In one of eight matches one machine is far away, 12 to 18 steps in each direction.
- One match of eight begins with high numbers: 250 changes of the list, lives 120, visits 250, and the count of the numbers at 2,096,000. So all of them run over their ends, and enough numbers are left for one match. `KEEP_SEAT` and `HOST_GONE` are longer than a match and have small tests.
- 0 to 900 steps of trouble. Something happens every 10 to 100 steps, drawn once for each match.
- In half of the matches whoever has been `Retrying` for 60 to 600 steps presses "Play on without them".
- Then 900 quiet steps: all lines are whole, everybody is awake, nothing happens any more. After 600 of them whoever is still `Retrying` presses. By then every match that can go on by itself has to have done so: 192 steps of patience at the most, the change itself, and once more if two were named. After the 900, 100 more at a time, until nobody is on the way to another match, 30 times at most.
- Lines come and go as with the ways (`ways.md`). Over a line that a machine has closed nothing comes to it any more, also when the other end does not know it yet. Two at one place who have no whole line get another one after 240 steps: whoever still has an end asks for it after three seconds of silence, and then both have to greet.

### What goes wrong

45 kinds (`KINDS`). The program counts in how many matches each of them struck.

| Kind | How much |
|---|---|
| Packets are lost | 0, 10, 20, 30 or 40 of 100 |
| Packets come twice | 4 of 100 |
| Packets come late, and so in another order | 18 of 100 by up to 20 steps, 1 of 100 by 30 to 329 |
| A knock comes late or twice | in one of three matches each knock comes once more, up to 330 steps later |
| Old packets come again | 1 to 6 in a step, for up to 300 steps |
| A line is cut, or cut in one direction; all lines of one machine; one machine hears nobody, or nobody hears it; the match is cut in two; one half does not hear the other; every second direction is dead | up to 300 steps |
| Nobody hears anybody | up to 150 steps |
| The holder crashes; a guest; both in one step | |
| The holder sleeps; a guest; all | up to 300 steps, 150 for all. The mail of that time is there afterwards, or lost |
| The holder says goodbye; a guest does | one of four closes the program with it |
| A new holder crashes, sleeps or leaves at once | 1 to 30 steps after it began |
| Somebody comes late, also while the holder crashes | the crash 1 to 40 steps after they set out |
| Somebody starts the game again and comes back | after 10 to 209 steps, with another `start` whose upper half is the same. They have whole lines to everybody for 120 steps; in one kind to all but one |
| A program without a player starts again | in every second match with one it is ended and started again before half of the trouble is over. After any other crash of it that happens in three of four cases, after 30 to 429 steps. It stands there with the first world and looks for nobody, and whoever has it on their list gets a line to it |
| The same person comes from a second machine | with an id that has a chair, and a `start` of which both halves are others |
| A third one comes while a guest sleeps, and the holder leaves | the guest sleeps 100 to 299 steps, and has to find back to a holder that is not on its list (3.3) |
| Somebody leaves and is back at once | 1 to 60 steps |
| The host sends somebody out, or bans them; the host, who is a guest, sends the holder out | It counts when they are out or have read it, not when the host only wanted it |
| The door is closed and opened again; a page is hidden and shown again | up to 300 steps |
| A game is busy | 1 to 300 steps without a pad |
| A machine is slow | it leaves out every 2nd to 13th step, for 50 to 599 steps |
| A world is spoiled | one number in the world of a guest and in all that it keeps, and it forgets the sums that it has taken of them: else it could, as the next room, name the sum of a world that it does not have. Each one in another way than those before it: else two would agree about it, and nobody could tell |
| "Play on without them"; somebody is far away; numbers near their end; a program without a player | see above |

**A match that is cut in two** (`rooms cut`) has at least three players. Its packets are lost, late and doubled like any others, but nothing else in this table strikes. The lines between two parts of them are dead for 60 to 1,200 steps, in both directions or in one, and meanwhile the holder crashes, sleeps, says goodbye or goes on.

### What the referee takes for a fault

It knows the truth: from what each holder closes it keeps the rows of every history, and runs a world of its own along them. It never asks the code that it watches what would be right; the numbers of the rules stand in it once more. After each step it looks at every machine that ran, and the first fault ends the match with a sentence.

| What must never happen | Sentence |
|---|---|
| A confirmed or a settled world is not the referee's world of that history and tick | confirmed a wrong world, tick N |
| Two different rows are settled for the same tick of one match | two halves went on, tick N |
| A settled tick is taken back | a settled tick was taken back |
| A machine that said yes to a number loses, when it goes over to it, a tick that it had when that number began. Whoever has said yes to a newer number by then does not go over to it | a player who agreed had to go back |
| A number begins from ticks that no machine has | a room began from ticks that nobody has |
| A holder closes more than 4.5 allows | a room went on alone |
| Somebody who has said their last words closes a tick, says yes, or sends a world from after them | went on after a goodbye |
| A machine opens a new match by itself, and a tick of the old one is settled afterwards | a match was opened although the old one went on |
| A press that was in time is not in its row, of a guest or of the room's own player | a press was lost |
| A seat is `Away` in a tick although a press for it, or for one of the 60 ticks before, was in time and less than 128 ticks ahead of what the machine had when it began to read (3.5) | a seat was away too early |
| A seat is `Here` in a tick although no press for it, and none for the 60 ticks before, can have been there | a press went on for too long |
| A machine whose game is busy closes no tick for more than 8 steps although it may, or says nothing for more than 56 | a busy game held up the others |
| A cue of the player's own press in a settled tick was heard twice, or never although it was known in time, also when only a new room put it into that tick (8.4) | a cue was heard N times |
| `trouble()` says something | trouble without a cause |
| The sum of a guest's world is not the room's, even once. The guest takes the room's world then and says nothing (5.6), so nobody else would see it | a world differed without a cause |
| A packet above 1,100 bytes, or two of one kind from one machine to another in one step | too much was sent |
| At the end somebody who runs is in no match that goes on: in the last 100 steps they got fewer than 50 ticks, or a tick that they had before that is not settled yet | stands still for good |
| In the quiet end the holder begins a fourth number with the same rule and the same chief | asks without end |
| 600 quiet steps are over, and somebody is still `Retrying` although their match can go on: `Term.over` is false for the lives of those who run and are in it, with the words that they were given and those of everybody who said goodbye, if they can be used | goes on too late |
| At the end a guest's presses come more than 10 ticks early, and earlier than their match has fallen behind the clock | still ahead of the room |
| At the end the members of one match do not agree about the holder, the number or the list, or somebody's settled world is more than 64 ticks behind the holder's | did not come together |
| At the end two taken chairs belong to one start, or somebody who runs has no chair, or another life than on the list | the list is wrong |
| At the end somebody whom the host sent out sits there with the same life, or the door stands otherwise than the host wanted it last | an order of the host is still owed |
| At the end somebody banned has a seat, at any machine of theirs | somebody banned has a seat |
| A room answers a knock with `Full` or `Closed`, although its door was open and the same seat was free before that step and after it. If somebody else sat down there in that step, it was free for nobody | somebody was refused at an open door |
| A room takes the chair of somebody who is there with that life, although nobody has sent out this stay or banned them and their player sits nowhere else in it | a chair was taken away for nothing |
| Somebody reads `Removed`, `Banned`, `Elsewhere` or `Differs` whom nobody has sent out or banned, who has never played at another PC, or in whose match no world was spoiled. Or `Removed` more often than they were sent out | was told for nothing that it is out |
| Somebody reads `Full`, `Closed` or `NotInvited`, and nobody has said that to them on this way, in a packet or with the end of a line. Whether it was true, the room answers for that said it: see above | was told for nothing that it is out |
| In the quiet end somebody has been on the way to a friend for 580 steps, and reads that nobody answered, although all that time the friend's match went on with a line to its room, an open door and a free seat | nobody answered at an open door |

### How it counts

Each of these makes a sentence exact. Without it a good match would be called wrong, or a fault would have a place to hide.

1. **Ticks that a room closed in the step in which it left** are not in its machine any more. They count if it has told them to somebody, in its last words or as a world, then or later in that half second.
2. **A press for which no tick was due** belongs to the next tick that the machine runs (7.2), also in another match, or when it has got the ticks before from somebody and holds the room in the same step.
3. **Whoever is set back by a world** presses every tick from there on anew, also the one that it runs in that step.
4. **Somebody who has lost their chair.** What a guest hears of them counts as soon as the list of the next room gives them that chair back (5.8). A room hears nothing of them (3.3).
5. **In the first tick of a chair no press counts** (4.3, point 4), also when a new room begins with that tick. In the first 60 ticks of a new room a seat may be `Here` by a press of before, but not if the chair changed hands with its first tick or later.
6. **How far a machine can have pressed.** It runs at most 60 ticks more by itself than it has confirmed. What it has beyond that, with a wrong world, came with the room's words, and no press of its player was for that (7.2).
7. **A busy machine** gets 12 steps after it began to hold the room. It may be silent for 56, when three rests of the table in 4.2 come one after the other: 30 steps as a guest, 10 while it waits for somebody who was last heard in another match, and 16 as the room. One that only knocks, because its chair is gone, speaks to those who are in the match to which it goes and have not refused it, and has nothing to say to the others. Nor has one whose only line leads to a program that is gone.
8. **Packets are counted by turns**: a machine that comes back after more steps than one has as many turns as steps have passed, 14 at most. Of pieces 9 for each turn may go to one machine, and 6 more. Last words and the last ticks go out twice, the first time that somebody says them, and three times more when their program ends with it (6.6). When somebody comes into a match and leaves it in one step, the last words of the stay before count by themselves, and so do the last ticks of the number in which it stood then.
9. **To ask again** is no fault for each who comes into the match for the first time in the quiet end, and for each who goes on into another one: everybody has to be asked again then, and after it the rule is the one from before (6.4). Whoever comes and goes again and again is found.
10. **Not every step settles a tick.** Whenever somebody gets a say, nothing is settled for a way there and back (6.3), and everybody plays on. So "stands still for good" looks at 100 steps.
11. **What has just changed gets 80 steps** before the members have to agree: a list takes three ways, for the word that names it, the answer of whoever misses it and the list itself (5.8), and no way takes more than 24 steps. When the room changes something once more in that time, it begins anew, for 400 steps at most.
12. **Whoever has no line to the room** cannot go on. If they are at one place and one of the two has closed their line, both get another one after 240 steps, as said above. Only then can they be too late. The room has to be the one that goes on in their match: a line to anybody else changes nothing.

### What it lets pass on purpose

It asks for what this text promises, no more and no less. Each of these is computed from the truth and not from what the machines believe. For each but the fourth a test in `storm_tests` ("referee: ...") shows that the sentence comes when the case is one step on the other side. This is where a fault could hide, so whoever adds a point adds such a test.

1. **What a match has fallen behind the clock.** Each step in which its room closes no tick lets everybody else run one tick further ahead, 60 at most (4.5): nobody holds it, the lease stops it, those with a say are too far away, or ticks are lost when the room changes. A new room catches up only as far as everybody's presses are there (4.7). When the room moves nearer to a guest, their presses come earlier by as much. They give one tick back in 17 steps (4.4). The referee counts all of that for each machine; for one that comes into a match from its last room on, since it runs on like everybody else there.
2. **A word that nobody who is there can use** (6.6). Nobody there knows as much as the one who left, or as the `need` of that word if they had it only lent. Or its heir is not there, because they crashed, came back as another life or left without it, and the lowest place with a say that has not left without it as well is not there either. Whoever leaves gives on the words that they have, but only if somebody who is there hears their goodbye.
3. **A goodbye that hardly anybody heard**: fewer than two packets of it came to anybody who is there, from the leaver or handed on by somebody who is believed.
   - But if a whole line led to them for 12 steps and lost nothing, the leaver said too little, and it counts. A line of which only the leaver's end stands is no whole line.
   - Lost is also what reaches somebody who sleeps and loses their mail, what finds no end of its line, and what comes after the news that the line is closed.
   - Whoever left the match and is back is somebody new: they have forgotten what they heard (5.8).
   - What only somebody has heard whom the host had sent out does not count, when a room has done it and nobody else who is there has them on their list: nobody believes what somebody without a chair hands on (6.6). It does count when the word is for themselves. A word that was given to such a one is lost in the same way when they leave: whoever gave it did not know yet that they were out.
4. **Which tick a press was for**, where nobody outside can know it. There a missing press is no fault, and one that is there is none either:
   - in the step after a machine stood still for 250 ms or more; for the ticks that it had run when a world set it back; while its own world is wrong;
   - a press that comes in the same mail as the world that brings a machine into the match: it depends on which of the two it reads first;
   - what a room had read of somebody when, in the same step, it gave their chair to another machine of the same player, if the next room gives it back (5.8);
   - two who had the same seat and have pressed for the same tick: either press is right.

   But what somebody presses 128 ticks later hides nothing that they had pressed in time.
5. **Somebody who was sent out for good** and was not told. A room has done it, and nobody is there whose list lacks them. If somebody is, they have to say so (3.3). A program without a player that sends out the last one has done it as well: it begins again in the same step (6.8, point 4). It owes them no last words, and tells them why they are out only as long as it runs.
6. **Whoever has lost their chair with the room that gave it**, as long as there is no seat for them (5.8). Only that room ever had them on its list, and it has not taken it back. And the next one did not have to wait for that list when it began: it did not know that it missed one, or the one that it missed had come by then, or nobody who had said yes to it said that they have it, or half of its patience was over (6.3, rule 5). The match goes on, and they have no chair in it. Whoever is refused asks again after 120 steps. So if a seat was free, with the door open, in 240 of the quiet steps, they had to get it, and it counts.
7. **Whoever's own player had their chair at another PC and has left again**, in the same way as long as there is no seat for them. The room does not know them any more, they come anew, and the match may be full by then (3.3). As long as that other PC is there they have to read that their player is there. Only a room that has had them on its list can give their chair away: on the list of any other one their player may still sit where they were before, and then point 6 holds.
8. **A knock that nobody has to answer** (5.1): whoever sits there already at another PC; when the room is on its way itself, or stands still; and when most of the 30 knocks were used up before the door was open or the trouble was over. Whoever reads then that nobody answered presses once more.
9. **An order of a host** who has left, is not the host any more, or whose machine was the room and is it no more, or hears too few: then it is over (5.7). A ban that everybody in the match had on their list stays.

Three more follow from what is done to the match:

- **A spoiled world.** In a match with one, `trouble()` may speak. If that guest is named before the next sum, nobody can tell which world is right, and the referee takes theirs for the truth from the `start` of their number on. Not for whoever has no tick of that number yet: they still have the right world, and when the next room begins with them at the same tick, that one is the truth again. So for the first tick of such a number both sums are right.
- **Cues that nobody can be asked for.** If a room took a press out again and it came back when it was more than 30 ticks old, its sound may have gone to the one beside it (8.4, points 1 and 2). When a machine reads ticks and then a whole world in one step, what a room had closed before that world may be heard, but need not. After a change of the match, and after a world that has set the machine back, nothing is counted until 60 ticks without a push have passed: an equal cue may be from before. A busy game asks for no cues; what its machine runs meanwhile counts when it asks again.
- **A program without a player** never counts as somebody who was refused.
- **A chair on another list.** A room that has begun with an older list, or has taken over the list of another room because it stands still, has taken no chair away from anybody.

### The program

`rooms` is the package `tools/rooms` around `net/lab/main.blood`. It is a package of its own because Blood lets no package that others depend on be a program, and because an `@export` in `net` would force `allow_ffi` on every game.

| Words | What it does |
|---|---|
| `match FROM COUNT` | Plays so many seeds on all processors. For a match that goes wrong it writes "seed S: step N, machine M: SENTENCE" and goes on. At the end it says how often each sentence came, and with which seed first |
| `cut FROM COUNT` | The same with matches that are cut in two |
| `tale SEED` | Makes that match as small as it gets while it still goes wrong with the same sentence, and tells it step by step. `tale cut SEED` for one of `cut`; `tale whole SEED` tells it as it was played; `SEED FROM TO` also says where everybody stood in those steps; `tale way SEED FROM TO ...`, with the numbers in its last line, is the small one once more, at once |
| `still COUNT`, `known`, `time` | 11.7, 11.6, 10.3 |

The last lines are the proof:

    100000 matches, N worlds compared, 0 differ, C changes of the room, P new matches by a press, R by a restart, 45 kinds of trouble, each in at least 5000 matches
    20000 matches cut in two: in A both parts closed ticks, in B the part without the old holder went on, in 0 both did for good, P new matches by a press

`match` ends with 0 only if every match was played and none went wrong, at least 500 worlds for each match were compared, every kind struck in at least 5 of 100 matches, and P and R are not 0. `cut` ends with 0 only if none went wrong, as many worlds were compared, and A and B are at least one in ten each. A usual match has about 7,000 worlds to compare, a short one 1,000 *(measured)*. Above the last line stands how long after the trouble all played on, in the middle and at most.

`blood test` plays eight random matches: "storm: a random match goes on when it can, and all worlds are right". Eight find only the coarsest mistakes, such as a room without a lease; 10,000 find what random matches find at all *(reckoned from the seeds that first showed each mistake)*. For the rest there are the scenes and the model.

**Clean random matches prove only what the dice reach and the referee judges.** On December 31, 2026 fresh reviewers found four real holes in the room about an hour after 100,000 matches without a fault. So three things stand beside the usual seeds:

- Seeds that nobody has played. After a change of a rule the 100,000 known ones had shown five wrong matches, and 60,000 new ones showed one more.
- The question which states the dice never reach, and what is never judged. The drawn evenings over Steam's stand-in, for example, once opened every shut door again before the end was looked at, so nothing was ever judged behind a shut one.
- Somebody who reads the rules without having seen the code.

**Not every wrong match is a fault of the room.** The rule, the referee, a scene that sets up what cannot happen, and in the evenings of [ways.md](ways.md#9-tests) the stand-in for Steam: each of the four has been the one at fault. So the match is read step by step, and the guilty one named, before a rule changes. A referee that was wrong became more exact and not milder, with a case beside it in which it still has to complain.

**When a random match has found something**, `tale` makes it small, and it becomes a test without chance: a scene if one machine did wrong, else a match in the lab. The seed itself is no test: the next change of a rule makes another match of it.

## 11.4 Planted bugs

A test that never fails proves nothing. So every rule of `net` has a bug that takes it away: `tools/accept/room.blood` (`room_bugs`) holds, for each, the file, the words that stand there, the words that take their place, and the one test that has to fail then. The bugs of the model stand beside them in `tools/accept/agree.blood`. So whoever wants to know what a condition in the code is for looks for its line there, and finds the name of the test that shows it. Whoever adds a rule adds a bug, and one for each way in which the rule can be left out by half: a comparison that is off by one, one of two conditions, the one step too late. Whoever changes a line in which a bug is planted changes the bug with it. `accept.bugs.main` plants them all, one at a time (`checks.md`, part 6).

**A new rule can blind an old test** without a line of that test or of its bug changing: in the old scene the new rule now sets things right as well, and the test passes with the bug planted. Only planting shows it. On December 31, 2026 21 of 1,549 bugs of the room were no longer found, and the night after 25 of all 2,708, a few of those only because the planted words did not compile any more. So after a change of a rule the bugs in the changed files are planted again, and the whole table once, before a hand-in.

**A bug that no test finds is a question.** There are three answers:

- Another test finds it already. Then the row only has to name that one. So it was with eight of those 21.
- Another rule covers the case. Then the condition may be unnecessary, and it goes, instead of a scene being made up for it. The exception is a second lock that is kept on purpose, as in 6.3, rule 4.
- The test is missing. Then it needs a scene in which only this rule helps.

To take a condition away, or to write it shorter, is a change like a new rule, in the referee too: it needs every variant of the scene, and random matches. One shorter condition mended "Leave" and missed "Play on without them". And without a condition of the referee that had seemed unnecessary, a right match seemed wrong.

## 11.5 The model of the agreement

The package `agree` proves the rules of part 6, not the code. There is no time and no network in it: anybody may name anybody at any moment, any packet may arrive at any later moment, twice or never, and whoever crashed does nothing any more. So what holds in it holds at any timing. A player in it is a life at a place, as in every packet: somebody new at a place is somebody else. None of its rules asks for more than a machine in that place can know. It looks for three things that must never be:

1. Two halves go on.
2. Somebody who said yes has to go back.
3. Somebody has opened a new match by 6.8, alone or because the old one was over, and the old one goes on. Only the stories and the endings look for this one.

`agree.main` walks every case of five small matches *(measured)*:

| Players | Numbers | Ticks | Who leave | Cases | What it is there for |
|---|---|---|---|---|---|
| 3 | 2 | 2 | 2 | 7,450,862 | a word that is used twice, because a tick of the old room is settled with it |
| 3 | 3 | 1 | nobody | 3,119,198 | a machine that names itself and forgets its older yes |
| 3 | 3 | 2 | 2, the first of them at once | 2,877,316 | whoever takes a word that was used begins a room of their own with it |
| 4 | 1 | 2 | 1 | 1,081,644 | |
| 4 | 1 | 1 | 2 | 7,455,258 | two who want the word of the same one; somebody new at a place who is taken for the one before |

There is room for 7,340,000 cases in one walk. So the first match and the last one are walked in two parts, by how many have a say from the start; and in the first one at least two have a say, or it would be too large. The third one and the stories have those in which only the holder has one.

**The endings.** Whether the old match can still go on after somebody has opened a new one shows only when the right things follow in the right order, and by chance they hardly ever do. So these stories stop somewhere. There everybody who has not left is asked whether they may open a new match by 6.8, with anything that they can know of the others by then, and with every last word that they may leave behind. And if so, every way on is tried, with every packet that may still arrive, until the old match has settled one more tick or nothing is left to try. One more number and two more ticks in each room are enough for that. Ten million such stories are of four players with four numbers, four million are sharper ones of the same kind, and one million are of five players.

Then it tells random stories to their end: ten million of four players with five numbers, four ticks and three who leave, and two million sharper ones of five players with five numbers, five ticks and three who leave. In the sharper ones one leaves after the other, most often whoever has just got a word, and some of the others miss the room between. In half of all stories somebody starts their game again. Five players are needed: with one old mistake about words that are only lent (6.6, point 6) none of the ten million stories of four goes wrong, and 33 of the two million of five do *(measured)*.

It takes 9 to 20 minutes, depending on what else runs, and 4.3 GB of memory at most *(measured)*. Its last line begins

    never two matches in all 13447376 cases with three players, in all 8536902 with four, after 22765007 endings with every way on, and in 10000000 random stories with four players and 2000000 with five: the match moved in 5625300; the word of somebody who had left was needed for that in 2200617, ...

and goes on with how often each rule was at work. Each of these numbers has a smallest one, for four players and for five, and below it the program fails: a proof in which nothing happened is none. It fails as well if there are too few endings, or if of a thousand of them more than one leaves over 20,000 states to look at, because there the search stops *(measured: one of 75,000)*. About eighty mistakes planted in the model are all found.

**What it knows and what it does not:**

- **It knows** rules 1 to 8 of 6.3, the given words of 6.6 with a measure for each word that is only lent, who goes over into another history without its list (5.8), who starts their game again, and who opens a new match (6.8). To take a word it asks only that somebody has said their last words, not which way they came or when. So words that others hand on are in it, and those of somebody whose chair has somebody else by then.
- **No walk reaches** two mistakes: to take the word of somebody without a say, and one that `speaks` hides behind another life of the same place. For them three of four have to leave, and that is more cases than there is memory for. A scene looks for each.
- **It does not know** times and patience, who is named (6.5), when to ask again (6.4), and what else is in a list (5.8). They only forbid or delay, or look like lost packets, so they cannot make two matches out of one. And it takes for granted what 5.8 has to see to, that whoever starts again is somebody new.
- **It takes for granted** that whoever starts again knows what their old program had noted last, and that this was written down before anybody heard of it (6.8).
- **A word without a say is forgotten at once in it, and in the code only when the chair is free** (6.6, point 6). That does no harm: when nobody forgets such a word by themselves, but at any later moment or never, 28 million stories had never two matches, and in 3,989 of them a room began that would not have without just such a word *(measured)*.
- **Some conditions of 6.8 are caution.** Each of the others that the model knows was taken out alone, and then the endings show a match that becomes two. Without one of these, 28 million stories and their 42 million endings show none *(measured)*:
  - that the words which this machine has, or others say they have, may still be used (`words_left`);
  - that a tick counts which somebody had who left, or who stood in a newer number by their note (`may_count`);
  - that everybody is asked who has a say in a number out of which somebody left, while nothing is settled here;
  - that nothing opens while anybody stands in an older number and there is nobody whose old program is gone;
  - for whoever is left alone: that they ask whomever they said yes to last, and everybody with a say in their own number or a newer one out of which a word for them came.

  They stay. They cost hardly anything, and a search that finds nothing proves nothing.
- **The guard of 5.8 is caution.** Without it two rooms begin with the same word, but in 30 million stories it never made two matches *(measured)*: nobody speaks for that word in the first one any more.

**Whoever wants to change a rule** changes it in `agree/agree.blood` first and lets `agree.main` run. Then comes the code. The scenes of 11.2 tie the two together: each asks the real core for one of the rules.

## 11.6 The known match

`net.lab.known.replay(7, 6_000)`: four players and 60 drones push each other for 6,000 ticks and shoot, with positions as `f32`, sine, cosine, roots and chance. The result has to stay

    14074086621384593480

It is computed over the bits of all numbers in the world and not over the sum that a room sends, so that it stays when that one changes. Nothing in `net/lab/known.blood` may be tidied up: each line is part of the number. Three tests:

- "known: the match of seed 7": the rules alone.
- "known: over a made-up network": four real machines play it with 50 ms there and 50 ms back, and each of them has to come to the same number. So the room changes nothing in a match.
- "known: its rules take nothing from outside": the guard of 9.7.

`accept.known.main` compares the number of a release build, a dev build, Chrome and Edge. The page is `rooms.page` in `tools/rooms`, which exports `known()`. It reckons while a game is on in `net.play`. So it also shows that the stand-in does not hold up a page: if it waited there for its turn on the only thread, no number would ever come out.

A changed number means that Blood computes differently, or that somebody changed the rules of that match. Then nobody writes the new number down: a new version of Blood comes in only if the number stays.

## 11.7 Other checks

**How long a picture stands still**: `rooms still 1000` (`net/lab/measure.blood`). The holder crashes in 1,000 matches and says goodbye in 1,000 more, with 3 and as many with 4 players, at 120 ms there and back and 1% loss. For every player who is left it takes the longest row of steps without a new tick, and beside it how long the room's word was missing. It plays a tenth as many with each of 5, 6, 7 and 8 players, and with 3 and with 4 who are 217 ms apart. Its last line:

    400 crashes and 400 goodbyes with 5 to 8 players, and every time the match went on; 200 crashes and 200 goodbyes with 3 and 4 players at 217 ms, and every time the match went on; 2000 crashes and 2000 goodbyes with 3 and 4 players, and every time the match went on. A picture stood still for A steps in the middle and B at most after a crash, for C and D after a goodbye. The room's word was missing for E and F, and for G and H

| | In the middle | At most |
|---|---|---|
| After a crash | 15 steps, a quarter of a second | 60 |
| After a goodbye | 0; with 5 to 8 players 1, because of so many somebody leaves out a tick at nearly every goodbye | 2: a guest that slows down a little leaves out one tick now and then |

It ends with 0 only if every match went on and each of these rows keeps to that. A row that does not says so, and the last line begins with "NOT GOOD ENOUGH". A match has gone on when everybody who is left has 300 ticks more after 600 steps, and follows one room up to date at one moment of the next second: a room that is far away closes its 32 ticks in one go in every round trip (4.6), so not every moment will do.

It also writes, and does not judge, how it is farther away: with one of those who are left at 350 ms and the others near, and with everybody at 350, 417, 517 and 617 ms.

**What the compiler refuses**: `accept.refused.main` copies the folder `tools/refused` beside `net` into `out/refused`, runs `blood check` there, and passes if every line of `messages.txt` that begins with `[` comes out word for word, and no other: 33 of 33. The folder lies outside of `workspace.blood` on purpose, because a package that is refused would stop everything. A new version of Blood may word its messages differently; then `messages.txt` and 9.6 follow. The same program looks for the words `target_os` and `to_bits` in Floe's rules (9.7).

**The guard for rules**: `blood test --engine vm --tag rules` (9.7).

**Memory**: "memory: a thousand matches need no more than two hundred", and `accept.thousand.main` (10.4).

**A page**: `net` has none of its own. That a page which holds the room is covered or closed and the match goes on, and how long its calls take, are tests of the game in real browsers (`game.md`, 7.4).

## 11.8 What proves which piece of the plan

[checks.md](checks.md), part 4, has the table of all promises with the check that proves each, and the last line that it has to write. The checks of the room are in `tools/accept/room.blood` (`room_checks`), those of the model in `tools/accept/agree.blood`.

## 11.9 What is still open

Only these are left. No test on one PC can answer them.

| Question | How it is answered | What hangs on it |
|---|---|---|
| Does a correction look right, does a sound come at the right moment, and is one sixteenth of a tick more or less invisible? | A person looks at Floe and listens to it, with 40, 120 and 200 ms put on the line, and 2% loss | 0.85, 12 and 30 (part 8), the 1/16 and 2/16 of 4.4, and N as ten to fifteen times the longest way of one tick |
| Do the waiting times that are a matter of taste annoy anybody? The random matches show only that they do no harm | People play whole evenings | `STALL`, `REPEAT`, `TOLD`, `OUT`, `PARTING`, `STEADY`, `KEEP_SEAT`, `HOST_GONE`, `GIVE_UP`, `TURN`, `TOGETHER`, `STRANGERS` (4.9) |
| How does a match feel for people who really live 400 to 600 ms apart? `rooms still` says that it goes on, and after how long | Two homes far from each other | 4.5, 4.6 |
| Does the browser of a phone still send what a page hands over in `pagehide`? If not, a page that is closed is a crash for the others | A phone in a match, and its page is closed | 6.6, 7.3 |
| Does Valve's relay carry the 512 KB/s that Steam is asked for? | A real Steam session between two homes, and a newcomer gets the world (`ways.md`, part 11) | 10.2, and how long a newcomer waits |
| Do ARM processors, macOS and Linux compute the same fractions? Phones are among them | The known match in the browser of a phone; a build for each system | 9.3. If not, such a machine cannot play with the others |

# 12. Where everything is

## 12.1 The files of `net`

| File | What is in it |
|---|---|
| `room.blood` | Everything an author sees except the derives: part 1 |
| `ways.blood`, `why.blood` | The service `Net` (part 0), and the reasons why somebody is not in a match |
| `core.blood` | One machine: its state, one step (4.2), running, going back, taking words, and what it says |
| `agree.blood` | Who holds the room: 6.2 to 6.4 and 6.6. Numbers, yes, begin, settle, given words |
| `pick.blood` | Who is named: 6.5 |
| `term.blood` | Rules, lives, numbers, terms, `Term.over` |
| `stuck.blood` | Finding back, going on without the others, a new match, and what the next program of a player has to know: 3.3, 5.4, 6.8 |
| `desk.blood` | The door: knocks, chairs, coming back, bans, orders, `STRANGER`, whole worlds and lists in pieces, a world that differs, quick match (part 5) |
| `list.blood` | Chairs, lives, bans, and the sum |
| `packet.blood`, `bits.blood` | What travels, field by field (part 3), and writing and reading bit by bit |
| `parcel.blood` | A whole world as bytes |
| `world.blood`, `pad.blood`, `cue.blood` | The three derives, and what they refuse (part 9) |
| `picture.blood` | The picture between two ticks, and every sound once (part 8) |
| `busy.blood` | Fetching, errands, the stand-in, and the goodbye of a program that ends (part 7) |
| `numbers.blood` | Waiting times and limits; the reasons are in 4.9 |
| `lines.blood`, `below.blood`, `keys.blood`, `shelf.blood` | What stands between the ways and the room: many lines to one peer, the service that a way fills in, who somebody is and sealed packets, and what is kept on a machine. Their text is `ways.md` |
| `lab/lab.blood`, `lab/scene.blood`, `lab/toy.blood` | Machines on a made-up network, one real machine among puppets, and the game that they play (11.2) |
| `lab/storm.blood`, `lab/referee.blood`, `lab/tale.blood` | A random match, who watches it, and how one that goes wrong is made small and told (11.3) |
| `lab/known.blood` | The known match (11.6) |
| `lab/measure.blood`, `lab/main.blood` | What `rooms still` and `rooms time` measure, and what each word of `rooms` does |

Beside `net`:

| Where | What |
|---|---|
| `tools/rooms` | The programs around `lab/main.blood`: `rooms.main`, and `rooms.page` for browsers |
| `tools/refused` | Every mistake that the compiler refuses, once, with its messages (9.6) |
| `agree` | The model (11.5) |
| `tools/accept` | `room.blood` and `agree.blood`: the checks and the planted bugs. `known.blood`, `refused.blood`: two checks that are programs |

## 12.2 Whose code it is

All of `net` was written for this repository and is under its licence; it holds no code of others. What it uses of Blood's own packages, and what the rest of the repository holds of others, stands with its notices in `THIRD_PARTY.md`.
