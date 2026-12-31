# The room: specification of the package `net`

For whoever builds `net`. Whoever writes a game reads only part 1.

The package holds the room, the core that plays ahead and goes back, and the change of the room from one machine to another. How packets get from one machine to the other is `ways.md`. The game is `game.md`. How one works here, and what proves what, is `checks.md`.

The package stands in the repository as `net/`, with a made-up network in `net/lab`. Where this text and the code differ in a name, a signature or the form of a packet, the code in `main` is right. Where they differ in a rule, this text is.

**Marks.** *measured*: somebody ran it, with the place where it is written. *read*: read in a source, with the place. *checked*: `blood check` accepts or refuses it. *reckoned*: arithmetic from measured numbers. *new*: not in the proven code; part 11 names the test. *assumed*: nobody knows yet; the list at the end of part 11 names the test.

F is the folder `from` in the working folder of the build, `C:/Users/Stephen/AppData/Local/blood-net/from`, as in `BUILDING.md` there: what is left of the trials. The *proven code* is `F/room-moves`, and `moves` is its report, `F/reports/room-moves.md`. `breaker` is somebody who tried to break that code: `F/reports/room-breaker.md`, and a name such as `p-deaf4` is a file in `F/room-breaker/out`. 11.4 says for each case that they found what answers it. `core` is the report of the first builder of the core, `reports/build-room-core-1.md` in the working folder, and the *review of the ground* is `reports/review-room-base.md` there. The *model* is the package `agree` (11.5).

Contents: 0 the service `Net` · 1 the interface · 2 states · 3 packets · 4 time · 5 coming, staying, going · 6 the change of the room · 7 a busy game · 8 picture and sound · 9 what a world is made of · 10 limits and costs · 11 tests, and what is new or assumed · 12 where everything comes from.

## Words

| Word | Meaning |
|---|---|
| tick | One sixtieth of a second of the game. World t is the world before tick t. |
| step | One sixtieth of a second on a machine's own clock. On Windows that clock also runs while the machine sleeps; in pages on phones, Macs and Linux it stands still. All waiting times are in steps. |
| room | The part that closes ticks: it decides what every seat did in a tick. It runs inside one of the machines of the match. |
| holder | The machine on which the room is now. |
| guest | Every other machine of the match. `Guests` is something else: who may come in without an invitation. |
| host | The player who opened the match. Only they decide about the door. They may be a guest, and a guest may hold the room. |
| seat, place | Seats are 0 to 7. Places are the seats and place 8 for a program without a player. |
| start | One start of one program. Another start is somebody new, because it has forgotten what it promised. |
| life | A number from 1 to 127 that tells the starts at one place apart. |
| number | The number under which a machine holds the room. Numbers only grow. A *term* is the number with its rule. |
| rule | The lives that have a say. *Enough* is more than half of them; the holder's word weighs half a word more. |
| history | The row of ticks that one room makes. When another machine takes over, a new history grows out of the old one. In the code it is `Term.line`. |
| closed | The room has decided the tick. |
| confirmed | A machine has the room's word for every tick before this one. |
| settled | Enough machines have every tick before this one. Nobody can take them back. |
| sum | 32 bits over the world written as bytes. |
| way, line | A way is Steam, a browser's lines, UDP. A line is one open connection over a way. |
| adrift | Nothing has come forward here for so long that the room must be gone: 24 steps. |
| stuck | Nothing has come forward for 60 steps, also for a holder that may close no more ticks. The player is told. |

# 0. The service `Net`

The seam to `ways.md`. The block at the end of this part stands in `net/ways.blood` and in part 1 of `ways.md` as well, to the letter. Neither side changes it alone.

- **Two threads may call it at once** (`shareable`), because the stand-in of part 7 fetches and sends while the game is busy. So every layer below has to be Portable and Shareable. One with a plain `Cell` is refused with `worker_violation` (checked).
- **A `Peer` is one start of one program over all ways together.** Everything goes out on every open line, so the ways must know which lines end at the same program. The room counts promises by it.
- **`Who.start`** tells a program that was started again from the one before. After `shut` the next `who(.None).start` is another number: a room that is closed and opened again in the same program has forgotten its promises too.
- **`Who.ids`** holds all that is proven, so whoever came by Steam yesterday and by link today finds their seat. `owner` is for bans of borrowed copies.
- **Every machine of a match puts up the same sign**, but for `host`, which whoever holds the room leaves empty, and for `name` in the match of a program without a player: there each gives its own. So a link stays good as long as one machine of the match is there, and leads to any of them.
- **A wish has a function of its own**, because behind a flood of packets it would wait.

What no signature shows. The room relies on all of it:

1. **Lines between all.** The ways connect every two machines of a match by themselves, from `Sign.seated`, as early as they can: Steam needs seconds before its relay is warm (read, `steam-map.md`). A newcomer gets a line to each of them, first to the one in `Sign.host`, because only the holder answers a knock, and a link may lead to any machine of the match. They keep those lines open although two guests speak to each other only twice a second.
2. **`Came` comes first.** Before the first packet of a peer, and from then on `who` knows their `start`. Once a second the room asks `who` again about everybody, because a way may learn a second id, a name, an owner or a place later.
3. **A line that carries only one way is no line.** The way finds that out with its own greeting. The room survives such a line, but it cannot always go on through one (part 6).
4. **Nothing arrives damaged.** Steam, WebRTC and TLS see to it. Plain UDP needs its own check, because its 16-bit sum is weak and may be missing. When 5 of 100 player packets were spoiled, 11 of 100 matches did not get whole again (measured, breaker, `p-dirt0`).
5. **`send` never waits** for more bytes to fill a packet, and never queues behind a full line: it returns `false`.
6. **`next` is the pulse.** The game or its stand-in calls it at least every 16 ms (assumed for Windows), a page at every beat. A way may do its own work in there.
7. **The ways decide who may come in**, by the sign. Whoever is in `seated` always may. The room decides who gets a seat.
8. **`Left(peer, .Goodbye)` only when that program said so.** A dead line is `Lost`, and after a minute of silence `Left(peer, .Silent)`. Only for `Goodbye` the room frees the chair (6.6). Whoever comes back after `Silent` has another `Peer` and the same `start`, and is the same member (5.3).
9. **`dial` closes nothing.** The lines of the present match stand until the room calls `part` for each, because the old match runs on until the new one is here. Then a match that is full costs the player nothing, and whoever holds a room can still give it away. The room puts up no sign between `dial` and the moment when it is in or refused; then the new match's, or its old one again, and that `open` ends the `dial`. Whoever dials the place where they are already hears `Refused(NoAnswer)` at once. A real silence takes the ways 2 s at least. So a `NoAnswer` in the first 60 steps means "you are there already", and nothing is said. It ends the join at once if nobody with a line speaks with the number of another match (5.1). Else that is decided after 120 steps: by then `who` says of everybody whether they are `there`, and if nobody else is, nothing is said either (new).
10. **`part(peer, .Goodbye)` is how the ways learn that this machine has left a match**, and with it a lobby. The room calls it after its last words (6.6), for everybody of that match who has no chair in the new one.
11. **Late packets** of a line that was closed, or of an earlier start, are dropped by the way.
12. **Two tabs of one browser** are two people when the page asks for it. Otherwise nobody can try the game alone.
13. **Whoever starts their game again reaches everybody of their old match** whom they can reach at all, as soon as the lines are up. Part 6.8 relies on it.
14. **The search for any match** (`Sign.seek`) gives what it finds to `wish()`, never the same place twice while it is being tried, and of two lonely players only one moves.
15. The room fills `Sign.name` with the host's name and leaves `Sign.words` empty. If the friends list is to say "Round 3 of 5", the game needs a call for it. There is none now.

**The service.** `enum Why` with its sentences is in `ways.md`, part 1.

```blood
/// No packet of a room is larger. Every way carries this much in one piece, with all that it wraps around it.
pub const PACKET: u64 = 1_100

/// One start of a game on some machine. Compare it and hand it back, nothing else. No number is ever given twice.
@derive(Copy, Eq, Show)
pub struct Peer { pub id: u64 }

/// Who somebody is, by the word of the ways and never of a packet.
pub struct Who {
    /// The number of this start of their program. Another start is another number, also on the same PC. The upper 32 bits come from the
    /// player's key, which one running program has at a time: whoever comes back with the same ones has started the game again on the
    /// same PC, and what ran there before is gone for good (new).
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

# 1. The interface

This part is for whoever writes a game. The rest of the document is not needed for that.

Everybody in a match runs the same world. Only what the players hold down travels. Each machine runs the same rules on the same presses, 60 ticks a second, and gets the same world to the last bit. A player is always in a room. A game for one is a room with one player, so there is one loop for playing alone, for having guests and for being one.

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

This is a whole game for one, and with ways to other players it is the same game for several (checked). A game may paint with something else than `screen`; the room does not know it. A game writes three types and one function:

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

Why: the rules are the only thing that the library cannot know. They get everything as arguments, so that Blood itself refuses a clock, a file or the network in them. `seats` is the same list on every machine, and a player who is not there is told apart from one who touches nothing. `cues` is a list and not a function to call, because a tick runs several times and only the room knows which cue is a new one.

```blood
/// One place at the table, as the rules see it in one tick: `Empty`, nobody's; `Away`, its player's line has been down,
/// or their game busy, for a second, and the seat stays theirs; or `Here`, with what they hold down: anything that the type can hold, also from somebody
/// whose game was tampered with. Between two owners a seat is `Empty` for at least one tick.
@derive(Copy, Eq, Show)
pub enum Seat<P> { Empty, Away, Here(P) }
```

Why: a match goes on when somebody loses their line. The rules decide what that means for their figure: `Away` can slide on, `Empty` takes it off the ice.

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

Why: the room saves a world 60 times a second, compares it with the others, sends it to newcomers and draws it between two ticks. The derive writes all of that. `Mark` closes a trap that no test of the network can see: a change to a copy is lost on every machine alike (part 9).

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

Why: the derives refuse what would go wrong on the way, in words that say what to do instead.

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

Why `play`: one call does all that is easy to forget: the goodbye at the end, and the second thread for a busy game. `Setup` holds what cannot change later. There is no setting for ticks a second, for how far players play ahead or for the size of a packet: a game cannot choose them better, and two games with different ones could not meet.

```blood
/// A room for one, for a program that is called once per picture instead of having a loop: a page in a browser. Everywhere
/// else use `play`, which also stands in for a busy game.
pub fn open‹A›(move world: W, setup: Setup = Setup {}) -> Room<W, P, C> needs { Net }

/// Says goodbye and gives the room up. A page calls it when it is being closed. `play` does it by itself.
pub fn Room.close<W: World + std.Portable + std.Storable, P: Pad + Copy + Default + std.Portable + std.Storable, C: Copy + std.Portable + std.Storable>(move r: Room<W, P, C>) needs { Net }
```

Why: a page has no loop of its own. The browser calls it.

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

Why `step`: it is the only thing that a game must do. It may be called at any pace; the room runs 60 ticks a second by its own clock. Why three ways to look: a picture may be corrected, a sound cannot be taken back, and a score must not be wrong. Each has its own answer, and none of them needs a second thought from the author.

`Room` is `linear`: Blood refuses a program that forgets `close` after `open`.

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

Why: names and "is their line down" belong on the screen and not into the world. `status` is one value, so that a game shows one line of text and has shown everything. The states are in part 2. `trouble` is for the author alone.

## 1.6 Other people

```blood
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

/// Who may come in from now on: `Nobody`, `Invited`, `Friends` or `Everybody`. A match begins with `Nobody`, and with `Invited`
/// in a page that was loaded anew while its player waited for others. It opens for those who were `Invited` by itself if its
/// player has opened a link and nobody is there: then they wait there. Whoever has a seat always finds back to it. Only the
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
/// nobody comes along, also while the line is down. During a search, or on the way to another match, it ends only that, and
/// this player stays where they are.
pub fn Room.leave‹B›(mut r: Room<W, P, C>) needs { Net }
/// "Play on without them", while the status is `Retrying`: the same world goes on here, whoever is cut off as well comes along
/// by themselves, and those who are missing keep their seats. At any other time it does nothing, so a press that comes a moment
/// after the line is back does no harm.
pub fn Room.play_on‹B›(mut r: Room<W, P, C>) needs { Net }
/// Sends whoever has this seat out of the match and frees it. They may come back. Only the `host` of the match can do that; for
/// others, and for their own seat, nothing happens.
pub fn Room.kick‹B›(mut r: Room<W, P, C>, seat: u64) needs { Net }
/// Like `kick`, and they cannot come back into this match. Keep the `Player.id` to know them again in the next one.
pub fn Room.ban‹B›(mut r: Room<W, P, C>, seat: u64) needs { Net }
```

Why each: `admit` is the door. `invite` asks somebody in. `seek` is quick match. `join` goes to a place that was typed or clicked. `kick` and `ban` are for the host.

"Leave the match" and "Play on without them" are two entries of a menu and two functions. No room plays on by itself as long as the others might still be playing (part 6.8). So a game has to offer `play_on` while `status()` is `Retrying`, or its players stand on the ice until the line is back.

None of them fails or waits. What comes of it is in `status`. The ways never carry a wish against the player's will: an accepted invitation, "Join Game" and an opened link are the player's own acts, and the empty wish opens only a door that this player had opened before their page was loaded anew, or the one at the place of a link that they have opened, when nobody is there. Whoever shuts their door has it shut.

## 1.7 Lists for a menu

```blood
/// The ways in, one line each for the screen: "Steam", how it stands ("Steam is not running"), and a link if it has one.
pub fn Room.doors<W, P, C>(_r: Room<W, P, C>) -> Vec<Door> needs { Net }
/// Friends who are online, for a game that draws its own list instead of the window of `invite`.
pub fn Room.friends<W, P, C>(_r: Room<W, P, C>) -> Vec<Friend> needs { Net }
/// Matches that let everybody in, for a list on the screen. The first call begins the search and gives nothing: ask in every
/// picture while the list is on the screen.
pub fn Room.matches<W, P, C>(_r: Room<W, P, C>) -> Vec<Found> needs { Net }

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
```

Why: Steam brings its own window for friends, a browser does not, and a game may want its own list. A game that shows none of these still works with invitations and links.

## 1.8 Three programs

They are built and tested, so they stand in the repository and not here once more: in a window `games/stars` with `games/stars_pc` (`docs/first-game.md`), in a page `games/stars_page/exports.blood` (`docs/going-on.md`), on a server, without a player of its own, `floe/house` (`ways.md`, part 7). One world, one tick, one `frame`; only what stands under `provide` is another. A page has no loop: `page/page.js` calls it (7.3).

## 1.9 What surprises in a tick

1. **Walk through a list by number.** `for a in w.animals` is refused, because it would copy marked things. `for i in 0..w.animals.len() { ... w.animals[i].x ... }` reads, `for a in mut w.animals { a.x += 1.0 }` changes (checked).
2. **No clock.** Count ticks: 60 are a second. Keep `rng: std.rand.Rng` in the world and draw from it.
3. **No `Map` in a world.** Keep a list, and let things name each other by their number in it.
4. **A number below zero in a `u32`, or an index beyond the end, ends the program**, and because all machines run the same tick, it ends everybody's. Use `saturating_sub` and `min`.
5. **What a pad holds is anything that its type can hold.** Somebody can tamper with their game. A stick of two `i8` can say (127, 127), which is longer than 1: cut it to length in the rules.
6. **`std.num.clamp` lets a not-a-number through.** For a fraction write `if x >= low && x <= high { x } else if x > high { high } else { low }`, or one bad number spoils everything that is computed with it, on all machines alike.
7. **A world can hold anything too.** Whoever holds the room may have a changed game and send a world with a right sum and wild numbers in it. So a tick begins by bringing every number into its bounds that something is added to, or that is used as an index: `World.tidy` in `floe/rules/tick.blood`. Without it one such number ends this player's program. The test "rules: no world and no press ends a tick" in `games/stars` throws random worlds at a tick; copy it.
8. **Between two people a seat is `Empty` for at least one tick.** That is the moment to clear away what belonged to whoever left. Otherwise the next one goes on with their points.
9. **Each rule needs its own small test.** All machines run the same rules, so no test of the network finds a wrong rule.

## 1.10 What is not there, and why

| Not there | Because |
|---|---|
| "Am I the host machine?" | It may change in the middle of a match, and nothing in a game depends on it. `Player.host` tells who opened the match |
| Events for "somebody came" and "somebody left" | The rules see it in `seats`, and can put it into `cues` |
| Messages and chat | Nothing in the game needs them (decision 29). What belongs to the match belongs into the pad |
| Changing the number of seats | `Setup.seats` is the size of the match. A smaller one is a rule of the game |
| Round trip times | `trouble` tells the author when a match falls behind. Players see `Player.here` |
| Secrets | Every machine knows the whole world (`DECISIONS.md`, "What it is for") |

# 2. States

## 2.1 What the player reads

`status()` is the first line of this table that fits.

| Status | When | Sentence |
|---|---|---|
| `Out(why)` | For 300 steps after a match refused this player or sent them out. Ends earlier when they call `admit`, `invite`, `seek`, `join` or `leave`, or when somebody sits down here. Not for a refusal while a search is on | `why.told()` |
| `Seeking` | `seek` was called and nobody else has a seat, also while the room is on its way to a match that was found | Looking for other players ... |
| `Joining` | A `join` is under way: knocking, or taking the list and the world. Not while a machine knocks at its own match by itself (3.3) | On the way to the other match ... |
| `Retrying` | Somebody else has a seat or a say, or another machine holds the room, and nothing has come forward here for 60 steps | The line is down. Trying to get back in ... |
| `Joined` | Somebody else has a seat, or another machine holds the room | You are in the match. |
| `Open` | This machine holds the room, nobody else has a seat, the door is not `Nobody`, and at least one way in is `open` (the room asks `Net.doors()` once a second, together with `who`) | Others can come in. |
| `Alone` | Otherwise | You are playing alone. |

"Another machine holds the room" is for a player who is alone on a server without a player: nobody else has a seat there, but they are a guest, and have to read when that server falls silent.

"Come forward" means: for a guest a tick is newly confirmed, or a piece of the room's world has come that was missing; for the holder a tick is newly settled. A room that begins or is given up brings no tick, so that alone is no sign of life (new). A guest whose line is down does not make the holder `Retrying`: `Player.here` of that seat becomes false. `Retrying` is the moment for a game to offer "Play on without them", which is `play_on` (6.8).

## 2.2 The states of a machine

| State | What it is | What it does in every step |
|---|---|---|
| ROOM | Holds the room | Closes a tick, says it to every guest, takes what they say |
| HELD | Holds the room, but has used up its lease (part 4.5) | Closes nothing. Its own player runs ahead like a guest, at most 60 ticks. Goes on speaking |
| GUEST | Has a seat and hears the room | Runs ahead of the room's word, sends what its player holds down |
| ADRIFT | Nothing came forward for 24 steps | Runs ahead until 60 ticks beyond the last word, then its world stands still. Speaks to everybody. Looks for a new holder. After 60 steps it is *stuck* and says so |
| WAITING | Said yes to a number that has not begun here | Like ADRIFT, and is patient (part 4.6) |
| WRONG | A guest whose sum was not the room's | Plays on, asks for the room's world |
| KNOCKING | Wants into another match | Knocks every 20 steps. The match it is in goes on beside that |
| LOADING | Has a chair and the list there, not yet the world | Asks for pieces. The match it was in goes on beside that |
| PARTING | Has left a match | Repeats its last words, at most 30 steps. Beside any other state |
| BUSY | The game has not called `step` for 50 ms | The stand-in does all of the above, without new presses (part 7) |
| ASLEEP | The program does not run at all | Nothing |

KNOCKING, LOADING and PARTING lie beside the state in the present match; BUSY lies over all of them. So a player who follows an invitation keeps playing until the new world is there.

A match for one is ROOM with one seat taken. It closes a tick with the player's own presses at the moment the tick is due, so nothing is ever guessed or corrected in it.

## 2.3 Every way from one to another

| From | What triggers it | To | What the player sees |
|---|---|---|---|
| start | `play`, `open` | ROOM; the first step puts up a sign, also at a closed door: by it the ways know which game this is and who sits here, for the list of open matches and the way back after a crash | "You are playing alone." |
| ROOM, alone | `admit`, `invite` | ROOM; the sign goes up | "Others can come in." as soon as a way in is open |
| ROOM, alone | `wish()` gives "": the page was loaded anew while its door was open, or its player has opened a link and nobody is there | ROOM; the sign goes up, as after `invite` | the same, and first what stands there already, such as "Nobody answered." |
| ROOM, alone | `seek` | ROOM; the sign says `Everybody` and `seek` | "Looking for other players ..." |
| ROOM, alone and seeking | `wish()` gives the place of a match that a way has found | KNOCKING beside it | the same. If that match refuses, the search goes on and nothing is said (5.9) |
| ROOM | A knock that passes part 5.1 | ROOM; the knocker has a chair | The name appears, `here` is false |
| ROOM | The first press of a newcomer is in time | ROOM; asks everybody again under a new number with them in the rule | `here` is true, the seat is `Here` |
| any | `join(place)`; or what the ways' `wish()` gives: an accepted invitation, "Join Game", an opened link. Whoever still waits to leave (6.6) has left first (new): else they would knock at the match that they want to be out of | KNOCKING beside it | "On the way to the other match ..." |
| KNOCKING, LOADING, seeking | `leave` | back: only the way there, or the search, has ended | what it was before |
| ROOM, alone, with an open door | `leave` | ROOM; the door is `Nobody` | "You are playing alone." |
| KNOCKING | `dial` gave `false` | back | `Out(NoSuchRoom)` |
| KNOCKING | `Refused(why)` of the way, or `NO` of the holder | back | `Out(why)`. Nothing if it is the `NoAnswer` for a place where they are already (part 0, point 9), if the other one has sat down here meanwhile (5.1), or if the machine knocks at its own match by itself (3.3) |
| KNOCKING | 30 knocks at each who came, no answer; or nobody came and nothing was refused for 2,400 steps | back | `Out(NoAnswer)` |
| KNOCKING | The list is complete and has this start with this visit in it | LOADING | the same |
| LOADING | The world is complete and right | GUEST there, PARTING from the match before | The new world, at once. "You are in the match." |
| LOADING | Nothing from that match for 120 steps | KNOCKING | the same |
| GUEST | Nothing came forward for 24 steps | ADRIFT | Nothing. After 60 steps "The line is down ..." |
| ADRIFT, WAITING | A word that it takes brings a new tick | GUEST | Nothing, or a correction that fades in a fifth of a second |
| ADRIFT | It hears enough others who are adrift too, and `pick` finds somebody (part 6.5) | WAITING; it has named them and said yes | Nothing |
| ADRIFT, GUEST | It hears a higher number from somebody it may say yes to (part 6.3) | WAITING | Nothing |
| WAITING, for itself | Enough yes, and nobody among them knows more | ROOM | Nothing |
| WAITING | Its patience is over | WAITING or ADRIFT; names again | The same as before |
| ROOM | The lease is used up | HELD | Nothing. After 60 steps "The line is down ..." |
| HELD | Enough guests have the ticks after all | ROOM | A correction at most |
| ROOM, HELD | A word of a newer number, or it hears a newer number while it is adrift | GUEST or WAITING | At most 64 ticks change under its feet, faded |
| ROOM, not alone | `Hidden(true)` and somebody better is there; or a better home was steady for 300 steps | WAITING, then GUEST: it names them and stays in the match | Nothing |
| ROOM, not alone | `leave`, the game returns, the page closes | PARTING; it names an heir and gives them its word (part 6.6) | It is alone. The others notice nothing |
| GUEST | `leave`, the game returns, the page closes | PARTING; its word goes to the holder, or to somebody who is still heard (6.6). If the program runs on: ROOM of a new match, alone | "You are playing alone." |
| GUEST | The sum of its world differs | WRONG | Nothing |
| WRONG | The room's world for that tick has come | GUEST | A correction that fades |
| WRONG | Again within 60 ticks after a fresh world, or the fourth time in 36,000 ticks | PARTING; ROOM of a new match, alone | `Out(Differs)`, and `trouble` keeps the field |
| GUEST, ADRIFT, WAITING | `NO` with `Removed`, `Banned` or `Elsewhere` from a machine that counts (3.3), or while stuck a newer list that says so (3.3, new) or `Left` of `Peer { id: 0 }` with one of them: somebody on the list to whom no line stands does not let this player in | PARTING; ROOM of a new match, alone | `Out(why)` |
| GUEST, ADRIFT, WAITING | Its match goes on without a chair for it, or with a holder that its list does not know (3.3) | It knocks there by itself | After 60 steps "The line is down ...", then "You are in the match." |
| ADRIFT, WAITING, HELD, stuck or not | `leave`, the game returns, the page closes | PARTING; its word goes to somebody who is still heard (6.6). If the program runs on: ROOM of a new match, alone, that came out of none, so nobody follows | "You are playing alone." |
| stuck | `play_on`, "Play on without them" | PARTING; ROOM of a new match with the same world and the same chairs. Whoever is stuck too and hears of it follows (6.8) | "You are in the match.", the missing with `here` false |
| any, not stuck | `play_on` | The same | Nothing |
| ADRIFT, WAITING, HELD, stuck | Somebody who has a chair started their game again and has knocked here for 60 steps, and without their old word the match can never go on (6.8) | The same, by itself | The same; whoever knocked is back in their seat |
| ADRIFT, WAITING, HELD, stuck | The program without a player that had a chair here started again and speaks of another match, and without its old word this one can never go on (6.8, new) | KNOCKING there | After 60 steps "The line is down ...", then "You are in the match." |
| ADRIFT, WAITING, HELD, stuck | The list of a match that came out of its own | KNOCKING there | "On the way ...", then "You are in the match." |
| ADRIFT, WAITING, HELD, stuck | Nothing of all this | The same. Nothing ever ends it but a line that comes back, `play_on` or `leave` | "The line is down ..." until the player decides |
| BUSY | The game calls `step` | the state below it | The present, without a jump in time |
| ASLEEP | The program runs again | The state from before. What waited in the queue is taken in and is no sign that all is well: it is adrift until something new comes (part 5.4) | "The line is down ..." for a moment |
| Any, in a program without a player | The last seat is empty, or nobody with a seat was heard for 600 steps and somebody has asked to come in for 360, or nobody was heard for 18,000 (6.8, new), or anything above that ends in a match for one (new) | ROOM of a new match with the first world, an empty list and the door that this program itself asked for last | nobody is there |

# 3. Packets

Code: `net/packet.blood`, `net/parcel.blood`, `net/list.blood`, `net/term.blood`, `net/bits.blood` (checked). The sizes in the headings include the head.

## 3.1 Rules for every packet

- A packet has at most 1,100 bytes. Fields are packed bit by bit, the lowest bit first. Bits left over in the last byte are 0.
- **Who speaks is not in the packet.** The way says it: `who(peer)`. The list of players turns it into a place and a life. A `start` alone proves nothing, because everybody who greets hears it. The machine of a chair is the peer that has the chair's `start` **and** has proven one of the chair's ids. Only while no such peer has a line it is the first one with that `start` that has not proven another id of the same kind (`steam:`, `key:`). Everybody else with that `start` is a stranger, and their knock gets no answer (new). A `Peer` keeps the `start` with which it came, whatever `who` says of it later.
- **A `PLAYER` says its life as well** (new). A machine whose list is old still knows the stay before at that place, by the same start or the same id, and gave that one the yes of whoever sits there now: two matches out of one *(measured: M4 in storm-found.md)*. With another life than the one that I know there, a `PLAYER` is from nobody, only last words may still count (6.6, point 4). The holder sends its list to whoever says another life, at most every 20 steps and not after last words: they see that they have no chair there, and come anew (3.3). It does so also when they say `listed: true` (new). They may hear no word that counts for them, and then they do not know that they miss anything. Whoever is still on the way there sees it too (new): the list comes from the room, under a later number than the list with their chair, and in it they are not there on this visit. The room that gave them that chair is gone. They knock again with the next visit. Without this somebody who had come back in the last steps of a room waited for good for a world: the next room knew them from their stay before, so its words kept coming and it never said `STRANGER` *(measured: random matches, seed 77870)*.
- **Read everything first, then take it.** A packet that is too short or longer than 1,100 bytes, has 8 or more bits left over or one of them set, or has an impossible value in any field is dropped whole and changes nothing, not even "heard". The readers in `packet.blood` see to all of this themselves, also to the length of a piece (3.7).
- No number from a packet is used as an index, a length or a shift before it was checked. `Bits.put` cuts off what does not fit.
- At most 256 packets are fetched in one step; the rest waits for the next one. Of the room's words that wait, the newest is taken first (new): it has everything that the older ones have, and those are then late and drop out at once. Any order is safe, because the network may bring them in any order.
- Answers to strangers (`NO`, `STRANGER`, the list) go out at most once in 20 steps for each peer.

What this protects: no packet ends a program, makes memory grow, gives away a seat, or lets somebody be somebody else. What it does not protect: a member with a tampered program can spoil the match for all, with huge numbers, wrong acknowledgements, a false `speaks`, last words that nobody said (3.8), or a room that closes ticks too fast. Among friends that is accepted; `kick` and a new match are the answer. A guest who has no line to the real machine of a chair at all can be fooled by one that copies its `start`. One thing the game itself has to do: a holder with a tampered program can send a world with a right sum and any numbers in it, and a sum that does not fit into its type ends a Blood program. So a tick begins by bringing the world's numbers into their bounds (1.9). In the trial, where the world ran before its sum was looked at, a single wrong byte ended the program in 1 of 395 matches (measured, breaker).

## 3.2 The head: 48 bits, in front of every packet

| Field | Bits | Meaning | Impossible or not mine | Late, repeated | A lie |
|---|---|---|---|---|---|
| format | 8 | 1. The first two bytes keep their meaning in every later format | Another format: a `NO` is understood all the same; to anything else the answer is `NO` with `NewerGame` if theirs is the higher number, `OlderGame` if it is the lower one | - | It keeps only the liar out |
| kind | 3 | 0 `KNOCK`, 1 `NO`, 2 `PLAYER`, 3 `ROOM`, 4 `PIECE`, 5 `STRANGER`, 6 `PASSED` | 7: dropped | - | - |
| why | 5 | `Why.number` in a `NO`, else 0 | A number that is not known is `Goodbye` | - | See 3.3 |
| game | 32 | The number of the match: `mixed(start, how many matches this start has opened)`, lowest 32 bits, 1 instead of 0. 0 only in a knock at a match whose number is not known | Not the number of my match: dropped. Exceptions: a `KNOCK` with 0; whatever comes from the peer I knock at; whatever comes from the match I have just left, until its heir has answered; a `PLAYER`, if I hold a room (3.3); and while I am stuck a `STRANGER` from the machine that my term or `agreed` names, and the list of a match that came out of mine or out of the same one as mine (6.8) | An old match cannot disturb a new one | - |

## 3.3 Who may say what

| Kind | From a member | From somebody else |
|---|---|---|
| `KNOCK` | Their list did not arrive: the holder sends it again | The holder goes through part 5.1. Everybody else ignores it |
| `NO` | `Removed`, `Banned`, `Elsewhere`: from the machine that my term or `agreed` names; while I am stuck, from anybody in this match, also if my list does not have them (new). `Goodbye`, "I have your word": from my heir, and nothing else ends my last words (new). Whoever has sent me out says so more than once, and the next of those packets may be here before I have said anything *(measured: random matches, seed 494961)*. Any other reason is ignored | From somebody at whom I knock and who is `there` (5.1): `Out(why)` |
| `PLAYER` | Taken, if it says the life that I know there (3.1) | The holder answers `STRANGER`, also when the packet carries the number of another match; but `NO` `Elsewhere` if one of their ids sits here under another `start`. While it says its last words to them it says neither (new): they may stand still for want of that word, and whoever goes after it as somebody new hears it as nobody *(measured: random matches, seed 11796: an old packet of theirs from the match before)*. A guest answers too, see below. Everybody else ignores it |
| `ROOM`, `PIECE` of a world | Only from the machine that is named in `num`. One exception: while I hold no room and wait to begin one, somebody who said yes to my number may send me the ticks I lack, under an older number that I still take | Ignored, but see below |
| `PIECE` of a list | From the holder. The list that a holder who is gone named last: from whoever has it | From somebody at whom I knock and who is `there` (5.1), and see below |
| `PASSED`, somebody else's last words | Like the same packet from whoever said them, but it is no sign of life of theirs (6.6, point 2) | Ignored |
| `STRANGER` | From the machine that my term or `agreed` names: I knock there. While I am stuck from anybody in this match, see below, but not from somebody who has said yes to a number of mine in the last 8 steps (new) | From a machine of the match whose list I have on my way: I knock there anew. Else ignored, but see below |

A late `NO` with `Full` does nothing to somebody who has a seat by now, because a member believes only the three reasons above.

**Whoever is out hears it from the guests as well** (new). They may have been banned or sent out, or play at another PC by now, and never heard it; and whoever holds the room by now may have come after that, so that they would not believe them. So a guest answers with the same reason, `Banned`, `Removed` or `Elsewhere`, at most once in 30 steps, when somebody without a chair speaks as a member of this match and says that they are adrift. Only a guest that has the present list and is not adrift itself does so. When nobody holds the room, everybody does it who knew them with this very life until a newer list came (new): nobody else will tell them, and the others may need their word, which they give away when they hear it (random matches, seed 3752: their player had sat down at another PC, the holder crashed in the same moment, and the three who were left stood still until somebody pressed). With another life they may have come after that list. When nobody holds the room it is `Elsewhere` also when that other PC has left again (new): nobody can give the chair back, and the others need the word *(measured: random matches, seed 96186)*. The one who is stuck believes it from anybody in this match, as the table says: after a long sleep everybody they knew may have gone, and whoever is there now came later. From the list of an old room they would not even know the holder (random matches, seeds 9856, 13459, 13758, 16076, 17961).

**Whoever does not hear the guest gets its list instead** (new). The two may never have known each other: the guest came when the other one was out already, and then the room went away. If that one read only the reason, it would give its word to somebody who is gone too, and the guest may need just this word. So when both stand in the same number, and the guest has the newest list and knows in which history it was made, it sends the list, whether it is adrift or not and whether it has known them or not. Under one number only its room changes the list. So whoever is stuck and has no chair in one that has changed more often than theirs is out for certain, and so is whoever has only a list from another history. If it also says why, because they are banned or were sent out, or because another machine of theirs has had the chair after them, they read that, and their last words are for whoever sent the list, under the place and the life that it says (6.6). Without this one press was needed: the only one who could still give a word did not know that they were out, and the only one who could take it did not know them *(measured: random matches, seeds 49199 and 70569)*.

**And so does whoever stands in an older number and has a word that is needed here** (new). The match may have gone on into a newer number while its old room, which hears none of the others, still runs. That one gives somebody a chair, and when it leaves it gives them its word, because they are the only one whom it hears. No list of the newer number has that chair. If the newer room crashes before one tick of it is settled, those who are left need the word, and nobody can tell them who has it: only a room says `STRANGER`. So whoever is stuck, holds no room and has the newest list of its own history sends that list once in 20 steps to somebody without a chair in it who is adrift in an older number and says that they have a word that counts here. Their player must have a chair in it, or have had one and be neither sent out nor banned: nobody else would be believed (6.6, point 4). And whoever is stuck, has the word of somebody else and gets the list of a newer number than any of which they have heard, with no chair in it for them, is out. They give all their words to whoever sent the list (6.6) and come anew. Their player has asked for nothing and reads nothing of it. When 120 steps bring no answer they knock on, as long as anybody with a line speaks of that match: they are out of it for good, so nothing else would bring them back. If it does not let them in, their player reads why. Whoever has no such word stays where they are, because nobody waits for them. Without this three stood still for good, two who needed the word and the one who had it *(measured: random matches, seed 304446)*.

**And so does whoever has their chair by now under a later life, and stands in an older number** (new). The room that gave it to them is gone before they heard of it, and nobody else tells them: with another life they are nobody here (3.1). But they may be the only one who has heard the last words of somebody who came after all that they know. So whoever is stuck and has the newest list shows it to them in the same way, when they say no word of others at all. And whoever is stuck and gets the list of a newer number looks in it for those whose last words they keep (6.6, point 4). It says which place these had, and so they go on to whoever sent the list, once for each time that it comes. Without this two waited for good for the word of a third, and the one who had heard it did not know whose it was *(measured: random matches, seed 320815)*.

**When the others mean somebody whom my list does not know** (new): they came while I was cut off, and now they are to hold the room. My newest yes names their place and life. As long as that is so I speak to everybody with a line, also to those who are not on my list, and say `listed: false`. Who that is, and how often, stands in 4.2. Pieces of a list count then if they come under a number of that same owner, and if that list has both of us in it, each with place, life and start. But if they have a say in the number in which I stand, or had one in the one before, they were there when it began, and if they are not on the last list of which its room spoke they are out by now (new): then my list is as good as before. This does not hold for a list of another history, nor once anybody stands in a newer number than mine: a room there may have gone on with an older list, and by that they have their chair again (5.8). Without it nobody told them any more that they were out, and with which list, because everybody had said yes to their number and took their own list for old. So their words never came to those who had the ticks *(measured: random matches, seed 295282)*.

**When the holder is gone and I never got its last list** (new): its newest words name the mark of that list. The mark proves it, so I take it from anybody who has it, also from somebody whom my own list does not know: they came with that change. The number under which they send it does not matter (new): I may have gone over into that room's number, and they never did *(random matches, seed 19487)*. As long as I am adrift and miss it I speak to everybody with a line and say `listed: false`. Whoever is adrift too and has it sends it to each who says so, and to each who stands in an older number than theirs, because those may not know that they miss anything; to each at most once in 20 steps. A list under a number of which I have heard no word at all counts once I am stuck. So does one under the newest number that I know, if it has changed more often than mine (new): under one number only its room changes the list, one change after the other. Without that two could stand in the same number for good, and the one with the older list did not know who the other one was. For the same reason whoever is stuck sends their list to everybody whom they hear and who does not hear them *(measured: random matches, seeds 11249, 14897, 19129)*. A list of the room in whose number I stand, if it has changed more often than mine, counts also when I have heard of a newer room since (new), as long as mine is right here: I still stand in this one. The newer room had gone on with the list from before and was gone itself. The only one who had every tick had come with the change that it lacked, and the two others never learnt who that was. All three stood still for good *(measured: random matches, seed 744221)*. And while I am stuck and lack the newest list myself, I send the one that I have to everybody who says that they lack it too (new): nobody may have the last one any more, and theirs may be older still. One had been given the word of somebody who had sat down after their list was made, and so did not know whose it was. The other one had that player on their list, and both only said that they lacked the last change. They stood still for good *(measured: random matches, seed 711275)*. Whoever has a list that came under a newer number than another one keeps it, and of two under that number takes the one that has changed more often. Only what the room of a number sends itself, and the list that its newest word named, counts all the same. And to everybody who is adrift and has not said yes within half a second to the number that they themselves have said yes to (new): whoever knows them does that at once (6.3, rule 3), so it is somebody else whom those hear at their place. That happens when a player has sat down at another PC and the one before is still there: one half knew only the old one, the other only the new one, and nobody could go on *(measured: random matches, seed 2879)*. In every case the sender and I must both have a chair in it, I with my place, life and start. If it belongs to a newer number of somebody else than whoever held mine, I count nobody until I stand there (5.8). But the list that the newest word of my own number named is mine, wherever the one stands by now who hands it on (new): the mark says so. Without this I counted nobody although I had the right list, and forgot a word that the others lacked when I went over *(measured: random matches, seeds 61054 and 98012)*.

**When nobody has that last list any more** (new): its room is gone, and the only one who had it has crashed. Then the newest that somebody has is the best that there is. So a list that has changed more often than mine will do although I have heard of a later one, also under an older number of the newest room that I know, because that has asked everybody again since *(measured: random matches, seed 399862: the only two who were left were enough, but one had slept while the other one came, had heard of the room's next number in its last packet, and refused the only list there was)*. It is the same when I stand in that newer number myself, if both are of one line (new): whoever slept may wake up with the world and the last words of a room, and without one word that names its list *(measured: random matches, seed 494350: one of the two who were left had the word that the other one needed, knew them only as a stranger, and dropped the right list 40 times)*. And while mine is from another history, so that I may count nobody (5.8), any list of the number in which I stand will do, if mine did not come under that very number (new): then it would only be an older one. So will any other list of the room in whose number I stand, back to the first number of its line, and also when I have heard of a newer number than mine: only as long as I hear somebody who stands in that newer one, its list says more *(measured: random matches, seed 415167: five had taken the list of a newer room, whose holder left before anybody had come over, and the only one who still had the list of the number in which they stood handed it on for nothing; and seed 492764, where the list came under the number from before that room had asked everybody again)*. Whoever is stuck hands theirs on although they know of a later one, but only if they know themselves in which history it was made: to whoever does not hear them, and to whoever says `fit` 0, because those may know nobody. If they have the same one, they learn by it that it counts where they stand, or in an older number of the same room. So whoever says `fit` 0 gets it also from somebody who knows of no later one (new): they may have this very list from a newer room, which had gone on with it and is gone, and say that they lack nothing *(measured: random matches, seed 538915: a room had put somebody out and was gone; the machine that had held it took the list of the next room, which had never heard of that, and counted nobody any more; the other two had that list from the time before, and nobody told it so, although it was the only one who had all the ticks)*. Without the first of these rules one of two had all the ticks and no list that counted, the other one had it and lacked the ticks, and nobody could be named *(measured: random matches, seeds 12171 and 10958)*.

**While I am stuck** (6.8, new) nobody whom I know may be left to name that holder. So whoever has a line to me and speaks with my match's number shows me where it is, by a `ROOM`, a `PIECE` of a list or a `STRANGER`. I knock there.

- A `ROOM` of my own number, or of an owner who has a chair in my list, is not the room itself when it comes from somebody else with a chair here: they hand on ticks, and I take or leave them as always. I knock at nobody for it (new).
- After any other `ROOM` or list I knock with my present visit. The answer is the list (5.1, line 4). With my match's number, my start and my visit in it, it is mine from then on. My world, my place, my life and what I said yes to stay as they are, and nobody parts from anything. Until I stand in that room's number 5.8 holds: I count nobody and begin no room.
- After a `STRANGER`, from there or from the machine that my term or `agreed` names, my chair is gone. I knock with my next visit and come like anybody else, with a new life. I say goodbye to nobody.
- Whoever has just said yes to a number of mine knows me. A `STRANGER` of theirs is one that they sent before that, and it came late (new). Without this a machine that had held the room for 12 steps, and was stuck until enough of the others spoke, believed what somebody had said before they had its list. It gave its chair away, and heard nobody any more *(measured: random matches, seed 16932)*.
- While my player is on the way to another place nobody calls me back with a `STRANGER`. But if the ways have said that I am at that place already (part 0, point 9), it counts as always (new): that place is this very match. The line of a program that has crashed there stays open for a minute, says nothing, and keeps the search going for ten seconds *(measured: random matches, seed 253351: for so long the room told somebody in vain that they have no chair any more)*.
- A list counts also from the holder that I know, under a number of theirs that I may take no word of by rule 4 (new): I have said yes to their next number, and they began this one without me and gave me my chair once more. By their list I have another life, so I come anew. I would wait for good for a number that never comes *(random matches, seed 12414)*.
- The player has not asked for this. When it is refused no `Out` is shown, and it is tried again after 120 steps.

The price: whoever has a line to somebody who is stuck can draw them into a match of their own. Over plain UDP alone the two may have no line at all; then the player has to leave and join again.

## 3.4 `KNOCK`: 89 bits, 12 bytes

| Field | Bits | Meaning | What the holder does |
|---|---|---|---|
| shape | 32 | `World.shape`, `Pad.shape` and the number of seats mixed: the names, kinds and widths of all fields, also of those in the forms of an enum, and whether a number of a pad has a sign. How shapes and sums are computed belongs to format 1: whoever changes that gives `FORMAT` the next number | Another one: `NO` with `Differs`. A liar gets in and finds out by the sums (part 5.6) |
| house | 1 | A program without a player | It gets no chair, unless it comes back to its own (5.1) |
| visit | 8 | Which visit of this start it is: one more for each match that this program goes to | The same as at their chair: the list again. A later one: they left, forgot what they promised, and come anew (part 5.3), but only if nobody has sat down on that chair in the last 20 steps (new). An earlier one, or the one that has ended: a late knock, no answer; the same when somebody else has that chair by now (5.1, new). After 255 comes 0; later means 1 to 127 further on. A free chair forgets start and visit after 1,200 steps: no knock is that late, and whoever went to 128 other matches meanwhile would look earlier |

Without the visit a machine that left and came back at once would get its old life back, while somebody else still holds the word it gave away: one machine with two votes. And a knock that arrives late would give a chair to nobody (new; `steam-judge.md` met the second fault in its own version).

## 3.5 `PLAYER`: 145 bits and the pads

"Yes to `num`. I have every tick before `first` of term `state`. From `first` on this is what I press."

| Field | Bits | Meaning | Impossible | Late or repeated | A lie |
|---|---|---|---|---|---|
| life | 7 | The life of whoever says this, by its own list (new) | 0: dropped | Another one than I know at that place: 3.1 | It is nobody |
| num | 32 | The newest number it said yes to: count 21, life 7, place 4. 0: it has no world yet | Place above 8, life 0 or count above 2,097,000: dropped | Older than their last one by (num, state, first): only its presses and its `want` count. After 24 of these in a row: see below | Everybody asks once more. With the highest count of all no number is left: the match goes on as it is, but nobody can come in and the room cannot move any more |
| state | 1 or 33 | The term it stands in. One bit when it is `num` | Above `num`: dropped | as `num` | Ticks count as settled that are not |
| hears | 9 | One bit for each place: a packet of theirs came in the last 90 steps or, once it has been adrift for 24, in the last 8 | A bit for an empty chair is ignored | - | An attempt is lost |
| adrift | 1 | Nothing came forward for it | - | Counts for 8 steps, in one that is older than their last one not at all (`num`): otherwise somebody far away names a machine that has long been back with the room, and the room has to ask everybody again *(measured: random matches, seed 721276)* | No use alone: enough others must be adrift too |
| heir | 1 or 12 | It is gone; its word belongs to whoever lives this life at this place: 4 bits for the place, 7 for the life | Place above 8, life 0: dropped. A life that I do not know there: ignored | The same again and again. It counts from the second packet in a row on (6.6) | It gives away only its own word |
| speaks | 1 or 64 | Whose words it holds besides its own, 7 bits for each place. Of two lives of one place only one, first whoever has a say by its own rules (new). In last words also its own (6.6, point 4, new). Nobody's once it has gone over into another history without the list of that one (5.8) | Lives that have no say do not count | - | Few can look like enough. Not defended |
| less | 1 or 10 | Which of those words it has only lent, because their owners knew more than it does (6.6, point 4, new): one bit for each place. A single 0 if it is none | No bit at all after the 1, or one for a place that has nobody in `speaks`: dropped | - | As `speaks` |
| need | 64 for each bit in `less` | For each of these words, from the lowest place on: how much whoever gave it knew, as `rank(state, first)` (new) | A number that is none, or one above `num`: dropped | - | As `speaks` |
| fit | 2 | How well it can hold the room: 0 not at all, because it has no world of this match or misses one that somebody can still give it (6.5, point 2), or stands in another history without its list (5.8); 1 it may be stopped at any moment, or its world was wrong twice (5.6); 2 a page; 3 a program | - | - | A worse holder |
| listed | 1 | It has the list that the room spoke of last | - | - | It harms only itself |
| order | 1 or 14 | The host at the door: what 2, place 4, life 7 | what 3, a door above 3, a place above 8: dropped | Said until the list shows it. A life that is not there any more: nothing | Counts only from the host's place |
| want | 1 or 140 | It needs a world: `at` 32, and of the one that is coming `tick` 32, `below` 11, `have` 64 | A tick that is not there: the newest world. Bits for a pack that nobody sends: it begins anew | - | It costs the holder three pieces a step. The host can send them out |
| first | 32 | It has every tick before this one, and the pads begin here | In the present term beyond the last closed tick: the packet says only "heard". Under another number it may be anything, because it counts only up to `cut` (6.3, rule 6) | Smaller than before in the same term: late | Ticks count as settled that it does not have; after a crash they may be taken back |
| count | 6 | 0 to 63 pads | - | - | - |
| pads | each 1 bit, or 1 and its changes | What it holds down from tick `first` on, up to the last tick for which its player pressed something (7.2). Each as the change from the one before, the first from `Default` | A tick 128 or more ahead: ignored | A tick that is closed: nothing | Their own presses, any value: see 1.9 |
| idle | 1 or 7 | So many ticks more, 1 to 63, it has run without a press of its player, because its game is busy (7.2; new) | - | - | A room that catches up waits less for it (4.7) |

**One wrong packet must not count for ever** (new). A packet is measured by the highest (num, state, first) that its sender has said before, and whatever is below that looks late. So a single packet that says too much, spoiled or false, would make the room deaf to every true one after it: with 5 of 100 player packets spoiled, 11 of 100 matches never got whole again (measured, breaker, `p-dirt0`). Here 24 packets in a row that look late prove the opposite (`DOUBT`): the last of them counts and is the new measure. Only `heir` is never taken back. The agreement does not suffer from it, because all is as if the packets before had been lost.

A pad that changed has one bit for each of its fields and the whole field if that bit is 1. For `{ x: i8, y: i8, push: bool, choice: u32 }` that is 1 bit when nothing changed, 13 when one axis moved, 21 when both did.

## 3.6 `ROOM`: 192 bits and the rows

| Field | Bits | Meaning | Impossible | Late or repeated | A lie |
|---|---|---|---|---|---|
| num | 32 | The number the room speaks under | As above: dropped | Below what I still count (part 6.3): dropped | Only the machine it names is believed |
| term | 1 or 295 | The whole term: its number, line, from, cut, start with 32 bits each, two rules with 67. Only for somebody who does not stand in it yet | `Term.possible` says no, or its number is not `num`: dropped. Missing although I do not know the term: dropped | - | Not defended |
| list | 24 | Which list is right: how often it changed 8, the upper 16 bits of its sum | - | Another one than mine: I say `listed: false` until it has come | - |
| first | 32 | The rows begin with this tick | After my last confirmed tick, a hole: I cannot read the rows, and the rest counts like a word without rows that ends there (new). They may begin at a world that is still on its way (5.2). Otherwise the room starts at what I said I have, so the hole closes with my next packet | All rows older than what I have: dropped. A word that ends before the newest one of its number says nothing new about the list and the pace. But when for 24 steps even the newest that comes from the room in each of them does, they cannot all be late, and that one was spoiled (new): one with a hole can end anywhere *(measured: the test "hostile: no packet ends a machine ...", seed 12)* | - |
| count | 7 | 0 to 127 rows | - | - | - |
| margin | 8 | How many ticks early my newest press came, 127 added; 255 not known | - | The newest word counts. With 255 it is what was said when that press came (4.4) (new) | My pace gets worse, at most 60 ticks ahead |
| lag | 8 | How many ticks before the end the settled ones stop; 255 or more: not told | - | Settled never goes back | `sure` is too early |
| sum | 32 | Of the world before tick `first + count` | - | - | I ask for its world. It is the truth by definition |
| rows | each 1 bit, or 1 and for each seat 1 bit "as before" or 1, then 2 bits: 0 `Empty`, 1 `Away`, 2 `Here` and the changes of the pad | What every seat did. Each row as the change from the one before; the first from the row before `first`, which the reader has | 3: dropped | What I have already is compared, not run again | It is the truth by definition |

The rows for one guest begin with the tick after the last one it said it has. So whatever got lost is in the next packet, and nothing is ever asked for again. As many rows go in as fit, the oldest first; the same for pads.

## 3.7 `PIECE`: 136 bits and up to 1,083 bytes

| Field | Bits | Meaning | Impossible | Late or repeated |
|---|---|---|---|---|
| what | 2 | 0 a world, 1 the list | 2, 3: dropped | - |
| num | 32 | As in a word. For a list: a number in which it says who is who. Whoever has only one from another history gives the number under which that came (new, 5.8) | dropped | as in a word |
| mark | 32 | Which one: the tick of the world, or the 24 bits of the list | - | A world: older than what is being collected, or than what I have: dropped; newer: collecting begins anew. If no new piece has come for 60 steps, an older one counts again: a spoiled piece may have named a tick that never was. A list: a piece counts only if its mark is the `list` of my holder's newest word, and another mark than before begins anew. The holder's own piece says which list is the last one as well as a word does (new), if its number counts (6.3, rule 4) and is newer than that of the newest word that I have heard, or if it is the same one and the list has changed more often: all of its words may have got lost. A word of that number that comes later names no older list again *(measured: random matches, seed 28426: somebody slept while the holder changed the list and left. Its last words, its list and its world came through, and none of its words; so the list was refused, and nobody went on)*. Between two numbers the count says nothing: a holder that took over goes on with fewer changes. After 255 comes 0. When all of a list is here, its own mark has to be the one of its pieces, also on the way into a match |
| index, total | 11, 11 | Which piece of how many | index not below total; total above 485 for a world, above 6 for a list; another total than before for the same mark: dropped | A piece that is here: ignored |
| bytes | 8 each | Every piece but the last has exactly 1,083, the last 1 to 1,083 | Another length: dropped | - |

**A world** is put together when all pieces are here (`parcel.blood`): 4 bytes sum of all that follows, then tick 32 bits, the term 294, settled 32, the row of the tick before, filled up to a byte, then the world. `unpack` first compares the sum, then reads everything, and refuses it if a byte is left over, if `settled` or the first tick of the term is after `tick`, or if a value is impossible. A tick from 2^31 on is one (new): no match is older than a year, and whoever left one near the end of the count would take that tick along into their own. Then all pieces are forgotten and asked for again. With spoiled pieces 80 of 80 matches got whole again (measured, breaker, `p-dirt2`), because the next sum of the world finds the mistake. The sum in front is new: it finds it before the world is taken.

**The world as bytes** is what the derive writes: numbers with their lowest byte first, `bool` one byte, a list and a text 4 bytes length and what is in it, `Option` and an enum one byte for the form and its fields, `net.Mark` nothing. Every not-a-number is written as the same one. A length that is longer than the bytes that are left is refused, so no lie reserves memory.

**The list** has the same form: the door, the host's place, a count of changes, the numbers of the last four matches that this one came out of, the newest first (6.8, new), the starts of the last eight who were sent out (5.7, new), for each place life, taken, start, visit, since when it is held (the line, then twice the tick and one more if it was somebody else's until then; 4.3, new), ids and name, then the bans. `List.of` refuses more than 9 chairs, 3 ids for one person, 80 bytes for an id, 128 for a name, 32 bans, four numbers, eight starts, an empty ban, because everybody who plays their own copy has an empty `owner` (new), and a host at a place without a chair. `List.sit` and `List.ban` keep to the same limits and leave out an empty id, so nobody else has to look after them. A list with another number of chairs than mine is not taken: the rules count on their number of seats. Nor is one that gives the last chair to somebody who plays, or a seat to a program without a player (new).

## 3.8 `NO` and `STRANGER`: 48 bits, 6 bytes. `PASSED`

`NO` and `STRANGER` are only the head. `NO` is said once for each packet of theirs, at most once in 20 steps and for 120 steps; then the room calls `part(peer, why)`. So a lost `NO` does no harm. But it does not close the line as long as their word may be needed and is not here yet (new): the rule counts it, or the one before does and nothing is settled under this number. When they have heard nothing for those two seconds, the closed line would be the first that they learn of it, and their last words would find no way back *(measured: random matches, seed 173485: four machines stood still for good for want of one word)*. Nor does it close the line while this machine is on the way to another match itself, or once it is in there (new): whoever it refused at home may be on the way to the same place, and the two need their line there. If that one gives up its way, it closes the line itself; if somebody else turns it away, the line stays, as between any two who were on the way at the same time. Without this the ways had to give the two another line, and so long the second one heard nothing of the room *(measured: random matches, seed 332261)*. When they sit down again before that, both end.

`PASSED` (new) is the place of somebody who has left, 4 bits, their `start`, 64 bits, and their last `PLAYER` as it was, without pads and with the one whose word it is now for `heir` (6.6). Place above 8, no `heir`, or pads: dropped. The `start` is there because the same life at the same place may be somebody else in another history (5.8).

## 3.9 Sizes

Reckoned from the bit counts (`F/spec/tools/sizes.ts`), with the pad above and 60 packets a second, at 120 ms round trip: 11 pads and 8 rows are on the way at any time. Without what a way wraps around each packet: 28 bytes for UDP, and WebRTC about doubles small packets (measured, `fact-check.md`). All of it once for every open line.

| What the players do | `PLAYER` | `ROOM` for 2, 4, 8 players | A guest sends | A guest gets, 2, 4, 8 | The holder sends to all, 2, 4, 8 |
|---|---|---|---|---|---|
| Nobody changes anything | 20 bytes | 25, 25, 25 | 1,200 B/s | 1,500 | 1,500, 4,500, 10,500 |
| Every stick moves in every third tick | 29 | 41, 56, 87 | 1,740 | 2,460, 3,360, 5,220 | 2,460, 10,080, 36,540 |
| Every stick moves on one axis in every tick | 36 | 55, 85, 145 | 2,160 | 3,300, 5,100, 8,700 | 3,300, 15,300, 60,900 |
| Every stick moves on both axes in every tick | 47 | 71, 117, 209 | 2,820 | 4,260, 7,020, 12,540 | 4,260, 21,060, 87,780 |

At 40 ms the worst line is 34 and 42, 59, 94 bytes; the holder of 8 sends 39,480 B/s. The proven code needed 1,970 B/s up and 2,651, 3,491 and 4,377 down with 2, 3 and 4 players at 100 ms and 2% loss (measured, moves, part 4), with another pad and without seats that can be empty.

How many rows and pads fit into one packet when everybody changes everything in every tick:

| Bits that change | Rows with 2, 4, 8 players | Pads |
|---|---|---|
| 16, a stick | 127, 89, 44 | 63 |
| 48, two sticks and an angle | 71, 35, 17 | 63 |
| 64 | 58, 29, 14 | 63 |
| 128 | 30, 15, 7 | 63 |

At 120 ms 8 rows are on the way. So with 8 players and 128 bits that change in every tick the guests fall behind above about 100 ms; `trouble` says so. Up to 48 changing bits are fine for everybody.

A world of 27,000 bytes, 1,000 round bodies, is 26 pieces and goes out in 9 steps, 0.15 s. 48,000 bytes: 45 pieces, 0.25 s. 100,000: 93 pieces, 0.52 s. The most, 524,288: 485 pieces, 2.7 s. The usual list of 4 people has 294 bytes, 8 people with two ids each 1,150, the longest possible 6,450, 6 pieces.

# 4. Time

All numbers stand in `net/numbers.blood`. Section 4.9 lists them with their reasons.

## 4.1 Two clocks

A **tick** is due every 16,666,667 nanoseconds of `Net.now()`. A **step** is `(Net.now() - opened) / 16,666,667`: waiting times count in steps, so they do not depend on how often a game calls `step`. On Windows the clock also runs while the machine sleeps; that is how a machine learns that it slept. In pages on phones, Macs and Linux it stands still: there `Hidden(false)` tells the same (4.2, point 3).

`Room.step` may be called 20 or 240 times a second. A call in which no tick is due takes in what came, and makes the picture. Everything else happens once for each step of the clock, and one packet goes to each machine in it. So nobody sends more than 60 packets a second to one machine, on any screen.

## 4.2 One step, in this order

1. `Net.wish()`; if there is one, `join` it. An empty one opens the door, as `invite` does, and no window of Steam's. Nobody has pressed anything, so what the player reads stays.
2. Fetch at most 256 news, without the lock, and once a second `Net.who` for everybody with a line. Take the lock.
3. If more than 24 steps passed since the last step, or `Hidden(false)` lies in the queue, what lies there is old: it is taken in, but does not count as "something came forward".
4. Take in the news: `Came`, `Lost`, `Refused`, `Hidden`, players' packets, pieces, then the room's words, the newest first, and last of all who has gone, `Left` (new). A page that is closed says its last words and ends its line in the same moment: with `Left` first the ticks that the heir lacks counted for nothing, and of two players the other one stood still for good *(measured, on real browsers: pages)*. So all words of the room that came before an end are read before that end counts, also when the news of a long sleep come at once.
5. If this machine waits to be the holder: begin, if it can (part 6.3).
6. Decide whether to name somebody (6.4 and 6.5), and whether a new match has to be opened (6.8). Then point 5 once more.
7. If it is the holder: close the ticks that are due (4.3).
8. Run its own ticks (4.4).
9. If a tick was due: write one packet for each machine that gets one, as errands.
10. Make the picture and the cues (part 8). Let go of the lock. Run the errands: `send`, `open`, `part`.

Reading before deciding and closing matters after a sleep: 2 worlds had to be sent again in 40 matches instead of 20 (measured, breaker, `p-wake`).

**What goes out in point 9.** One line of the table for each pair; the first that fits. *Every step* means every step in which a tick is due.

| Who | To whom | What | When |
|---|---|---|---|
| KNOCKING | whoever came and has not refused | `KNOCK` | every 20 steps |
| ROOM, HELD | a chair that was silent for 60 steps, also if it asked for a world | `ROOM` without rows, so that whoever comes back learns who the room is | every 16 steps |
| ROOM, HELD | a guest who lacks the list | its pieces, at most 6 | every 20 steps, all at once, and a newer list within 4 steps; in between the next line that fits |
| ROOM, HELD | a guest who needs a world | up to 3 pieces of it; if none is due, a `ROOM` with the rows from that world on (new, 5.2) | every step |
| ROOM, HELD | every other guest | `ROOM` | every step |
| HELD and adrift, or waiting for its own new number | everybody on the list | `PLAYER`, beside the lines above | every step |
| GUEST | the holder | `PLAYER` | every step |
| GUEST | every other guest, also one who has just come from another match | `PLAYER` | every 30 steps, at another step for each place |
| ADRIFT, WAITING, no world yet | everybody on the list, and everybody with a line while the others mean somebody unknown, or while it misses the list of a holder that is gone (3.3) | `PLAYER` | every step |
| ADRIFT, or has said yes to them, and has the list that the last holder named | whoever was heard in the last 8 steps and says that they miss it, or stands in an older number | its pieces, beside the lines above | with the yes, then every 4 steps to whoever has that yes (new) and every 20 to everybody else, all at once |
| stuck, and has the newest list of its own history | somebody who is adrift in an older number and has no chair there but a word that counts here, or has their chair there under a later life and no such word (3.3, new) | its pieces | in every 20th step |
| WAITING | somebody who names the same number and has fewer ticks | a `ROOM` under the old number with those ticks, beside the line above | every step |
| ROOM of a match that came out of another | whoever has a chair and has not come yet (6.8) | the pieces of its list | every 16 steps |
| anybody who says `PLAYER` in every step by one of these lines | whoever was last heard in another match; while its player is on the way to another one (5.1) also whoever has said nothing yet | the same | every 10 steps instead (new) |
| PARTING | everybody of the match it leaves, also anybody else with a line who is not in the match into which it goes (new) | its last `PLAYER`, always the same; if it held the number it stands in, also a `ROOM` with the ticks they lack (new); its heir also gets the pieces of the list (new, 6.6) | twice the first time (new), then once in every step, at most 30, until the heir answers |
| whoever has heard last words | the one who has to take that word (6.6, point 4), if it was heard in the last 8 steps and its `speaks` does not have that life; if it was not, or this machine cannot tell who that is, and it is stuck, everybody else who was (new) | `PASSED` (new) | every 8 steps, as long as the leaver has a say in the rule or the rule before, or left out of a number above its own (new) |
| stuck, and keeps last words of somebody whom only a newer list knows | whoever sent that list (3.3, new) | `PASSED` | once for each time that it comes |
| whoever has the word of somebody who left | them | `NO` with `Goodbye` | for each of their packets |
| the holder | whoever is not let in or was sent out | `NO` | for each of their packets, at most every 20 steps, for 120 or until they sit down again |
| GUEST, with the present list | whoever is banned or plays elsewhere by now, and is adrift (3.3) | `NO`; its list if they stand in the same number and do not hear it (new) | for each of their packets, at most every 30 steps; the list in every 20th step |

## 4.3 When a tick closes

The room never waits for a player. In a step in which a tick is due it closes one: for each seat it takes

1. the press that came for this tick: `Here(press)`;
2. else the last press it took from this start of the program, for at most 60 ticks: `Here(last)`;
3. else `Away`, as long as the chair is somebody's;
4. `Empty` for a chair that is free, for one tick when a chair goes to another person, and for a newcomer until their first press is in time. Whoever comes back to their own chair is `Away` until then. In the first tick of a chair nobody is there, however early their press is (new).

That row is the truth from now on, also for the player whose press came too late. A machine keeps the last 512 rows with their sums.

**A new room repeats no press of whoever had the chair before** (new). For everybody it counts the 60 ticks of point 2 from its own first tick, because it does not know when the press in the last row came. But if the chair has changed hands with that first tick, the press in the last row is from another program, and point 4 holds. The rows do not tell it: they can come before the list or after it, and somebody who has just come in has none. **So the list says of every chair since when it is held** (new): the line (6.2) of the room that gave it, and which tick of that room came next, with a mark if it was somebody else's until then. Each machine remembers which lines its own history is made of, the last eight, each with its `from` and its `cut`. So it knows since when somebody is there:

- The chair is from one of these lines, or from one before all of them: since that tick, or since the first tick of the line that came next, if that began with an earlier one.
- It is from another line: from a room whose ticks were never here. A line comes from none that is newer than its `from`, so whatever lies between the two numbers is of another history. The new player may have been there for a while already, but here they are not before the first tick of the line that took this list along.
- Both are 0: since before the first tick. So it is for whoever opens a match, and for everybody when a new one goes on with an old list (6.8), because numbers begin again there.

If an older list gives the chair back (5.8), it also says since when, and the press in the last row goes on.

*(Random matches. 43327, 96498: a player crashed, had their chair back a second later, and then the holder crashed. The next one had the new list, but no tick since, and went on for up to 60 ticks with what they had held down when their game died. 137, 29969, 247957: the room stood still when somebody came back, and their press for the very next tick was in time. The next room took it for one of the old program, and they were away up to a second too early. That is why point 4 gives the first tick to nobody. 43117, 416311, 51851, 25358, 90026: whoever goes by the moment in which the list came is wrong when the ticks come after it, or when they are taken back. 685207, 660890, 10958, 14310: and whoever looks in the rows for the tick in which nobody was there is wrong when the room was held by somebody who had just come in, or who sits on that very chair.)*

**The room has no world of its own** (new). The proven code has two: the room's and that of its own player, who guesses like a guest. Here the world of the core is the room's: the holder's own player runs exactly at the room's tick, their press goes straight into the row, and nothing is guessed or run twice on that machine. That halves the holder's work. The rule for everybody else does not change: what the holder's player gives is one more press that is in time. And for a tick without one (7.2, 4.8) points 2 and 3 hold for their seat as for any other.

**The sum** of a tick is taken the first time a word ends there, and kept with the row. A new holder therefore needs no sums for the ticks before it.

## 4.4 How a guest stays early enough

A guest runs ahead of the room's word, so that its presses reach the room before their tick closes. The room tells in every word how many ticks early the newest press came (`margin`). The guest looks at it every 16 steps:

| margin | What it does |
|---|---|
| 2 to 5 | nothing |
| 3 or more too late, that is below 0 | runs the missing ticks at once, at most 6 more in one step |
| 0 or 1 | the next 16 ticks come 1/16 of a tick earlier each, for each missing tick (new) |
| 6 or more | the next 16 ticks come 1/16 later each (new), and 2/16 if that has not helped since it looked last (new) |

The proven code runs or leaves out whole ticks; a picture then jumps by one tick. The smooth change is assumed to be invisible.

`margin` speaks of a press that was made one round trip ago. Over more than 16 steps there and back a guest looked at the same missing ticks two or three times and made up for them each time: it was up to 13 ticks too far ahead for the next three seconds, and each change of the others showed as a larger correction *(measured: random matches, seeds 3213, 6000, 6300, 6824, 8081, 10611, 14674, cut 2026)*. **So it adds what it has gained on the clock since that press, and takes off what it has given back** (new). The room had every tick before the last one in its word, so the guest knows for which tick that press was. Each tick that it runs at once counts as one, and each one that comes earlier or later as a sixteenth or two. With only the first of the two counted, a guest whose packets need up to 6 steps more by chance made up for one late press for 60 steps on end, and was 11 ticks early *(measured: random matches, seed 9920; also 6361, cut 942, 3227, 3724)*.

A new room says nothing about somebody's presses until they have said yes to its number (new). Guests speak to each other only every 30 steps, so what it knows of them is old: they have sent their presses to the room before. Else each change of the room told everybody that they were late, and they ran up to 18 ticks too many *(measured: random matches, seed 7243)*.

**And a room says nothing about the presses of somebody of whom nothing has come in the last 8 steps** (new). The newest press that it has of them gets older with every step, and that does not mean that they are late: a line that is cut in one direction told a guest so for as long as it was cut. After a hold the room makes up for many ticks at once, and whoever was heard one step later than the others was told that they were 11 ticks late: they ran 6 ticks too many. 13 to 24 steps from the room, where the lease stops it about once in 17 ticks, they were still that far ahead 1,000 steps later *(measured: random matches, seed 96353)*. Less than 8 steps would be too few: with a limit of 2, over lines on which a packet needs up to 6 steps more by chance, twice as many presses came too late (21 of 10,000 instead of 10, measured).

**When the room says nothing of its presses any more the guest goes back to what it heard when its newest one came** (new). What the room said in the 8 steps after that was only this press getting older. Else the guest went on making up for a silence until it had gained all of it: 6 ticks over a line of 3 steps each way (measured). And where the lease stops the room about once in 17 ticks it was still 3 ticks too far ahead 1,000 steps later *(measured: random matches with a program without a player in each, seed 10628)*.

**In a match that goes slower than the clock one sixteenth is not enough** (new). Where the lease stops the room once in 17 ticks (4.5) the match loses just what a guest gives back in that time. Somebody had run 10 ticks too many in a silence of their line, and was still 15 ticks too early 1,000 steps later: their picture of the others was 15 ticks older than it had to be, and each step ran as many more ticks again *(random matches, seed 571473)*. So whoever looks again, 16 steps later, and is no less early than before gives back two sixteenths until the next look. Three players who are 17 steps apart, and one of them 21 ticks too early: after 400 steps it is 7, and stays between 6 and 9. Before it was still 20 after 1,000 steps (measured). In a match that keeps the pace every look finds it less early, except by rounding, about once in 17 looks.

**Whoever holds the room forgets what an earlier one has said of its presses** (new). When it is a guest again it waits until the new room says how early they come. Else it made up at once for what had been missing long ago *(random matches, seed 590225)*.

**A guest that stood still knows by itself that it is late** (new). Its lead over the room is gone (4.8), and the room has heard nothing of it meanwhile and tells it nothing. So when it goes on it takes off by how much less it is ahead of the room's word than before, as something that it has given back. If it waited for the room to tell it, its presses would come too late for one more way there and back: 8 ticks instead of 2 with 100 ms there and back, 77 instead of 55 with 330 ms (measured).

At 120 ms round trip a guest is 7 ticks for the way and 2 to 5 for the margin ahead, and 13.5 old ticks are run again in every step (measured, `sceptic.md`; 6.4 at 40 ms, 9.7 at 80).

**After it became the holder** a machine is still ahead of the room's tick. Its own ticks then come 1/16 later each until the two are the same (new). Its presses for those ticks are already known, so nothing it pressed is lost.

## 4.5 How far ahead, and how far a room goes alone

**A machine plays at most 60 ticks ahead of the room's word.** After that its world stands still. The change of the room takes 28 to 35 steps from the crash to the new room's first word (measured, moves, part 4). How many pictures stand still for the others, middle value and most, 4 players, 200 crashes each for 32 ticks and 100 for the others:

| Ahead at most | 40 ms | 80 ms | 120 ms |
|---|---|---|---|
| 32 | 4, 6 | 9, 12 | 15, 18 |
| 48 | 0, 0 | 0, 0 | 0, 2 |
| 60 | 0, 0 | 0, 0 | 0, 0 |

(measured, moves, part 4). With 60 nothing stands still up to 200 ms round trip (measured, breaker, `p-distance`, 3 and 4 players). The price: up to 50 ticks are run again in one step after a crash, 3 ms for 1,000 things (part 10). More than 60 is not possible, because 60 and the 64 below have to fit into the 128 worlds that a machine keeps.

**The lease.** A room closes tick t only if

    t < max(settled, start) + 32   and   (t < settled + 64 or t == start)

`start` is the first tick of its number. And no machine runs a tick 127 or more beyond the last settled one: with 64, one more for each number and 60 it could be more than that from the fourth number on. The first half is proven (moves). The second half is new. Without it a holder that is cut off and names itself again and again gets 32 fresh ticks for each number: 514 ticks after 10 seconds, about 1,600 after 30, and in 39 of 40 cases all of them were taken back (measured, breaker, `p-lease2`). Now it closes at most 64 beyond the last settled tick, and one more for each number, which a number needs so that it can be settled at all. It cannot do harm: it only forbids something. And going back never needs a whole world.

**So a match keeps the pace only over so far a way** (new). A tick is settled when enough of those with a say have it and the room knows that. That takes a round trip, and the room goes only 32 ticks ahead of it. So the match runs by the clock as long as enough of those with a say, the holder among them, are within 500 ms there and back of whoever holds the room. Beyond that it goes on, but slower: at 570 ms about 93 of 100 ticks. Nobody is thrown out, no world differs, and the others run up to 60 ticks ahead meanwhile. When somebody nearer holds the room, they give that back at one tick in 16 (4.4). After a crash the promise of a quarter of a second is for 120 ms *(plan)*, and beyond 500 ms it may take a press.

## 4.6 When a room counts as gone, and patience

**Gone after 24 steps**, 0.4 s, in which nothing came forward (2.1). The same piece of a world once more is no sign of life. A silence of 300 ms never replaced a room in 1,200 tries, one of 500 ms did in 118 of 120 (measured, moves). It is shorter than the 60 ticks ahead, so there is time to change the room before anybody stands still.

**Gone at once** (new): whoever this machine said yes to has left as well, in the same moment as the room. It does not wait for them, and takes the yes of whoever is still there.

**Patience** (new). The proven code waits 24 steps for the one it said yes to, then names another. A new room needs three ways: the naming, the yes to it, its first word. When they take longer than the 24 steps, the names overtake each other. After a crash of the holder, with four players 400 ms apart, 30 of 30 matches stood still for good (measured, breaker, `p-distance`). With one of four that far away it was 23 of 40, at 500 ms all 40 (`p-onefar`). So:

    tries      how often this machine has said yes since a tick was last settled
    patience   24 << min(tries - 1, 3) steps, from the last yes; 24 while tries is 0
    gone       24 steps while tries is 0, else min(2 * patience, 192); in both cases at least 8 steps more than the longest pause of the room lately

The `min` stands inside of the shift, because `<<` loses bits without a word and a shift by 64 ends the program (read, `traps.md` of Blood's guide): with it outside, 65 yes in a row would end it.

`gone` is larger after a yes because a new number settles its first tick only when the farthest one it needs has answered. `tries` goes back to 0 when `settled` goes forward in the present term. At 120 ms nothing changes: the first patience is still 24. With five players all 500 ms apart 12 of 12 matches went on after a crash, and 0 of 12 when the patience stayed 24 (measured, core). Thirty crashes at different steps with five players 400 ms apart took 308 steps in the middle, and 371 when `gone` stayed 24; at 300 ms it made no difference (measured after the join).

**A pause that the room made lately does not say that it is gone** (new). The holder closes at most 32 ticks beyond those that enough others have (4.5). When the way there and back takes longer than that, it closes them and waits, in every round trip: about 10 steps if each way takes 20. When it closes many ticks at once, because it has just begun or because it heard nobody for a third of a second, their answers come all at once too. From then on it waits longer than 24 steps in every round trip. Everybody took it for gone each time and asked for the same machine again under a new number, for as long as they played *(measured: random matches, seeds 5459 and 12642; in the scene of the test six times in ten seconds)*. So each machine remembers how long the room paused when it was more than 24 steps and the same holder then went on; a longer pause than 60 counts as 60, because no wait of that kind takes longer. It forgets that when there was no such pause for 240 steps, and at once when somebody else holds the room. The time in which its own program stood still is no pause of the room. When such a holder crashes that is known up to 44 steps later than with near ones.

**Whoever gives the room up has heard nothing by that** (new). A room counts what is settled, a guest what it has. That a machine counts otherwise from then on is no sign of life: if it was adrift it stays so. Without this it waited up to 192 steps before it said yes to the next one, and the others were not enough without it *(measured: random matches, seeds 82677, 92449)*.

**Whoever would be named again keeps the number** (new). When the patience is over and the choice (6.5) falls on the same machine, nobody asks for another number, unless somebody has spoken of a higher one. That machine hears the last yes in every packet and may have begun with it already, and its first word needs as long as the way is. Under another number that word would count no more (6.3, rule 4); if the new room leaves meanwhile, nobody can use its word *(measured: random matches, seeds 668, 1112, 2171, 8588)*.

**Whoever hears the room of a newer number waits for it as for somebody it has named** (new). Its patience runs from that word on, and it does not give the yes up for what that machine lacked when it was heard last (6.5, point 7): a room that has begun lacks nothing that it needs, and it may have to send a whole world first. Without this somebody who came back to a match in which a newcomer had become the room named another one in the very next step. The room asked everybody again under a higher number, and so on without end *(measured: random matches, seeds 415213 and 500348)*.

## 4.7 The first steps of a new room

Everybody ran on while there was no room. For the first 30 steps the new room closes more than one tick in a step, as long as `tick + 3 <= low` and it has run that tick itself (measured, moves: the players are with it again after one word). `low` is the first tick for which a press is missing of a seat that was `Here` in the last closed row and that the room heard lately: in the last 8 steps; for a room that began after a goodbye it is the last 90 in these first 30 steps, and only in them, because until then the guests spoke to each other only every 30. The ticks that a guest has run without a press (`idle`, 3.5) are not missing: no press will come for them. Whoever is still on the way in, whoever gave their word away and place 8 do not count: they press nothing.

New: in the first 12 steps it closes a tick **only** if it is before `low`. After a goodbye the presses of the last round trip went to the old room only, and the new one has to get them first. Without this 2 to 7 of 100 presses of the 40 ticks after a goodbye were replaced by the last ones; after a crash hardly any, because the change takes longer than the way (measured, breaker, `p-presses`).

**The same after every hold, and after a stall of the room (4.8)** (new). When the lease has stopped a room and it goes on, it may close more than one tick in a step for 30 steps, in the same way. Without this everybody stays ahead of it: after one second without any line, with three players at 120 ms, its own player for 10 s and the guests' presses for 7 (reckoned), and so long each change of the others shows as a large correction.

## 4.8 After a stall

A machine that is more than 250 ms behind does not make up for it: the next tick is due now. What that means:

- **A guest** whose whole program stood still takes the room's newest word, runs up to 128 ticks of it in one step, and is in the present. Its lead is gone, so its presses come late until the pace has made up for it: about half a second at 120 ms (reckoned: 9 ticks, 6 in one look, 16 steps between two looks). The room repeats their last press for that time.
- **A holder** whose whole program stood still for more than 24 steps finds a new room and becomes its guest. Its own ticks that nobody has are taken back, at most 64.
- **A room that is still the room afterwards**, because it was shorter or because only two are left, is as many ticks behind the others as it stood still, and they would stay so far ahead of it for good (measured: 60 ticks with two players). So it runs the ticks that its own player missed at once, at most 60, without a press of theirs (4.3), and catches up like after a hold (4.7). What its game presses in that step is for the ticks after them. Whoever is alone in a match makes nothing up (new).
- **A game that is busy** is no stall: the stand-in goes on (part 7).
- A guest that is more than 128 ticks behind gets a world instead of the rows, unless the pack it is already taking is newer. So does a guest in an older number when one packet does not hold all rows up to the first tick of the present one (new). It takes those at once or not at all (rule 7), so fewer would never help it. Without this a guest whose line was down for 75 steps stood still for 77, with 8 players and one stick each *(measured)*.

## 4.9 All limits

| Name | Value | Why this value |
|---|---|---|
| `TICK` | 16,666,667 ns | Decision 2 |
| `STALL` | 250 ms | A guest never needs more than 128 ticks at once, and a picture that stood still for longer jumps anyway. Assumed |
| `RING` | 128 worlds | 60 ahead + 64 not settled + 4 |
| `KEPT` | 512 rows | 8.5 s: a world is under way for at most 2.7 s, and its ticks must still be there when it arrives |
| `AHEAD` | 60 ticks | 4.5, measured |
| `LEASE` | 32 ticks | Proven with it. Must be more than a round trip: 32 ticks are 533 ms |
| `DEPTH` | 64 ticks | 4.5, new. With `RING` it also stops the ticks that a machine runs ahead |
| `EARLY_LEAST`, `EARLY_MOST`, `PACE` | 2, 5 ticks, 16 steps | Proven with them |
| `REPEAT` | 60 ticks | One second. Shorter, and a bad line makes a figure stutter; longer, and somebody who is gone runs on. Assumed |
| `GONE` | 24 steps | 4.6, measured |
| `PAUSES` | 240 steps | 4.6, new: so long a pause of the room is remembered. A pause that belongs to the way comes again after one round trip, 60 steps at most |
| `PATIENCE`, `PATIENCE_MOST` | 24, 192 steps | 4.6, new. 192 steps are 3.2 s, more than four round trips of 700 ms |
| `WELCOME`, `CATCH_UP` | 12, 30 steps | 4.7. 30 is proven, 12 is new: a round trip of 200 ms |
| `LATELY` | 8 steps | Proven with it |
| `REACH`, `GREET` | 90, 30 steps | Two of three greetings may get lost. New |
| `DOUBT` | 24 packets in a row | A bad line brings one packet of five late (11.3). 24 in a row without one in time are something else (3.5). New |
| `SILENT` | 60 steps | Proven with it |
| `STUCK` | 120 steps | Whoever hears but takes nothing for 2 s must not block the others. New |
| `TOLD`, `OUT` | 60, 300 steps | A line that is down for less than a second is not worth a word. Assumed |
| `GIVE_UP` | 600 steps | A program without a player that has heard nobody with a seat for so long lets nobody new in beside them, and begins again for whoever has asked for 360 (6.8). Steam itself gives up a line after 10 s (read, `steam-map.md`). Assumed |
| `TURN` | 60 steps | Three knocks: whoever has started their game again would have been let in elsewhere by then (6.8). Assumed |
| `TOGETHER` | 600 steps | Two who press "Play on without them" within some seconds want to play together; ten minutes later they do not (6.8). Assumed |
| `PARTING` | 30 steps | 1.5 times a round trip of 300 ms. Assumed |
| `STEADY` | 300 steps | So that a room does not wander. Assumed |
| `KEEP_SEAT`, `HOST_GONE` | 18,000, 3,600 steps | 5 minutes, 1 minute. Assumed |
| `KNOCK_AGAIN`, `KNOCKS` | 20 steps, 30 times | 10 s until "Nobody answered." |
| `NOBODY_THERE` | 2,400 steps | Only a net under the ways: they tell within 35 s (`ways.md`) |
| `STRANGERS` | 64 | Remembered so that each gets an answer only once in 20 steps. Assumed |
| `COME` | 1,200 steps | The largest world takes 3 s; a chair for a knock that arrived late must not stand in the list for ever. A new holder counts them anew. After as many a free chair forgets whose it was. New |
| `REFUSE` | 120 steps | 6 times `NO`, so that one arrives. As long until a machine knocks once more at its own match (3.3) |
| `NEWER` | 4 steps | So late at most a list goes out that has changed. New |
| `PIECE_AGAIN`, `PIECES`, `PIECES_ALL` | 20 steps, 3, 6 | 3 is proven. 6 for all: 400 KB/s at the most, for a third of a second |
| `PACK_OLD` | 480 ticks | A little less than `KEPT` |
| `BUSY` | 50 ms | Three ticks. The guests hold a margin of 2 to 5 (part 7) |
| `FETCH` | 256 news | 8 machines on two lines are 960 a second |
| `KEEP`, `NEAR`, `STALE` | 0.85, 12, 30 ticks | Part 8. Assumed, to be judged by eye and ear |
| `PART`, `LARGEST` | 1,083, 524,288 bytes | Part 3.7, part 10 |

# 5. Coming, staying, going

## 5.1 At the door

`join(place)` does nothing if the place is the link of one of this player's own doors and nobody with a line speaks with the number of another match. What the ways' `wish()` gives does nothing there either as long as somebody with a seat in this match is heard (new): a click on a friend's name names only the place, and it may be the friend with whom this player plays already. Else it calls `Net.dial`. `false`: `Out(NoSuchRoom)`, and nothing else happens. `true`: the ways try to reach the place, and tell `Came` for each machine there or `Refused` once, at the latest after 35 s (`ways.md`). From now on this machine knocks at everybody who has a line and whose newest packet carries the number of another match, or who has sent none yet, every 20 steps, at most 30 times each. That goes also for somebody who has a chair here: after "Play on without them" the old link brings the two halves together again (new). It does not knock over a line on which it has just said its last words: whoever comes back at once waits for a new one. If nobody has answered by then: `Out(NoAnswer)`. A new `join` ends the one before. Until this is decided no new sign goes up, also when the list changes; it follows afterwards (part 0, point 9).

- **Only whoever is `there` has a say** (new, part 0). That is somebody of whom the ways know since the `dial` that they are at the place that was asked for. The list, the `NO` and the `STRANGER` of anybody else count for nothing on the way: whoever only stands at the door, because they were refused here say, could end every way of this player, or lead it into a match of their own. It knocks at them all the same, because the ways may learn a moment later that they are there. From then on their `NO` counts, and they are asked anew, 30 times. Once a list is complete whoever has a chair in it counts too. Where a machine goes by itself (3.3) it knocks only at those who speak of that match, and all of them count.
- The first match whose list is complete is the one to go to. If a chair was given to it elsewhere too, that one is free again after 1,200 steps (5.2).
- A `NO` is the answer of the place, unless its sender knocks here themselves: then it is somebody who came to this player's own door in the same moment.
- When two knock at each other, the one with the lower `start` answers like any holder, and the other one does not. Else each of them would sit down in the other one's match. The join of the one who answers ends without a word as soon as the other one sits down here (new). Whoever is on the way answers no knock as long as somebody else may still let them in, and nobody who has not knocked for 60 steps. Whoever is not known to be `there` also waits until this machine has been on its way for 300 steps: two who are on the way to each other name no places, and a chair for a stranger would end this way. Those 300 do not count from the first knock: after a pause of 60 steps that is another one, so three lost knocks would begin them anew, and after 600 whoever knocks gives up (measured: in one of 300 matches with 20% loss both read "Nobody answered."). None of this holds for whoever names this match in their knock (new): they come by themselves (3.3) and want in here and nowhere else, wherever this machine is going. They get their chair at once, as long as this machine has none in another match, and its own way goes on, unless it was to them. Without this a room whose player had asked for a place that had nobody any more answered none of those who had lost their chair here for up to 40 seconds, and they stood beside the match *(measured: random matches, seed 795210)*.

Only the holder answers a knock; the others keep silent, because the ways connect a newcomer with every machine of the match, first with the one in `Sign.host`. A holder that is stuck lets knocks go on for 60 steps before it answers: if the match runs somewhere else after all, that room answers first (6.8). The holder looks in this order, and the first line that fits decides:

| | Question | Answer |
|---|---|---|
| 1 | Another format | `NO` `OlderGame` or `NewerGame`: "Your game is older than theirs. Update it, then join again." |
| 2 | Another `shape`: another world, another pad or another number of seats | `NO` `Differs`: "The two games do not compute the same. Are both up to date?" |
| 3 | One of `ids`, or `owner`, is on the list of bans | `NO` `Banned`: "You cannot join this match." |
| - | They were sent out, and the knock carries the number of this match: their machine came by itself (5.7, new) | `NO` `Removed` |
| 4 | They are the machine of a chair (3.1), and the visit is the one of that chair | The list again. If that visit has ended: no answer |
| - | They had a chair with that visit or with a later one, less than 1,200 steps ago, and by now somebody else has it (new) | `NO` `Elsewhere` if that is another machine of theirs, else no answer. Mostly it is a knock from before, and it would throw their player out at the other machine. Or they are still on the way: then they hear where their player is |
| 5 | They are the machine of a chair with a later visit, or have proven one of the ids of a chair | They come back (5.3), but only when this room has given that chair to nobody in the last 20 steps: an honest program waits that long before it knocks again, and each chair costs every machine a new list (new). No answer from a program without a player that has heard nobody with a seat for 600 steps and is stuck: they would sit there and wait for the others (6.8, point 4, new) |
| - | Somebody else has that `start` for their own | No answer (3.1) |
| 6 | The door is `Nobody` | `NO` `Closed`: "This match lets nobody in." |
| 7 | `house` | `NO` `Closed` (new). Place 8 belongs to the program that opened the match. It comes back by line 5, also after a goodbye, because nobody else ever gets that chair. Nobody can check the bit `house`, and place 8 is the best home of a room (6.5) |
| - | This is a program without a player that has heard nobody with a seat for 600 steps | No answer: either one of them calls again, or it begins again (6.8, point 4, new) |
| 8 | A seat is free | The lowest one |
| 9 | The chair of somebody who has been `Away` for 18,000 steps, the longest first | That one, after one `Empty` tick |
| 10 | else | `NO` `Full`: "This match is full." |

Whether somebody was invited or is a friend, the ways have asked before the room hears of them. `Refused(NotInvited)`: "This match is only for people who were invited."

## 5.2 Coming late

1. The holder gives the chair, a new life (5.8) and the list a new count. It sends the list in pieces after every knock, and to every guest that says `listed: false`.
2. The newcomer finds its own start and visit in the list: that is its place. Now it speaks as a player: `num` 0, `state` 0, and `want` for the newest world.
3. The holder packs its world and sends pieces: 3 a step to one guest, 6 to all together, the lowest missing ones first, one again after 20 steps. The guest says with every packet which it has: all below `below`, and of the 64 after that those with a bit in `have`. In a step in which no piece is due it gets a word, so that it hears the room. That word begins at the world that is on its way (new): the ticks after it are there with the next packet, and until then the rest of the word counts (3.6). Without them they came only when the room had read that the world is there, one more way there and back later. From a room that is 15 steps away that took longer than the 24 steps after which a guest takes its room for gone (4.6), so each guest who needed a world said yes to somebody else, and the room asked again and again *(measured: random matches, cut in two, seeds 16757 and 17152)*. When these rows are too many for one packet, that does not count as a match that falls behind (10.1).
4. When the world is whole and right, the newcomer leaves its old match (6.6), shows the new world at once, runs the rows that come after it, and is in the present.
5. When its first press is in time, the seat becomes `Here`. Then its `state` is the present number, and the holder asks everybody again with the newcomer in the rule (6.4). Before that it has no say: a match does not hang on somebody who is still loading. If no press comes in time for 1,200 steps, the chair is free again. A new holder counts them anew.

With 1,000 bodies the world is there after 13 to 17 steps, the newcomer is in the present after 17 to 25, and its presses are in time after 32 to 56 steps; the others lost no picture in 160 joins (measured, moves, part 4). A world of 400 KB is there after about 350 steps over a line that loses 30 of 100 packets (measured, core).

A pack lives until everybody who takes it has it, or 480 ticks, also when the room gets a new number, as long as one packet holds the rows from it to the first tick of that number (new). Whoever has stood in another room since it was packed gets one of the present number instead: nobody goes back into an older number (6.3, rule 7), so they would refuse the older one again and again *(measured)*. There are at most two: the newest one, and one for a tick somebody asked for by number. A new one takes only the place of one that nobody else is taking. If there is none, whoever asks for it waits (new): else a guest who asks for another tick in every packet would keep everybody else from getting a whole world. Whoever has not been heard for 60 steps takes none (new): they may be gone. A room stood still because it needed somebody whose own world was wrong, and both packs were kept for four who had crashed or left. Where no tick is closed no pack grows old, so that one never got its world *(measured: random matches, seed 957603)*. A world above 524,288 bytes is not sent: the newcomer hears `NO` with `Closed`, and the author reads in `trouble` on the holder: "the world has 600123 bytes, and at most 524288 can be sent: nobody can join".

## 5.3 Coming back

A chair belongs to a person, by any one of their ids. So whoever comes back gets their old seat, over any way, as long as the match goes on, also when the door is `Nobody`. Whoever signs Steam in to another account in mid-match has two numbers there: for a chair only the present one counts, for a ban both ([ways.md](ways.md#under-another-number)).

- **The line was down, the program ran on.** The same start: nothing to do, also when the ways give them another `Peer` after a minute of silence. It has kept what it promised. It gets the rows it missed if it is less than 128 ticks behind and one packet brings it into the present number (4.8), else a world. In between its seat was `Here` with the last press for 60 ticks and then `Away`.
- **The program was started again, or they left and came back.** Another start, or a later visit of the same one: the chair gets it and a new life. For the rule it is somebody new, because it has forgotten what it promised; the old life drops out of the rule when the holder asks again. The world is sent as to a newcomer.
- **The same person sits down at a second machine.** The same. The old start hears `NO` with `Elsewhere`: "You joined from another place." If it is the holder's own chair that they ask for, the holder first names somebody else (6.5), and that one gives the chair when the newcomer knocks there; if there is nobody else, the newcomer hears `NO` with `Elsewhere` (new). The room moves once for each visit: if it is here again and the same knock still comes, the next one cannot hear the newcomer, who hears `Elsewhere` as well (new).
- **Without an id** nobody can be recognised. They get a free seat, and the old one goes to somebody else after five minutes.

## 5.4 Sleep

A PC that sleeps, a phone that is locked and a Steam Deck with its button pressed all stop the program. The start stays the same.

- **Before.** `Hidden(true)` may come in time. A holder gives the room away at once, if somebody better is there.
- **After.** More than 24 steps have passed at once. What waited in the queue is taken in and is no sign that all is well. So the machine is adrift until something new comes, and a holder closes no more than its lease allows. If the others went on without it, the first word of the new room makes it a guest: after 1 to 17 steps (measured, moves), and at most 64 of its ticks are taken back. If that room is one that it does not know, 3.3 says how it gets there.
- **After a long time** the chair may be gone. The holder answers `STRANGER` (also one that had left this match before and has come back into it), the machine knocks, and gets a seat like anybody else. If the same person plays on at another machine by now, the answer is `NO` with `Elsewhere`: a machine that wakes up in the evening must not throw its own player out at the other one (new).

Steam, and a browser's direct line, may need some seconds after a sleep to find the others again; the ways do that by themselves.

## 5.5 A restarted game

Its match is gone from its memory. It opens a room for one. The place to go back to is a link, an invitation or the friends list, as for anybody else; the ways may offer the last place by themselves (`ways.md`). The match lets it in by 5.3, whichever machine is the holder now, because everybody has the same list. If the match cannot go on without the program that is gone, this knock is what opens a new one, with everybody in their seats (6.8).

## 5.6 A world that differs

After each word a guest compares the sum of its world with the room's. The room is right by definition. It takes the sum of its own world anew each time, also for a tick that it closed itself before, as the room (new): a sum from then says nothing of the world that it has now, and it would see only later that something is wrong.

1. **The first time.** The guest keeps a copy of its world for that tick, takes back the ticks of that word, and asks for the room's world of exactly that tick (`want.at`). Meanwhile it plays on, and its `fit` stays what it was: if the holder's world is the odd one, everybody else differs, and somebody must be able to take over. If the room changes before the world is there, the copy and the wish for it are dropped, and the sums of the new room decide (new). It is the same with whoever missed that room's whole world: the first word of the new room shows whether this one is needed as well (new). When the world is there it finds the first field that is not the same, notes it, takes the world over, and runs to the present. The player sees a correction. Nothing is said: one bit that fell over in the memory of one machine is no news.
2. **The second time** in the same match `trouble()` says it: "tick 4012: animals[3].x is 12.5 here and 12.25 in the room". It stays until this player goes to another match. (`World.differs` gives ".animals[3].x is 12.5 here and 12.25 in the room"; the core leaves out the first dot.) From now on its `fit` is 1 at most: a machine that computes wrongly gets the room only if there is nobody better (new). Not after the first time, because one fault of the holder makes everybody else wrong once.
3. **It is no use** when it happens within 60 ticks after a fresh world, or for the fourth time in 36,000 ticks. The guest says goodbye and plays on alone, with `Out(Differs)`: "The two games do not compute the same. Are both up to date?"

If the holder does not have that tick any more, it sends its newest world, and `trouble` says only the tick: "tick 4012: the world here is not the one in the room". In 1,000 matches in which a guest's world was spoiled, that machine got one world and all were together again within 150 steps (measured, moves, test "wrong"). The holder has no second copy of its world (4.3): if its own memory is at fault, all others take over its world. They still see one and the same match.

## 5.7 Full, another build, sent out, banned

- **Full.** `NO` with `Full`. The knocker plays on where they were. When a seat gets free they have to join again.
- **Another build.** Another format of the packets: line 1 of 5.1. The same format but other fields: line 2. The same fields but other rules: nobody can see it at the door; 5.6 finds it at the first tick that comes out differently.
- **Sent out** (`kick`). Only the host. If they are a guest, the wish goes in their packets (`order`) until the list shows it. The holder frees the chair, takes the life out of the rule with the next number, sends `NO` with `Removed` for 120 steps and closes the line. The seat is `Empty` from the next tick on. "You were removed from this match." They play on alone and may come back.
- **Whoever was sent out while their line was down** (new) reads the same when it is back, whoever holds the room by then, and has no seat until their player asks for one. So the list keeps the starts of the last eight who were sent out, each until they sit down here again. The holder answers them with `Removed` instead of `STRANGER`. A machine that finds back by itself (3.3) names the match in its knock, and a player who asks for a place does not: that is how the holder tells one from the other. A program without a player begins again as soon as the last one is out, and its new match has a new list (new). So it keeps the last list of the match before, with its number, and by that it tells whoever still speaks of that match why they are out. The answer of 120 steps alone is not enough: a line can be down for longer, and a knock that comes in between gets another one, such as "the door is shut". From then on they heard only of a match that they did not know, and stood still for good *(measured: random matches, seed 46225, where it was an old knock)*.
- **Banned.** The same, and their ids and the owner of their copy go on the list of bans: `NO` with `Banned` from now on, at the ways too, because the sign has the bans. At most 32; the oldest makes room. The bans travel with the list, so they outlive a change of the room.
- **The holder is sent out.** The host may be a guest and send out the machine that holds the room. Then that machine leaves like any holder (6.6) and reads "You were removed". A tampered program could refuse; then only leaving helps. A program without a player is sent out by nobody, whoever has the say: no honest game asks for it, and the match is its own (new).
- An order that is on its way when the holder crashes is not lost: the host's packets repeat it to the next one.
- **The last wish for the door stays until there is another one** (new). With each new wish the host's machine drops the older ones that its list shows as done. But that list can be from before an earlier wish: the host shuts the door, the room does it, and before that list is here the host opens the door again and sends somebody out. In the list here the door was never shut, so the wish for the open door seemed to be done, and the door stayed shut for good *(measured: random matches, seeds 26711, 64254)*.
- **An order is for one stay, a ban for a person** (new). Whoever is banned may have come in once more before the room heard of it: they held the room themselves, left at once, and knock while the next room does not hear the host yet, or in the very step in which it may change its list for the first time. Their chair has another life then, so the order finds nobody, and the one who read "You cannot join this match." sat there again. So the host's machine remembers the ids of everybody whom its player has banned in this match, and sends the order once more for the chair of whoever has one of them. Whoever else has that chair by then stays *(measured: random matches, seeds 66399, 414396 and 469904)*.
- **While the room is adrift no order is carried out** (new), neither at the door nor against anybody: somebody else may hold the room by now, perhaps the one who is to go. It waits until ticks are settled again. If the host's own machine held the room and somebody else holds it afterwards, the order is over, and the host gives it once more if they still want it. For the same reason nobody is sent out before the next step has begun: until then a machine that slept takes itself for the room. The door is shut or opened at once, and that alone, also when somebody was to go before it: else that one would be out too early, and the door would wait for a step, in which a friend is told that it is shut.
- Whoever turns to the number of somebody else forgets whom it was about to show the door, and leaves their line as it is. It may need that line now (new).

## 5.8 The list, lives, and who is the host

**One list.** The holder alone changes it. Each change adds 1 to `changes`; a call that changes nothing, such as `admit` with the door as it stands, adds nothing, or no guest would ever have the newest list. Every word carries the mark of the right list, every guest says whether it has it, and gets the pieces if not: four steps after the change at the latest, however lately the list before went out to it (new). A machine that takes over goes on with the list it has, but if it knows that it misses the newest one, and somebody who says yes to it has that, it waits for it (6.3, rule 5). If the holder crashed before anybody had its last change, that change is lost: whoever sat down in that moment has no chair, hears `STRANGER` and knocks again. The price (new): if somebody else has the last seat by then, or the door is shut by the list that counts, nobody can let them in. Their player reads that the line is down, gets the next seat that is free without doing anything (3.3), and may play on without the others *(measured: random matches, seeds 3674, 28787, 37081, 68891, 92025, 122551 and 166771 for the seat, 2820, 46791 and 117797 for the door)*.

**Lives.** Two different starts must never have the same life at the same place while anybody still counts it, and neither must two stays of one start: whoever comes anew has forgotten what it said. So (new):

- Whoever sits down gets the next of the room's own numbers after the chair's last one, leaving out each number that the list, the present rule, the rule before, a given word or the last words of somebody without a chair still have at that place. After 127 comes 1. A given word that no rule counts any more is dropped first. If all of its own still count, nobody sits down there in this step, and the next knock is heard: a guest can name a life that never was with each word that it leaves with, and coming and going 64 times between two steps was enough to stop the room for good (new). A chair that nobody had yet goes on from `mixed(start, visit) % 127`, so that two histories seldom give the same one. Whoever opens a match has life 1.
- **A room's own numbers are those that leave its place when they are divided by nine** (new, S23). Two rooms that do not hear each other go on from the same last life, and so they never give two people the same one, however many sit down. Each place has 14 of them for every chair, or 15. What stays: the same place can give the same life in two histories that parted long ago. Then the list tells them apart, as below: another `start` is somebody new. A word that somebody else brings along says no `start`, so out of a history older than the one right before it does not count at all (6.6, point 6).
- Nobody takes a life at a place where this start had it before in this match (new). It has forgotten what it said under it, and its word would count twice. It knocks once more, on another visit, and gets another life. A program remembers its last 64 stays.
- A machine turns starts into lives only with a list of its own history, or of the one right before, see below. When it goes over into a number of another history, it forgets every word that it was given, who had a chair before and whose old program is gone for good (6.8), in that step and never later: in another history the same life may be somebody else's; its list is right if the mark is the same. **Of those who had a chair it still knows whoever has a say there from before the first tick, if that history grew right out of its own** (new): in the line right before these are the same people (6.6, point 4), and a room gives nobody a life that still counts. Without this the last words of somebody whose chair had gone to another machine of their player were nobody's, when they came after the next room had begun, and everybody stood still for good *(measured: random matches, seed 770515)*. The list can also be there before it goes over (3.3). If somebody else has a life in it that this machine knows, it is the list of another history, and the words are forgotten all the same. So is one that somebody else hands on under a newer number, unless the same holder made it. But of the words that it had it remembers who gave them, each by their `start` (new). Once the right list is there, the word of everybody who has the same place in it, with the same life and the same `start`, counts here again: it was given to this machine, so nobody else may ever take it, and nobody goes over who has a word lent and would know less than its owner. By the last words alone it could not tell any more: they name somebody who had left without that word, and may have no chair now. Without this nobody had the word, and everybody stood still for good *(measured: random matches, seed 79362)*. **Whoever was there before this machine came it knows also when their chair is somebody else's by now, or free** (new): a history that has this machine's own stay in it has everybody whom it found there, each with the life that they had then, because a stay is one and the same in every history. Only when somebody else has that very life by the right list, it is not them. Without this two stood still for good: the first one's player had gone on at another PC and given its word to somebody who then went over into the room of that PC and forgot it, and by the list nobody had that life any more *(measured: random matches, seed 388093)*. Until the right list is there it begins no room, takes no word and says `fit` 0. Only the word of somebody who stood in the newer number under which that list came, or came once more, it takes all the same (new): the list says who that is, and it has the word only lent (6.6, point 4). So it counts for nobody in its own number, and for whoever knows as much as its owner did it is right. Without this a match stood still for good: somebody who was stuck had the list of a newer number and could not come over into it, because only a room sends worlds, and the one word that the others lacked had been given to them *(measured: random matches, seeds 13655, 29376, 68300 and 75681)*. The same goes for whoever stood in any other number that is newer than its own, if their last words say which place and which life they had there (new): they say that only with the right list of that number (6.6, point 4), and whoever knows as much stands there or came out of it. Without this somebody who had slept through two rooms had the list of the last one, and dropped the word of somebody who had never come over into that one. The two others had everything but this word *(measured: random matches, seed 962088)*. **And it takes the last words of whoever stood in a number of its line or in the line right before** (new), if they say which place and which life they had: in all of these numbers that is the same person (6.6, point 4), so they are certain without any list. If they are enough, and nothing has come forward for a second, it begins with the list that it has. Nobody counts for that whom it does not know, and nobody else gets a say in its first rule. For there may be nobody left who has the right list: the last room had said goodbye to this one machine, and each of its packets with the list was lost. The machine was alone, with the world and all the words that it needed, and stood still for good *(measured: random matches, seeds 705785 and 656326; in the second one the last who left had the word of the room, but had never come over into its number)*. **A word that somebody else has only lent counts in the same way, with their yes** (new): it says how much its owner knew, and so in which number they stood. If that is one of these, and this machine knows as much, it is certain whose word that is, though not who has it. A word that nobody calls lent does not count: it may be from a room of which this machine knows nothing. As soon as such words and its own ones are enough, after the same second, it no longer says `fit` 0, so that it is named. Without this one had all the ticks and knew nobody; the only other one had every word that was needed, each of them from somebody who had known just these ticks, but had slept through two rooms, and only a room sends a world. They stood still for good *(measured: random matches, seed 1056030)*. The price is that of every list that is lost: whoever sat down after this one was made has no chair, hears `STRANGER` and knocks again. And whom it knew by its own list it goes on knowing in the numbers that it remembers (6.6, point 4), as long as they have the same place in each list that it gets, with the same life and the same `start` (new): then both histories mean the same person, and it takes their last words as if it still had its own list. It counts nobody and begins no room all the same. Without this somebody who was stuck gave up its own list for the one of a newer number, because that one names whoever is there; then the last one whom all of them lacked woke up, only to say goodbye, and gave its word to them. They dropped it, and four stood still for good *(measured: random matches, seed 119065)*. When the right list is there, whoever has the same place and the same life but another `start` than before is somebody new: what they said, and a word of theirs, is forgotten. While nobody holds the room, whoever has the list gives it to the others (3.3). The price: if nobody who is left has it, they name nobody. One press helps (6.8) *(measured: random matches, seed 1641)*.
- **The list of the history right before will do as well** (new): the new number grew out of the very line in which that list was made. Between the two lies one change of the room, and in them the old room's last changes and the new one's first. Nobody in the new list can have a life there that this machine knows for somebody else: a room gives only numbers of its own place, and one that gives its own chair to another machine is out in the same step. So a machine that goes over with it says `listed: false`, keeps its `fit` and its words, and is like one that lacks the last change. Two changes of the room further it knows nobody, unless the last room goes on with the very list of which the one before it spoke last, and it knew everybody there (new): then nobody has come or gone since, and it misses no more than it did there. Once the last room changes that list it knows nobody any more: a life that this room gives may be one that this machine knows for somebody else. Without this the only one who had the right world counted nobody, and could not be named; the only other one had all the words that they needed, but a spoiled world, and only a room gives a new one *(measured: random matches, seed 372900)*. Neither does it when it is not certain in which history its list was made: it came by a number in which this machine does not stand, or it was not the last one of which it knew. But when it then goes over into this very number, or into a later one of the same room without another history between them, it knows everybody (new): whoever hands on a list under a number stands there with it and knows who is who. So whoever knows nobody of its own number hands on its list under the one under which that came. Without this somebody had all the words that they needed, and the very list with which these were given, and counted nobody: they had got the list one step before they came into its number, and not one step after it. They stood still for good *(measured: random matches, seed 4913)*. And whoever stands in a newer number than the one who hands a list on gets it under the number of their own room, if the very same list came under that one as well (new). The next room goes on with the list that it has. So somebody who never came over into its number had just the list that the last one there needed, but handed it on under their own, older number, where it says nothing about the people of the newer one. Both stood still for good *(measured: random matches, seed 1308398)*. Without the list from right before four stood in a new room's number until somebody pressed, and nobody had its list: the holder had left right after a change, and its heir had crashed in its first step *(measured: random matches, seed 2939 and five more)*. Whoever has gone over and knows nobody there takes it later as well (new): from somebody who still stands in a number of the line right before, says there that they have the newest list, and hands it on because it is missing here (3.3). It is not taken for the list of its own number: `listed` stays `false`. And whoever has a list that came under a newer number than that one keeps it. Without this two stood still for good, and only together were they enough: one had the last world, but had slept through two rooms and knew nobody any more; the other had the words of all who had left and the last list but one, but not their ticks, and only a room sends a world *(measured: random matches, seed 26499)*.
- **A holder's list under its own number counts without a word as well** (new), as long as none of that number was heard. Nobody else changes the list there, so it says who is who, and of two such lists the one that has changed more often is newer. Like a word it is a yes to that number. As a rule a word names the list first. But when whoever leaves sends an heir who is far behind a world of its last tick (6.6, point 2), there is no tick left to say after that: the heir stood in the number, had the list of it in every step of the goodbye, and never heard that it counts. So it knew nobody, took nobody's word, and stood still for good *(measured: random matches, seeds 28426, 207553, 287419 and 299885)*.
- **A word that is only lent keeps a machine from that** (new). Without the right list it does not go over into a number in which it would know less than the owner of such a word did (6.6, point 4), but waits for one in which it knows as much. The number begins that word may already have helped to begin, and whoever sees this machine leave without it would count it once more. Only a late packet leads to such a number. With the right list it forgets nothing, and goes.
- **A chair can come back with a list** (new). The next room goes on with the list that it has. If that is an older one, whoever lost their chair with the last change has it again, with the same start and the same life. That is the same stay. So a machine keeps what it knew of whoever had each place right before, and knows it again then: what they said, and what they pressed for the ticks to come. Not in another match. *(Measured: random matches, seed 68961: everybody had the last 60 presses of somebody who had just fallen asleep, and the next room closed those ticks without them.)*
- Whoever only lacks the last change of its own history says `listed: false` and keeps its `fit`. Else every change would leave nobody to name for a round trip.

**The host** is whoever opened the match, wherever the room is now. Only their machine's orders count. When their seat is `Empty`, or `Away` for 3,600 steps, the lowest seat that is here becomes the host's. In a match opened by a program without a player, place 8 is the host as long as it is there.

## 5.9 Quick match

`seek()` puts up the sign with `Everybody` and `seek: true`, and the game goes on, alone or with its bots. The ways search as long as `Sign.taken` is 1 (`ways.md`). A match that they find comes out of `Net.wish()`, and the room goes there at once: whoever looks for any match has said yes already. If it refuses, nothing is shown and the search goes on. Of two lonely players the ways send only one.

The search ends when somebody else has a seat here, whichever machine holds the room (new), or this player has one elsewhere, and with `admit`, `join` and `leave`. The door stays open to `Everybody` until the host closes it. In a match with others `seek` only opens the door, and only the host can.

A dedicated server is in no list of open matches (`ways.md`), so quick match never leads to one.

# 6. The change of the room

## 6.1 What always holds

| | | Basis |
|---|---|---|
| a | Two halves of a match never both go on as that match | proven in the model: 3 players with 3 numbers, 4 with 2 (moves), and with goodbyes as in 11.5; 112 million random stories of up to 4 players in it; 38,000 random matches of the code with 35,501 changes of the room, 33,283,496 worlds compared, none wrong (moves; run a second time by the breaker, `h-none`); 20,000 harder ones with up to 8 players, 57,194,084 worlds compared, none wrong (breaker, `s-full`; what it reports about 11 of them is the endless asking of 6.4) |
| b | A settled tick is never taken back. A confirmed one is taken back only on the old holder, on whoever was cut off together with it, and, from five players on, on a survivor whose yes came too late | the same matches. The late yes: in 1 to 4 of 100 crashes, up to 39 ticks in 100 matches (breaker, `p-lateyes`) |
| c | A holder that slept comes back as a guest | 29,930 sleeping holders (moves) |
| d | A broken line between two guests who both reach the holder changes nothing | 1,000 matches, equal to the last bit (moves) |
| e | Late words of an old holder do nothing | 189,534 of them (moves), 141,510 to 187,080 more (breaker, `p-ghosts`) |

The price of (a): when more than half are gone at once, nobody goes on by itself. Part 6.8 says what happens then, and how a new match comes out of the old one.

## 6.2 What a machine keeps

| Field | Meaning | In a match for one |
|---|---|---|
| `game`, `opened` | The number of the match. How many matches this program has opened | `match_number(start, 1)`, 1 |
| `term` | The newest term it stands in: it has every tick of it before `confirmed`, and at least all before its first | Count 1, its own place and life. Both rules: only itself |
| `agreed` | The newest number it said yes to | that number |
| `least` | Words under a number below this count no more | that number |
| `top` | The highest number it has heard of, in a word of a player or of the room or in a piece | that number |
| `said`, `tries` | When it last said yes. How often since a tick was last settled | 0, 0 |
| `room`, `began` | Whether it is the holder, and since when | yes, 0 |
| `mark`, `since` | The newest thing that came forward, `rank(term.num, holder ? settled : confirmed)`, and when | |
| for each other place | `life`; when it was last heard; when it last said `adrift`; its newest statement by (num, state, first); when (state, first) last grew | |
| `given` | The words of machines that gave it theirs, and of each how much its owner knew (6.6) | nothing |

`rank(num, tick) = num << 32 | tick`: who knows more, the newer term first. It *waits* when `agreed > term.num`. It is *adrift* when nothing came forward for `gone` steps (4.6).

## 6.3 The rules that were proven

These are the rules of `peer.blood`, `server.blood` and `client.blood` in `F/room-moves/rollback`. Take the code, do not write it anew. Where a rule here is wider than the code, it says *new*.

**0. Nobody.** Life 0 and a place above 8 are nobody: they have no say, cannot be named, and nothing is waited for from them.

**1. A number.** `number_above(top, place, life)`: one more than the highest count it has heard of, then the life and the place of whoever is to hold the room. The *owner* of a number is that place with that life, `num & 2047`. Whoever names somebody says yes to that number in the same moment. When the next count would be above 2,097,000 nobody asks, and nobody says yes to one above it.

**2. A yes binds.** Saying yes to number n:

    if n names me:              if my last yes was not for me: least = agreed
    if n names somebody else:   if they do not hold my term, or least > term.num: least = n
                                if I hold the room: my room ends here
    agreed = n;  top = max(top, n);  said = now;  tries += 1

**3. Who may say yes.** A machine that hears a number above `agreed` in somebody's packet says yes to it only if it is adrift, or if the speaker holds its term, or (new) if the speaker holds the word of the machine that held its term. A machine that hears its room does not help to replace it. The number may name anybody, not only the speaker.
A room says yes at once to any higher number as soon as nothing can be settled under its own any more (new). Nothing is settled there yet, and those who were heard in the last 60 steps and may still take a word of it are not enough, by its rule or by the one before. Whoever has left counts only by the word that they have given to one of these. Whoever has said yes to a higher number takes none, unless they named themselves (rule 4). Such a room can only keep everybody else from beginning, because they need its yes, and only after a settled tick does it ask everybody again by itself (6.4). In two matches the higher number was for this very machine, and it kept to the older one for 181 and 192 steps *(measured: random matches, seeds 82677, 92449)*. In another one it was for somebody else, and that went on without end: a room waits as long before it gives itself up as the others wait before they name the next one. So in the step in which somebody could begin with its yes, all others had just named another, and that one was too late again, every 195 steps *(measured: random matches, seed 95985)*. The model lets anybody say yes at any moment, so it proves this as well.

**4. Which words count.** A word or a piece under number n is taken if

    n >= term.num  and  ( n >= agreed  or  ( n >= least  and  my last yes was for the owner of n, or for me ) )

If it is taken and n is newer than `term` and names somebody else, its own room ends. Then `agreed = max(agreed, n)` and `least = max(least, n)`.

**The three holes** that the checker found in an earlier form of rules 2 and 4, and how they are closed:

| Hole | Closed by |
|---|---|
| A machine says yes to somebody, hears nothing, names itself, and goes on counting the words of the room in between. The other one may have begun without it | Rule 2, first line: `least` becomes the number it said yes to before |
| A yes that got lost, or reached somebody who had begun long ago, was treated as if it had not been given | Rule 2, second line: it binds from the moment it was given. The one exception is the holder of its own term that asks everybody again |
| Any word between `least` and `agreed` counted | Rule 4: only if the last yes was for the same machine, or for itself, because then it needs whatever makes it know more |

**5. To begin.** A machine that waits for its own number looks at everybody whose newest statement says `num == agreed`:

- If one of them knows more, `rank(state, first)` above its own `rank(term.num, confirmed)`, it waits. They see that in its packets and send it those ticks, as a word under the old number. Whoever was not heard for 8 steps is done without, as if their yes had been lost: they may be dead (new).
- If it knows that it misses the newest list, and one of them says that they have it, it waits for that too, for half of its patience at most (new). Whoever says yes to somebody who misses the list sends it along with the yes, and once more every 4 steps until they say that they have it (new). With the least patience that wait is 12 steps, and a copy may be lost or come before it can be used: one room had waited for nothing, because the next copy was due after 20, and began without somebody who had the last seat by that list *(measured: random matches, seed 505876)*. By an old list whoever came last has no chair, and none is given to them if the door was shut in it or the match is full by then *(random matches, seeds 2820, 5714)*. To begin later is always safe.
- `yes` = itself, all of them, and the words given to them or to it (6.6). A word that is only lent counts only if this machine knows at least its `need` (new). So one that it has only lent itself never does.
- `had` = everybody, itself included, who stands in the same term and has a tick of it, and, if there is one, the machine that made it.
- The old term *counts* if `settled > term.start`, or if both its rules have enough with `had`.
- It begins if the old rule has enough with `yes`, and, unless the old term counts, the rule before that one too.

The new term: `num = agreed`, `start = confirmed`. If it was the holder already, the history goes on: `line`, `from` and `cut` stay. Else `line = agreed`, `from` = the old `line`, `cut = confirmed`. If the old term counts, `before` = the old rule and `rule` = whom it wants now, with itself as chief: as the old holder 6.4, as a new one all of `yes` who stay and whoever had a say before and is still heard (new). After a goodbye the heir begins long before the others have said yes. If it alone had a say then, and crashed within the next half second, nobody could ever go on, although all others were there *(measured: build-room-core-1)*. In the model a new room may give a say to anybody, so what it proves holds. If it does not count, both rules are repeated as they were. Then `least = num`.

**6. To settle.** The holder settles tick t when enough have every tick before t: enough of `rule`, and, as long as no tick of this term is settled, enough of `before` too. A guest counts with its `first` if its `state` is this number; the holder with its own closed ticks. t must be after `start`.

What a guest says it has under another number is worth less. If its `state` has the same owner and is not older than `line`, it is the same history, and its `first` tells where its rows may begin. If not, its `first` counts only up to `cut`: what it has beyond that is of another history. So its rows begin at `cut` at the latest. Its `want` is always heard, however far ahead it says it is (new: the proven code does not listen at all to somebody 128 ticks ahead, so they would never get the world that they need).

**7. To go over into a newer term.** A guest gets a word with term t. If the histories are the same, it keeps all that it has confirmed; if t grew out of its own history, what it had before `cut`; else, or if it no longer has a tick that old, it needs a world. It takes the word only if the rows begin at or before what it keeps and reach at least to the first tick of t. So it goes over in one go, or stays as it was: others count on what it said it has. All rows are read before anything is touched. Then it goes back to the first tick that was different, and runs again from there. In its own number nobody goes back behind what they have said that they have (new): a world for a tick before `confirmed` is an old one that comes once more, also when a world is wanted because the own one differs *(random matches, seed 210)*. The same holds in every newer number of the history in which it stands (new). A room packs its world once and sends it on in pieces, and when it has asked everybody again meanwhile, those pieces have its new number. The world itself tells of which history it is. *(Measured: random matches, seed 74867: somebody whose own world had turned out wrong went back 55 ticks that way, also behind what was settled with their help.)*

**8. When its own holder asks again.** Rule 2 lets a guest take the older words of its holder also after it has said yes to the holder's newer number. The code does that always, also when the newer number has begun already. The first model allowed it only before that; the newer one has the rule of the code, and it holds (11.5; also breaker, `model-322-code`, 1,991,562 states). Without it a guest would have to wait for the first word of the new number: a round trip of guessing at every join.

## 6.4 The holder asks everybody again

It names itself under a new number when a tick of the present one is settled and

- somebody used a higher number, or
- the rule should have other members, or another chief.

Who should be in the rule (new):

- Whoever is in it stays while they were heard in the last 60 steps, their (state, first) grew in the last 120, the list still has that life, and they have not given their word away. A word of theirs as the room counts like that growth only under the present number or a higher one (new): whoever was the room before and has crashed kept their say as long as anything from then still came in, and each time the holder asked everybody again *(random matches, seed 385906)*.
- Whoever comes in must also stand in the present number.

But nobody names anybody in the step in which a number has begun (new). Whoever says yes to the next one at once can never take the first word of this one: they wait a round trip longer, and if the holder leaves in that moment, for good *(measured: random matches, seed 24)*.

Any rule that has the holder in it is safe; the model walks through all of them. Until the new number begins it goes on as the room: it takes no ticks from others and keeps its own list. Players notice nothing of it.

**Why not like the proven code.** It wants only those who stand in the present number at this moment. A slow member does so later than enough others settle the first tick. So at that moment it is not wanted, and a new number begins; by then it stands in the one before and is wanted again, and so on without end. It takes nobody far away: it is enough that the round trip of the slowest member and that of the others are together longer than the 24 steps between two numbers. In two matches told step by step, with ways of 3 to 9 steps, a new number came every 28 or 32 steps until the end (measured, breaker, `tale-9286`, `tale-2814`). So did it in 96 of the 2,542 larger random matches that went on (`s-why`).

Every picture moves meanwhile, so nobody notices. But the numbers run out. With one of 4 players 400 ms away, a single goodbye used up 136 of them in the first minute and all 8,000 that the proven code has within an hour. Then the holder crashed, and the others stood still for good, 0 of 5 went on; the same with one of 6 at 333 ms (measured, breaker, `p-night`, `p-spent`). Here a number may count to 2,097,000, but the cure is that nobody asks again without a reason: the test "rule: a slow member does not set off new numbers" plays these very matches, and the referee of the random ones looks for it too.

## 6.5 Who is named, and with what lines

**How players tell whom they reach.** Guests speak to each other every 30 steps, all the time, with their ordinary packet. `hears` has a bit for each place from which a packet came in the last 90 steps. A machine that is adrift speaks to everybody in every step; after 24 steps of that its bits mean the last 8 steps. So at the first attempt everybody knows from before which lines work, in both directions, and no time is lost with asking; from the second attempt on they know what works now.

**The choice** (`pick.blood`, checked; the proven code names whoever has the newest tick, whether they reach anybody or not):

1. Those who count: heard in the last 8 steps, they are adrift too, and they have not said goodbye. Nobody asks alone: they must be enough together, by their own say or by the words that they hold. Whoever has no say counts with those words as well (new): they came a moment ago or were too slow for a say, and somebody who left has given them theirs *(measured: random matches, seeds 5785, 2252, 6538)*.
2. Somebody can be named if their `fit` is not 0, if they have a chair (new), and if enough of those both hear them and are heard by them. Whoever was sent out a moment ago speaks on for a round trip. As the next room they would be gone at once, and a word given to them nobody could give again *(measured: random matches, seed 172786: the host sent one of two guests out and left four steps later)*. Until the rule has changed their own word still counts for others. They need not reach everybody, but enough to settle a tick. The words that all of these hold count as well, as in rule 5: those that are only lent if the one who is to be named knows at least their `need` (new). Else somebody is named who can never begin. Whoever has no say can be named only if nobody who has one can (new): perhaps they alone have the last ticks, or know enough for a word that is lent, and cannot hand on what lies before the world with which they came in *(measured: random matches, seeds 2254, 3257)*. In the new number they have a say like every room.
   Whoever misses the world of a room says `fit` 0 only as long as it can still come: they are not adrift, or they hear somebody who knows more and can hold the room themselves. When all of those are gone, what they have is the best that is left (new). Without this four machines waited for ever for a world that nobody had any more *(measured: random matches, seeds 68406, 86022)*.
3. The best of these: first whoever may not be stopped at any moment, then (new) whoever has the newest list, then whoever knows most, then the better home (a program without a player, a program, a page), then the lower place.
   Without the second point somebody took over whose list lacked a newcomer, although others had the new one: the newcomer had no chair any more, or stood still for more than two seconds *(measured: build-room-core-1)*.
4. At the first two attempts the equal best take turns, from the third on all who can. What the chosen one lacks, the others send.
5. If nobody can, nobody is named. All stay adrift, and look again in every step.
6. Whoever is named, lacks ticks and may no longer take them by rule 4, names at once the one who has them, with a say or without. Waiting would not help: it could never begin *(measured: build-room-core)*.
7. No packet of mine may bring somebody, who is heard, the ticks that I have and they lack: they are too far behind for rows, or in an older number and the rows up to the first tick of mine do not fit into one packet. Only a room sends a world, so they can never begin while I am there. For me their `fit` is 0, and when I have said yes to them I name somebody else at once (new), unless I have heard their room under that number (4.6). Without this 8 players waited 80 steps for a room instead of 36 *(measured)*.

Each machine chooses for itself. If two choose differently, the higher number wins and the room changes twice.

What the breaker found with the old choice, and what has to come out now: four players, one direction between two survivors dead: 1 to 5 of 200 matches went on, with 8 or 9 useless numbers in 300 steps (its case A, `p-deaf4`). Now the third survivor is named, who hears both. Four players, no line between 1 and 3, and only one of these two has the last tick: 2 of 200 (`p-middle`). Now 2 is named and gets the tick sent.

A guest that loses every line to the holder, but not to the others, stands still until one is back. The room does not move for it. That is why the ways keep more than one way open for each pair.

**So a holder that goes looks at the lines first** (new). Of those who have a say and may not be stopped at any moment it names whoever reaches the most of all whom it still hears, in both directions; somebody who has only just come and waits for the world counts among those as well. Only then come the better home, the list and the knowledge: a list and ticks it can send along (6.6, point 2), a line it cannot. One room went to the first who had the newest list, and somebody who had no line to that one stood still for good, although a third one reached both *(measured: random matches, seed 972590)*. After a crash it stays as in point 3: nobody is there who could send along what is missing.

**The room moves by itself** (new):

- `Hidden(true)`: `fit` is 1, and the holder names somebody better at once, if there is one.
- A better home than itself has been heard without a gap for 300 steps: a program instead of a page, a program without a player instead of anything.

In both cases every member in its number counts, and the home comes before the knowledge. The holder says yes to the new number, its room ends, and it stays in the match as a guest. From then on it waits for that room like anybody who has said yes, also when nobody but itself had a say (new): somebody who has just sat down may get the room and crash with it, and then this machine has to take it back *(measured: random matches, seeds 4576, 13456, 14585, 14901, 15291, 18238, 19921)*.

In both cases it moves only when it has been here for 40 steps (new). It may have come because the player of the holder before sits down at another machine (5.3), and that one has to have knocked here before it goes back.

## 6.6 Goodbye: a word that is given away (new)

In the proven code whoever leaves waits up to 90 steps until the others can do without it. That is why two players stood still for good, 200 of 200 times, when the goodbye fell into a silence of 10 steps (breaker, `p-goodbye`), and why a page that is closed cannot say goodbye at all. Here a machine that leaves gives its word to another one.

1. **To whom.**
   - A guest: to the machine it last said yes to, as a rule the holder.
   - If it has not heard that one for 8 steps, the holder may just have crashed. Then it first goes on like anybody who is adrift, with `fit` 0, and gives its word to the first machine that it says yes to and hears; after 90 steps to the one that it heard last. `play` waits up to 1.5 s at the end then, and only then. A page that closes cannot wait: it gives its word to whoever of those heard in the last 8 steps has the most ticks, and stands in the same history; else to the one of that history whom it heard last, within a second (new). Guests say something to each other only every half second, while somebody who is lost speaks in every step and can use the word only when they have come over *(measured: random matches, seed 483)*. Of the one it last said yes to such a silence says that they are gone. If nobody was heard in the last 8 steps, or nobody who could use the word, it is for whoever was heard last, also for somebody who has just got a chair and has not said yet that it is here (new): the world is on its way to them, while somebody lost who is silent sleeps or is gone *(measured: random matches, seed 13655)*. Whoever stands in the same history and says `fit` 0 only because they lack the list counts there like anybody who has it (new): the list goes along with the last words (point 2). Without this a room gave its word to somebody lost who had missed two changes of the room and never came over. The only other one had every tick and lacked just that list, and both stood still for good *(measured: random matches, seed 903498)*.
   - Whoever reads that they are out (`NO`, 3.3) or sees it by a newer list gives their word to the one who says so (new): that one is there, although it has long spoken to somebody else on this chair *(measured: random matches, seed 483)*.
   - Whoever comes back into the same match with another life (3.3) gives the word of the one that they were (new), in the step in which they move in, over the same lines and beside what they say from then on. A room may give a chair to somebody else, or to the same player once more, in the round trip in which the first tick of its number still needs whoever sat there. Nobody else can give that word, and the room stood still for good *(measured: random matches, seed 17472)*.
   - The holder, and a guest whose last yes was for itself: to whomever `pick` finds among all who stand in its number, first whoever reaches the most of the others (new, 6.5); if that is nobody, to whomever it heard last that has a chair. It names that machine under a new number and says yes to it itself.
2. **What it says.** Its last words are its ordinary packet with `heir`, and from then on `num`, `state` and `first` never change. It also sends its heir the ticks it lacks, and the list, unless that one has made it itself or it is from another history (5.8). Not only the holder does so (new): when nobody holds the room, nobody else may be there to send that list, and an heir who lacks it does not know who leaves and drops their last words *(measured: random matches, seed 30392)*. If a newer world is on its way to the heir than the one it says it has, the ticks go out twice, from the one and from the other on: from before the world that it takes it can read nothing (new). That world counts no more if this machine has gone back behind it since, to follow another room. Nor does anybody get a world any more that it packed as the room after that tick (new) *(measured: random matches, seed 109531: the world of the room that followed had been spoiled, so this machine went back and could not go over, and when it left it sent its old one)*. If the heir stands in an older number and one packet does not hold all rows up to the first tick of the present one, whoever held that number sends it a world of up to 15 pieces instead, one piece in each step, and the rows after it (new). Has it gone back behind that first tick itself, it sends none: nobody can come into a number with less. Whoever held the number it stands in sends everybody else the ticks they lack as well, one packet each (new): if only the heir had them and does not hear this, nobody could give them to it. It says so to everybody in every step, also to anybody else with a line (new): they may have come while it heard nothing, know it by their own list, and can hand its word on. Without this a machine that left in the very step in which it woke up told nobody who was there, and those who were left stood still for good *(measured: random matches, seed 45168)*. Nor does it help to know that somebody was last heard in another match: a machine that had heard nobody for two seconds left, and the one who might have handed its word on had come over from there meanwhile *(measured: random matches, seed 150389)*. Only those of the match into which it goes hear nothing of it: they would take it for somebody who is still in the one before. The first time it says it twice (new): one packet alone nobody believes (point 4), and in the next step it may be asleep, or its program gone. Without this a machine that slept right after leaving had said it once in its half second, over a line that lost nothing, and everybody who was left stood still for good *(measured: random matches, seed 74505)*. The world of another match and the word that it is out there may come at once, after a sleep say. Then it leaves two matches in one step, and before the lines to the first one end it says its last words there twice (new). Without this whoever was left there heard only the end of a line and waited for that one word for good *(found beside random matches, seeds 15705, 71154 and 86825)*. It says so until the heir answers `NO` with `Goodbye`, "I have your word", at most 30 steps. The heir answers each of them once in a step, however many of their last words have come (new): after a sleep all are there at once. `play` waits for that at the end, at most half a second by the clock, because a sleep may last twice as long as it was asked to. If the machine fell asleep before it had said it once, the half second begins when it wakes up (new): for the others its last words are only late, but they may have waited for that one word all the time. Then the room calls `part(peer, .Goodbye)` for everybody of that match who has no chair in its new one; of those who were not on its list, only for whoever has spoken of that match. Whoever wants back in at once may be given a chair there while others still hear its last words (new). Then its lines stay: the goodbye would count for the new stay, and only the holder would have a line to it. And it asks those others for the world only once the last words are over, so nobody gets two packets of a kind in one step (4.1) *(measured: random matches, seeds 45234, 83321 and 90231)*. Nor does it close the lines when it was out by the list of a newer number and goes back by itself (3.3, new): it knocks over just these. The same holds for the line to whoever speaks of the match for which it has set out by itself since (new): it does not knock over a line on which it is saying goodbye, so the first knock comes right after that. Without this it closed the only line there, called for ten seconds in vain, and in the match where it stood the others had meanwhile got no line to it either, because by the ways it was at the other place *(measured: random matches, seed 786221)*. A page says it three times at once and is gone. Whoever leaves while they are stuck says the same, though as a rule nobody hears it.
   - **Others hand them on** (new). The heir may hear nothing of whoever leaves, while others do. Then all of them said yes to the heir, and stood still for good for want of one word *(measured: S10 in storm-found.md)*. So whoever has heard last words sends them to the one who has to take that word in a `PASSED`, until that one's `speaks` has them. They are as they were, only that `heir` is the one whose word it is now (new, point 4): the one they named may have left without it, and whoever has to take it may not know that. They do so also while their list is from another history (5.8, new): the packet says by its `start` whose words these are, and the heir judges it *(measured: random matches, seed 8510)*. And also when they left out of a number above its own (new), because who has a say there it cannot know *(measured: random matches, seed 394447: a machine that had slept was the only one to hear the last words of the room, and the life that had left had no say in its own number)*. If a machine is stuck and has not heard the one who has to take the word for 8 steps, it sends them to everybody whom it did hear in that time (new): that one may have left in the same moment, and only somebody else knows it. Without this two left for each other, and of the two who stayed each had heard only one of them. Each waited for somebody who was gone, and both stood still for good, although one of them was the next in line *(measured: random matches, seeds 274120 and 366500)*. The same when it cannot tell whose word it is (new): it has never heard of the number in which they left, so it does not know who has a say there, or it has never heard of the one whom they named. Then it hands the words on as they were. Whoever stands in that number may lack nothing but this, that the one who was named has left as well. Without this somebody who had slept through a room had heard both goodbyes and kept them to itself, and the only one who could use the first one waited for the one who had said the second *(measured: random matches, seeds 323887 and 325724)*. For the heir they count like the leaver's own packet, no more and no less: all of point 4 holds. A member with a tampered program can say it of somebody who is still there; that is not defended, like a false `speaks` (3.1).
3. **It stops for good.** After its last words it closes no tick, says yes to nothing and takes no word.
4. **The heir takes the word** as soon as its own `agreed` is at least the leaver's `num`. From then on its packets carry that life in `speaks`.
   - An heir that lacks ticks which it may still take says yes to the leaver's number only when it has them: after its yes they would count no more. This happens when somebody comes or goes, the holder asks everybody again, and leaves before that has gone round. Without it everybody stood still for one to seven seconds in 4 to 5 of 100 such matches *(measured: build-room-core)*. A yes may always come late, so the model has it. It waits only as long as it hears whoever left, 8 steps more at most (new): after that nobody sends it those ticks before there is a room again, and for that the others may need the word. Then it takes the word as a lent one, see below *(measured: random matches, seed 483)*. When the holder leaves, everybody else waits for its last ticks in the same way (new), but not once the heir asks for itself.
   - **A word may be only lent** (new). An heir that has said yes to somebody else may never take the leaver's last ticks any more (6.3, rule 4), while somebody else has them. So it takes the word also when it knows less than the leaver did, `rank(term.num, confirmed)` below the leaver's `rank(state, first)`, and keeps that rank with it. As long as it knows less, the word is *lent*: its bit stands in `less`, and that rank in `need`, for each such word its own (new), also in the heir's own last words. A lent word counts only for a machine that is to hold the room and knows at least its `need`: it begins with everything that the leaver had. With one number for all of them, the highest, a word that nobody could use any more took the others with it. Two were left, and one of them had the words of three and had said yes to the other. That one knew as much as two of the three, and with their words it was enough. But the third had known one tick more, of a later room, so none of them counted, and both stood still for good *(measured: random matches, seed 140711)*. It never counts for the heir itself. And the heir does not answer "I have your word" yet, because the leaver still sends the ticks. Once the heir knows as much, the word is like any other, for good. Without this all stood still until somebody pressed *(measured: seeds 1608 and 1793, S22 in storm-found.md)*, and with any part of it left out two halves go on *(measured in the model)*.
   - Two packets in a row have to say goodbye before anybody believes it: a single one may be spoiled. Late ones of the stay before are known by their life (3.1), so the first words of a stay may be its last: whoever comes in while a page closes hears nothing else of it (new). Whoever has said yes to somebody who left is adrift at once. But the heir first takes the word, and then looks whether it is adrift (new): both packets can come in one step, and before the last ticks. As one who is adrift it would begin as after a crash, wait for nobody's presses (4.7), and give a say only to those heard in the last 8 steps.
   - **Whoever hears last words of somebody who is not on their list keeps them** (new), with how often they came: those of at most eight, and only for this match. They sat down while this machine heard nothing, and when the list comes that says whose words these are, nobody may say them any more. If somebody has a chair there with this start and this life, and one of their ids was proven on that line, the words count from then on as if they had come only now: a packet may always be late. Words that somebody else has handed on need no id, but they are for the chair at the place that the packet says. If it is whoever hands them on who is not on the list, these words are kept as well, and count as often as they came, as soon as one of the ids that were proven on that line has a chair here (new). That may be the chair of another start of their game or of another machine of theirs, and it may be free by now, but not when they were sent out or banned. Without this somebody whose game had started again handed on the one word that was missing, nine times, to somebody who had never got the list with their new chair, and nobody was left who had it *(measured: random matches, seed 917504)*. Otherwise nobody believes them; for the words that they had from others see below. Without this a word was lost that only a newcomer had heard: they handed it on for half a second to an heir who did not know them, and crashed four steps after the list had come *(measured: random matches, seed 67608)*. Without this somebody who had heard all of them forgot them, while the heir had got one of three, and everybody stood still for good *(measured: random matches, seed 55566)*. On the way back into the same match a machine hears nothing else, but last words it hears all the same (new): they are said for half a second only, and it may be the only one who hears them. And by the list that says whose they are it may have another life itself. Then it cannot go on with that list, but hands the words to whoever showed it (3.3) *(measured: random matches, seed 320815)*.
   - Two may leave in the same moment. If the heir has left without the word, it is for the lowest place with a say in the leaver's number that has not left without it as well. **Where that one stands does not matter** (new): who has a say in a number never changes. It may have gone on into a newer number before the last words came, or still be behind and only have heard of that number. So each machine remembers the last eight numbers in which it stood, with whoever has a say in them, until it goes over into one where it knows nobody (5.8), and the newest one of which a room told it, if that is of its own history or grew right out of it. Without this the word was for nobody, although the one whose it is had heard it. It had gone on with a room that crashed soon after, or was still behind, and everybody who was left stood still for good *(measured: random matches, seeds 22870, 34007 and 51299)*.
   - The last words name a person, by place and life, not a chair (new). Whoever was cut off for a second may still know the one before at that place, who has left too. With the place alone they took a word whose heir sat there and was well, waited, named themselves and began: two rooms for good after one second of silence, on real cores and in the model *(measured: the review of agree, M3 in storm-found.md)*. So `heir` has the life as well, and "the heir has left without the word" counts only if the life that I know there is the one named, and somebody new takes no word that was meant for the one before them.
   - Whether somebody left without the word is seen in their last words: `state` is the leaver's number or an older one, `speaks` has nobody at the leaver's place, and the leaver had a say in that number or the one before. Everybody else counts as one who had it: whoever left out of a newer number may have used the word and forgotten it, a word without a say may be forgotten at once (point 6), and of two lives of one place `speaks` shows only one. Without any of the three a word is used twice, and two halves go on *(measured: build-agree)*. The price: such a word is lost, and whoever is left may have to press (6.8).
   - The chair may have somebody else by now (new): the same player at a second PC, or they themselves, back at once. As long as the old life has a say in the rule or the rule before, its last words count all the same, from its `start` and one of its ids. Without that the others lacked a word for good that they had all heard *(measured: S11 in storm-found.md)*. The same goes for whoever was named, and for everybody at a lower place than the one whose word it is (new): whether they had it say their own last words, whoever has their chair by now. Two guests slept while their players got their chairs again at other PCs. When the two woke up they left one after the other, each with its word for the other one. So neither had the other's, and both words were for the program that held the match. It could not tell, because both chairs had somebody new, and stood still for good *(measured: random matches, seed 271374)*.
   - The heir may never have known whoever leaves (new): it came when they were out already. So whoever leaves says its own word in `speaks` as well, and that says which place they had; but not when their list is from another history, because there somebody else may be meant by it, and not when they have the word of somebody who sat there before them: of two lives of one place `speaks` shows only one. The heir counts it when their `state` is the number in which it stands itself, or comes to stand later: there the same place with the same life is the same person for everybody who has a list that counts (5.8). The same people have a say in every number of one line, and in the line right before it (new). So their `state` may also be the first number of either, which the term names, or another one of which the heir knows the line, because it was there itself. Without this the word was lost of somebody whose chair had gone to another machine of their player: the heir had it, forgot it when it came over into the next room's number with that room's list (5.8), and when that room handed it on once more it did not know whose it was. Both stood still for good *(measured: random matches, seed 388093)*. It does not count it when it knows somebody else by that place and life, nor when `less` says that this is a word that they have only lent. All of this holds as well when somebody else hands those words on, and when the heir has this very chair by now. Without it somebody whose chair had gone to another machine of their player gave their word to somebody who had heard all of it and did not know whose it was, and everybody stood still for good *(measured: random matches, seed 34457)*. Or, for a life that has a say there, the words are handed on by somebody who stands in the heir's own number and has the newest list (new): they know who had which place in it, wherever whoever left had stood. A room had begun with a word that somebody else had. On the way into that room they forgot it (5.8), and by its list they could not tell any more whose it was, because that chair had gone to somebody new. So nothing was ever settled there, although six others had heard those last words and handed them on all the time *(measured: random matches, seed 293763)*.
   - **They may have the words of others, although no list here has them** (new): a room gave them a chair and crashed before the heir had that list. Their own word is worth nothing then, because nobody here gave them a say. But the words that they had are for the heir as from anybody else who leaves, with `less` and `need`, and it says yes to their number as well. This holds if their player has a chair on its list, or had one there and was neither sent out nor banned (new: an older room may have let them in again, 3.3), so that one of its ids was proven on that line, or if somebody who sits here hands on what they said: nobody else could be believed (3.1). It has to know the number in which they stood, among the eight that it remembers, because in another history the same life may be somebody else's. And it takes none of these words when somebody with a say in that number has their life whom it does not know: that could be them. It could not say that it has their word, and by its own last words it would look as if it had left without it. Then somebody else would take all of them once more. Nor does it when they say that they are somebody whom it knows otherwise. If they stood in an older number, in which they had no say yet, their own word may be among these: they say it in `speaks`, and it counts by the rule of this machine. Without this a player sat down at a second PC by the last list of a server that crashed; the first PC gave its word to the second, and the second one to the only one who was left. That one had never heard of the second PC, dropped the one word that it needed, and stood still for good *(measured: random matches, seed 262)*.
   - The price of all this, one press each: nobody who is there has heard the word; the heir has crashed or come back as another life; the heir has left without the word, and nobody with a say is there; nobody who is there has the leaver's last ticks; or the heir is somebody whom only an older room let in (new, 3.3), and nobody who is there has ever had them on a list: they could be anybody (3.1).
   - A word that was only lent costs the same (new). If the heir leaves and the next heir has crashed, the word is lost, although whoever has the leaver's last ticks may still be there: that the first heir had it is seen in its last words, so nobody else takes it. And if it comes along with somebody who knew more than anybody who is left, nobody can use it: they may have used it themselves *(measured: random matches, seed 668)*.
5. **What the word is worth.** Whenever the heir says yes, the leaver has said yes. When the heir's packet has `num == state`, the leaver has the ticks that the heir has, in rule 6 and in `had` of rule 5. While the two differ, the leaver has nothing new.
6. **The end of it.** The heir forgets a word when neither the rule nor the rule before has that life, and only if it knows at least as much as its owner did (new). Whoever knows less has an older rule, and cannot tell by it that the word counts no more: perhaps it never heard of the rule in which it still counts. *(Measured: the review of the lent word. Five players; C misses the room in which E gets a say. A leaves and gives its word to E, E gives both to C, C forgets that of E and leaves too. Then its heir D used the word of A, and B took it as well, because C seemed to have left without that of E: two matches in 22 of 30 moments, on five real cores.)* Nor does it forget it as long as its list has whoever gave it in that chair (new). A room gives a say to whoever sits there (6.4), and it may have done so in a number of which neither of the two has heard. So the heir goes on saying that it has the word, and whoever stands in that number can count it. Once the chair is free, or has somebody else, nobody gets a say with it any more. The list of another history does not tell who sits where (5.8), so by that one the word is forgotten. Without this a newcomer gave their word to somebody who forgot it in the same step, because no rule there had that life. But the room had just given them a say in its next number. It crashed, and two who were enough with that one word stood still for good *(measured: random matches, seed 56695)*. If the heir leaves, all words it has go on to its own heir, each with what its owner knew: the rank of whoever leaves now, or the `need` that they say of it if they had it only lent. **But out of an older history than the one right before the heir's own such a word does not count** (new): it says only a place and a life, and there the same life may have been somebody else's (5.8). A room gives somebody a seat with its last change, and only one of those who are left ever hears that. The next room goes on without it, and the one after that, at the place of the first, finds the seat as it was before and gives somebody new the very same life. Whoever slept through both and leaves then brings the word of the first one, and it counted for the second one, who is well: so two halves could go on, each with that word. For the number it goes by the `state` of whoever leaves, and for a word that they had only lent by its `need` *(found by reading; no random match has hit it, and in 12,000 of them only two such words were of somebody who counted here)*.

A group of lives goes through `Rule.of` before it is put together with another one with `|`; two lives of the same place would make a third one.

Why it is safe: a match with a given word is a match in which the leaver is still there, and does only what any machine may do at any time: it hears the words that its heir has heard, and says yes to what its heir has said yes to. 11.5 says what of it is proven in the model. Each condition in points 3, 4 and 5 is needed: without one of them two halves go on after 5 to 7 steps (measured in the model).

With two to four players the heir and the leaver are enough, and the new room begins with the packet that brings the goodbye. From five on one more yes is needed, that is a round trip, in which everybody runs ahead.

The chair of whoever left is free from the next change of the list on, and their seat `Empty` at once. **A new room leaves its list alone until it has settled its first tick** (new), a round trip after it began. Whoever comes over while the marks differ counts nobody until the new list is there (5.8), and if the heir went in that round trip, nobody could be named: with five, six and seven players the match stood still for good every time *(measured: build-room-core-1)*. A knock waits as long. The same when only `Left(peer, .Goodbye)` came and no last words. `Left` for any other reason changes nothing: the chair stays theirs (5.1, line 9).

## 6.7 What comes out

| What happens | What follows | Basis |
|---|---|---|
| The holder crashes, 3 or 4 players | The match goes on, after 43 to 55 steps at 120 ms. No picture stands still up to 200 ms round trip | measured, breaker, `p-distance` |
| The holder crashes, 5 to 8 players | The same in 94 to 97 of 100 crashes. In the others the room changes twice, and a picture can stand still, for at most 45 steps | measured with 32 ticks ahead, breaker, `p-stand`: 600 crashes with 1, 5 and 20% loss, at most 72 steps. 28 more ticks ahead make 44 of that (reckoned). At 120 ms with 1% loss all of 400 matches went on, and nobody's picture stood still for more than 2 steps (measured, the rows of 11.7) |
| The holder says goodbye, 2 to 8 players | The match goes on, no picture stands still | measured with a given word, 150 seeds for each test of 11.2 (core). With the old way of leaving: 1,200 hand-overs (moves), 2 to 8 players (breaker, `p-farewell`) |
| Everybody leaves, one after another; or all but one of 8 in the same step | Goes on with the rest until one is left | measured with a given word (core). With the old way 899 of 900 (breaker, `p-exodus`) and 60 of 60 (`p-atonce`) |
| Somebody leaves, and the machine that took their word crashes before a rule without them is settled, one or two round trips later | Their word is lost with it, so one more is missing: of four, two are left. They stand still, and one press of either takes both on (6.8). The same when two leave at once and the machine that is to have the word has crashed | measured, core: 13 of 75 matches of four in which the holder crashed within half a second of a goodbye. No rule can give it |
| A guest crashes, leaves, or sleeps | The others go on | measured, moves |
| One crash after another, from five down to two | Goes on each time | measured, 1,000 matches (moves, "again") |
| The successor crashes in its first step, 4 players | Goes on in 191 of 200, from its second step on in 200 of 200. 5 to 8 players: always, after at most 121 steps | measured, breaker, `p-twice` |
| Two players, the holder crashes, or the line breaks | The guest cannot tell one from the other. It stands still, and after a second its player may play on without the other one (6.8). If the line comes back, it is in the match again | measured, 60 of 60, also after 10 s (breaker, `p-allback`) |
| Two players, the holder crashes and starts the game again | Both are back in their seats by themselves, in a new match with the same world (6.8) | new. The proven code stood still for good, 60 of 60 (`p-allback`), and so with 3 players when both guests come back, and with 4 when the holder and a guest do |
| Three players, both guests crash within 66 steps | The holder is held up, and nobody is left whom it hears: its player decides, or both come back (6.8). A program without a player waits for them, and begins again for whoever comes | measured that it stands still, breaker, `p-guests`; the rest is new |
| Four players, a guest crashes and the holder less than 72 steps later | Two of four are left. They stand still; one press of either takes both on (6.8) | measured that they stand still, 40 of 40 (`p-pair`); the rest is new |
| Three players, one was silent for more than a second, and the holder crashes before they are in the rule again, about 20 steps after they are back | The same | the same (`p-away`, `p-hiccup`, `p-restart`) |
| The holder crashes 10 steps after a third one joined two | Goes on in 15 of 40, 20 steps after it in 40 of 40 | measured, breaker, `p-third` |
| All lines are dead for two seconds | Goes on after at most 116 steps | measured, breaker, `p-silence` |
| The holder crashes, and a machine is 400 ms or more away | In the proven code 23 of 40 matches of four stood still for good at 400 ms, all 40 at 500 (breaker, `p-onefar`). With patience the second or third attempt is long enough (4.6) | measured that it fails; the cure is new, reckoned |

## 6.8 When too few are left: a new match (new)

A match in which not enough are left can never go on. But whoever is cut off cannot tell that from a line that is down: perhaps the others play on without them. So no program opens a match by itself as long as that may be (decision 10). The machine stands still, says so, and is back in its seat as soon as a line is.

**Stuck** is a machine that is adrift, waits or is held up, when nothing has come forward for 60 steps, counted anew after a sleep. Its player reads "The line is down. Trying to get back in ..." (`Retrying`).

**When a new match is opened:**

1. **The player says so.** The game offers "Play on without them" while the status is `Retrying`, and calls `play_on`. It happens at once. If the line is back by then, nothing happens. `leave` is something else: whoever leaves goes alone, stuck or not.
2. **It is certain that the old one is over.** Somebody who has a chair started their game again on the same PC, so their old program is gone for good, and its word with it. Now they knock here with another `start`, of which the upper half is the old one (new). With another upper half too, only the person is the same: they sit down at a second PC, and the first may be asleep with its word. That proves nothing, and a player has to press. `there` is, for each place, the life that the list knows last, also when the chair is free by now (the word of whoever left may be with somebody), but not that of somebody who knocks like this, or who has said goodbye. The word of whoever said goodbye is with their heir (new), and counts as long as the heir is not gone in the same way, or has left and given it on. That is so whether they knock here again or play somewhere else and never come back: nobody waits for them. *(Measured: five real cores. A gave its word to B, started again and knocked at C's; C opened a new match, and B went on in the old one.)* If `term.over(counts, there, older)`, this machine opens a new match by itself. `counts` (new): enough may have the first tick of its number, or may still get it, and then the rule before that one does not matter any more (6.3, rule 5). Whoever is here and has that tick can still give it to all the others. If nobody who is here has it, those who are gone may have had it, and may have told somebody, if they are enough in both rules. *(Measured: random matches, seed 9511. Two of three who were there could go on, and the third opened a new match.)*

   **The word of this machine is for nobody** (new). Whoever is here and stands in an older number may have the yes of somebody who has started again since. With it they can begin a room there, and with my word they could settle a tick in it. So the heir in my last words is somebody who has started again, and has not said goodbye before. Their old program is gone, and nobody else takes what is for them. *(Measured in the model of the agreement: of a hundred million random stories 11 had two matches, and now none.)*

   **Nobody in an older number can go on without mine** (new). Whoever is here and stands in an older number never had a tick of mine, and by rule 5 of 6.3 they may go on as if it had never been. So the match is over only if they are not enough by themselves either, neither by the rule of my number nor by the one before. `older` is their lives, with every word that they have or may still get. Else nobody opens anything: they go on, and I follow them. If one of them takes ticks of my number, it stands in it too, they are not enough without it any more, and somebody opens. *(Measured: random matches, seed 31483: B stood in number 9, and of its rule two had started again. A, C and E stood in number 4 and were enough there. B opened a new match, C and E followed it, and A went on in the old one with their words. With that rule 691 of ten million stories of the model have two matches, and now none.)* The price: if they are enough only with a word whose heir has crashed, a player has to press.

   Six conditions:
   - It is stuck.
   - Its list is the right one.
   - Nobody has left a moment ago: whoever has left was heard last 60 steps ago (new). With their last words they may still give somebody a tick, or their word. And they may have opened a new match in that moment: then its list is on its way.
   - The knocks have gone on for 60 steps.
   - It has waited 60 steps more for each stuck machine with a lower place that it hears, so that one of them goes first.
   - Nobody is missing (new). Each life of the rule, and of the rule before, is mine, or one whose word I hold; or that of a machine that is stuck, stands in my number or an older one, and was heard in the last 8 steps, or one whose word it holds (in both cases a word that is only lent counts only if I know at least its `need`: its owner may have stood in a number of which I know nothing, new); or its last words name my number or an older one; or its owner started again and knocks here, as above. Whoever stands in a newer number than I may have a rule with somebody whom mine does not have. Somebody without a chair here can speak of a newer number too, as the room or, when they came while this machine heard nothing, only as a player who stands in it: that counts only if it is one that there can be (6.3, rule 1), and only as long as they have a line here (new). Without the player's word a machine that had slept opened a new match two steps before the list of somebody who had come meanwhile was there, and that one stood still for good *(measured: random matches, seeds 34070 and 58597)*. Else one packet of a stranger would keep everybody waiting for good. Without this it is not certain: the match may have gone on to smaller rules meanwhile, with somebody whom this machine does not reach. The price: if three of four crash and two of them come back, the one who is left has to press once.

   **If it was a program without a player** (new), it seldom looks for its old match: it stands there again, empty and with the first world, and answers whoever speaks to it with the number of its new match. By its start and its id it is the one that had the last chair here. If the six conditions hold with that instead of a knock, and nobody knocks here, this player goes over to it like after a `STRANGER` (3.3), and says nothing here any more. It has to be heard now, in the last 60 steps (new): the line of a program that is gone stays open for a minute, and the last word on it may be about a match that is long over. A server had fallen over twice, and the last one who was left went for the match of its first program, where nobody was any more. On that way their player could not even press *(measured: random matches, seed 802069)*. So the only player on a server is back on it by themselves, a second or two after it stands again and there is a line. If anybody else might still go on with the match, a person decides, as always. (Two guests of a server that crashed go on without it: 6.5.)
3. **Nobody else is left** (new). Then there is nobody whom this player could wait for, and it goes on without a press. It is stuck, its list is the right one, and all of this is true:
   - Everybody else who has a chair here, or a say in the rule or in the one before, has said their last words (believed as in 6.6), or has started their game again on the same PC and sits here once more. If they did both, their last words count (new): their word is with somebody. Whoever has a say, but no chair any more, counts like anybody else.
   - Whoever was sent out while they had a say counts like anybody else. They may not have heard it, and may go on: alone they may not be enough, but they may have been given words of which this machine does not know, and by the rule before they may be enough. *(Measured in the model of the agreement: with a rule that asked only whether they are enough by themselves, 14,672 of ten million random stories had two matches.)* Once they have a say in neither rule, they do not matter any more.
   - That is the rule of the newest number under which anybody stood, by what they said. I need not have followed there, but I must have heard its rule from its room. What somebody without a chair here says of a newer number counts as in point 2.
   - Each of them gave its word, and its last yes, to me or to somebody who has left too, and so on from one to the next. *(Measured in a copy of the model of the agreement: ten million random stories, a new match in 1,578,064 of them, and the old one never went on. Without this it did.)*
   - The last of these last words are 60 steps old. Whoever left may have opened a new match in that moment, and then its list is on its way. The same goes for the words of somebody whose chair has somebody else by now.

   The new match begins with the world that this machine has, also when it lacks ticks that the others had, or when its world is wrong: with nobody to compare there is no right and no wrong. While somebody else is there who can use the word, the word and the room are theirs, as always. Somebody who only fell silent still counts as missing, and the player has to press.
4. **A program without a player** begins again with the first world, an empty list and the door that it asked for itself: a guest who had the say while it was not heard may have closed it since. It does so when the last seat is free, and whenever it leaves a match, also when its world differs or somebody in the match says that it is out (new).

   **When it hears nobody with a seat** it cannot know whether they are gone or its own network is, and they play on without it. So it waits for them, as long as a seat is kept anywhere: 18,000 steps (new). *(Before, it began again after 600. A server whose cable was out for half a minute had a new, empty match at the same link after that, its two guests played on without it for good, and every friend of theirs was led into the empty one. Seen with the whole game over Steam, over the meeting server and by address.)* From the 600th step on
   - nobody new gets a seat there, or they would sit beside somebody who may never come back, and read "The line is down". Whoever had a seat and knocks, because their game was started again, gets it only if the match goes on with this machine alone, as it does with one guest: else they would wait there for good for the others *(seen: two guests crash, and one is back)*;
   - its sign counts nobody in, so that whoever searches does not read "The match is full.". The ids stay on it: the ways keep calling them, and none of them counts it as alone. Not while a guest holds the room or has shut the door: then the sign stays as it is, and so does the door, for as long as the seats are kept;
   - it begins again as soon as somebody whom it lets wait has knocked for 360 steps without a pause of 60. The ways of whoever has a seat call at least every five seconds (`ways.md`). So if the lines are only just back, one of them is heard before that, and all is as it was.

   Within the first 600 steps nothing of this is so: whoever comes then sits down beside those who are missing, as in every match, and may have to press "Play on without them".

   The rest is as before. A server calls `admit` once, when it starts. With the door of somebody else, or with none, it would turn everybody away until it is started again. A player who was away for longer hears `STRANGER` and comes in again (3.3). Whoever is sent out as the last one hears of it with the number of the match that they are in, although the program is in another one by then (new). They read a `NO` only about their own match, so with the new number they knocked at nobody for good, when the first `NO` was lost *(measured: random matches, seed 6827)*.

```blood
/// Whether a match can never go on, when only the lives in `there` can still say anything: nobody could settle a tick of this term,
/// or begin another one, any more. `counts`: enough may have its first tick, so that nobody needs the rule before it any more. Those in `older` may go on without this term.
fn Term.over(t: Term, counts: bool, there: [u64], older: [u64]) -> bool {
    (!t.rule.have(there) || (!counts && !t.before.have(there))) && !t.rule.have(older) && !t.before.have(older)
}
```

Why 60 steps of knocking: a program that has just started reaches everybody of its old match whom it can reach at all (part 0, point 13). A room that still runs answers its first knock with the list, and then it stops knocking here. For the same reason a holder that is stuck answers no knock before it has gone on for 60 steps; after that it gives chairs like any holder. `Left(peer, .Goodbye)` proves nothing: whoever slept finds an old goodbye in the queue, and the word went to somebody they have never heard of.

**What happens.** The machine says its last words to the old match like anybody who leaves (6.6), in the second case for somebody who has started again. Then it opens another one: a new `game`; a first number with itself as the only one in the rule; the world as it stands here, with its guesses; and the same list, with the old `game` as the newest of the last four numbers that it came out of. Everybody else keeps their chair, and their seat is `Away`. As long as somebody with such a chair has not come, the holder sends them the list every 16 steps, if there is a line to them.

**Who follows.** Nobody has to press anything a second time.

- Whoever is stuck, and gets a list that has the `game` of their own match among those four numbers and their own chair in it, knocks there and has their seat back by 5.3.
- Two may press in the same moment. Whoever gets the list of a match that came out of the same one as their own goes there if its `game` is the lower number, but only in the first 600 steps of their own. If whoever holds that match has no chair on the list here, they go there also when it is the higher one (new): those will not come here, because they had said goodbye before this match was opened.
- Nobody goes back into a match out of which their own came, not even if both came out of a third one (new): whoever is stuck there comes along. Without this one of two opened a new match, got the list of the old one and went back, while the other one was on the way into the new one. Each knocked at the other for good, and nobody answers while they are on the way themselves (5.1) *(measured: random matches, seed 942238)*.
- Everybody else drops such a list. Whoever is not stuck has no reason to go.

**What it means.** This is another match. If the others did play on, there are two from now on, and they never become one again; that is why a person decides it. It is no breach of 6.1 a: packets carry the number of their match, and the two never mix.

**What is left open** in the second case: somebody came into the rule after this machine was cut off, so its list does not know them. Now they hold the old match, and can be reached neither from here nor by the person who knocks. The referee of the random matches (11.3) counts that as a fault. If it ever reports one, this is the place to look. The same with somebody whom the list does know, but who had no say yet and did not play when this machine was cut off.

A second thing is open (new): **a packet that is on its way for longer than the wait.** A asks anew and begins the new number, and crashes at once. What it said in its first steps reaches only D, and only after A has started again, has knocked at C's for a second, and C has opened a new match and given its word to D. By that number D is enough with the word of C, and goes on in the old match *(measured: four real cores, and 4 of 20 million stories of the model)*. A way that drops what is older than a second would end it.

# 7. A busy game

The game on the holder's machine does not call `step` for five seconds: its window is being dragged, a level loads, a debugger stops it. Nobody else may stand still for that.

## 7.1 What Blood allows

| Way | Verdict | Basis |
|---|---|---|
| A task of the pool next to the game, both hold the core behind one lock | **Chosen** | `net/busy.blood`, measured with real threads (review of the ground). A fork never runs on the thread that made it, and a task that sleeps gives its place to another thread, so it also runs while the game fills the pool: read, `std/tasks.blood:2040-2054`, `std/rt/sync.blood:10` |
| The room always on a thread of its own, the game only looks | Rejected | Every press then waits for the other thread, a page cannot do it, and the usual case gets the price of the rare one |
| `std.sys.Thread.spawn` | Rejected | It may use only layers without state, and the ways are layers with state (read, `std/sys/thread.blood:9-14`) |
| `par_map` or a `scope` in each `step` | Rejected | They end with `step`. A busy game does not call it |
| The room as a plain value without a lock | Rejected | Then nobody but the game's thread can reach it |

What it costs: `play` needs `std.tasks.Tasks`, `main` provides `std.tasks.PoolTasks`; world, pad and cue have to be `Portable` and `Storable`, which plain structs are; every layer below `Net` has to be `Shareable` (part 0).

## 7.2 How it works

The code is `net/busy.blood`: `stand_in`, `fetch`, `run_errands`, `farewell`.

1. `play` forks `stand_in` in a `scope` and cancels it when the game returns. That ends its sleep, and with it the loop.
2. The stand-in sleeps 8 ms, looks at `core.called`, and sleeps again as long as the game called `step` in the last 50 ms. It costs one lock every 8 ms.
3. Else it does what `Room.step` does, without a pad: fetch, lock, `Core.step(now, mail, .None)`, let go, run the errands. It makes no picture and hands out no cue.
4. The lock is held only for `Core.step`: under 1 ms as a rule, 3 to 4 ms after a crash with 1,000 things (part 10). `Net.next` and `Net.send` are never called inside it. So a busy game that comes back waits a few milliseconds at most.
5. The game's next `step` finds the present: the world of now, and the cues of the last half second.

**What the stand-in presses.** Nothing. It never invents a press. For the ticks it runs there is no press of this player, and what 4.3 says for anybody holds for them too: the last one again for 60 ticks, not one more and not one less, then `Away` until the game is back. The holder's own player is no exception. When the game is back, a guest fills the hole in front of its first new press with the press before the hole, for at most 60 ticks, then with `Default`; the room has decided those ticks by then and ignores it.

**For which ticks a press is** (new). For every tick that is due when the game calls `step` with it. If none is due, for the next one, whoever runs that, also the stand-in: so no press is lost when the two take turns. A guest names in its packets no press for any tick after that, but how many of them it has run (`idle`, 3.5). A press belongs to its match and to its tick: whoever goes into another match has pressed nothing there yet, and a tick that is run once more by the stand-in, because a world has set the machine back, has no press either. Nor has one that came with the room's words before this machine got there, also when its world is wrong and it takes back that it has them (new): a press that waits is still waiting then *(random matches, seed 267422: the referee had it wrong)*.

So nobody else stands still at all, with two players or with eight. The stand-in takes over 58 ms after the last `step`, on a PC with one processor 72, and then looks at least every 53 or 71 ms: 3 or 4 ticks close late, once (measured with real threads for 2 seconds, review of the ground).

**A game that is only slow.** It calls `step` every 40 ms: never busy, each call runs two or three ticks, the others get their words in bursts of three, and their presses are still in time because `margin` counts it. At 60 ms per picture the stand-in and the game take turns, which looks the same to the others. The lock keeps the core whole. What it does not keep is the order in which the two of them hand in news and run errands, because both happen outside of it:

**Two hands, one order** (new; review of the ground). One of the two may be held up inside a way for half a second, while Steam starts, and hand in or carry out something that is old by then. Packets do not mind (3.1). Three things do:

- *News.* `Left(5, ..)` can be handed in before `Came(5)`, and then somebody who is gone for good stands among those with a line, and everything for that player goes to a dead number. No number comes twice. So the last 64 numbers that have left are remembered, also those that stood on the list, and every `Came` for one of them is dropped: there can be two, because once a second everybody is asked again who they are and handed in as `Came`. Whoever has no `start` by the time they are handed in has left already and is not handed in.
- *Signs.* An older sign can go up after a newer one. So the core only notes that a sign is due. Whoever has let go of the lock puts it up: one thread at a time, always the sign as it is at that moment, and at the end that thread looks whether another one has become due. The other thread leaves it to them and goes on, so nobody waits for a way.
- *A sign and a `dial`.* The next `open` ends the way to another match. So no sign goes up from the moment in which `join` is decided until it is over, also not one that was due before. The `dial` goes the same way as a sign: the core only notes the place, and the thread that puts up signs calls it. After every `dial` that found something a sign is due, and it goes up when the way is over, however it ends.

`now` may be a little older than in the step before, because the game reads it before it waits for the lock. The core takes that for no time at all.

**A debugger** that stops the whole program stops the stand-in too. Then the machine is silent, and with three or more players the room moves on after 0.4 s, as after a crash.

## 7.3 A page in a browser

A page has one thread: `Tasks.width()` is 1, and a task made by `fork` runs at once in its place (read, `std/tasks.blood:2054-2056`). So nobody can stand in for it, and `stand_in` returns at once there, or it would run in front of the game and never end. Instead:

1. **The beat comes from a worker.** `requestAnimationFrame` stops behind another tab, and in a frame that was scrolled out of sight; `setInterval` falls to once a second and after five minutes to once a minute; a dedicated worker keeps 56 to 62 a second for seven minutes, in Chrome 159 and Edge (measured, `F/reports/hidden-page.md`). The script (`page/page.js`) calls `frame` once for each picture, and while nobody sees the page for each beat and each packet that comes in. Calls that find nothing due return at once.
2. **`Hidden(true)`** comes when the page goes behind another tab. If it holds the room, it gives it away to somebody better at once (6.5). If nobody is better, it goes on: the worker's beat is enough for that.
3. **No call may take longer than 100 ms.** Whatever loads does so in slices and calls `frame` in between. That is a rule for the game, and one of its tests measures it.
4. **On `pagehide` the script calls the page's `leave`, which is `Room.close`.** The goodbye goes out three times at once, with the page's word for its heir (6.6). Whether a browser still sends what a page hands over in `pagehide` is assumed.

**What is left.** The holder is a page, and it is blocked after all, for example by the browser's own dialog. With three or more players the room moves after 0.4 s, and nobody stands still. With two, the guest runs ahead: at 100 ms round trip it has 52 of its 60 ticks left, 0.87 s. Then it stands still until the page is back. So a block of up to 1.3 s breaks no promise of half a second, a longer one does (reckoned). Nothing can be done about it in one thread; the choice of the home (6.5) is why a page seldom holds a room with a program in it.

# 8. Picture and sound

What a game sees of all this is `world()`, `cues()`, `sure()` and the word `smooth` before a number. Code: `net/picture.blood`. Corrections have not been seen by a person yet.

## 8.1 Between two ticks

The game draws at any pace, the world has 60 states a second. `T` is the newest tick that this machine has run, `part` how much of the way to the next one is over, 0 to 1.

1. **The draft**: a copy of world `T` that runs one tick more, with what this player holds down *now* and the others' last presses. Its cues are thrown away.
2. **The picture** is world `T`, moved by `part` of the way towards the draft.

So the picture is not a tick late, as it would be between the last two ticks: a press shows in the next picture. The draft is made anew for each picture and never becomes a real tick.

While the world stands still because this machine is too far ahead (4.5), `part` stands at 1, the end of the way, and the picture stands with it. If it went on running from 0 to 1 without a new tick, everything smooth would tremble by one tick.

## 8.2 What moves and what jumps

```blood
@net.World(smooth: 60) pub x: f32
```

- A number **with** `smooth: N` lies between the two worlds, if they are at most N apart. A longer way is a jump: a new place after a respawn, or an angle that goes from 6.28 to 0. It then shows the draft's value at once.
- Everything else shows the draft's value.
- It works for `f32`, `f64`, `i32`, for a struct of such numbers, and in lists: entry `i` belongs to entry `i`. So a thing keeps its place in the list as long as it lives. Taking one out of the middle moves the others up, and for one picture each of them seems to slide to its neighbour's place, unless that is farther than N. A game that minds keeps an `alive: bool`.
- In an `Option` or an enum nothing is smooth.

Take for N ten to fifteen times the longest way of one tick: then a correction still fades when a guess was wrong for ten ticks, and a new place still jumps. The sample moves at most 4 a tick and takes 60. A rule of thumb (assumed).

## 8.3 A correction that does not jump

When a guess was wrong, the ticks run again and world `T` is suddenly a little different. The last picture is still on the player's screen. So for each picture:

    mistake = what the last picture showed - what it should have shown, by today's worlds
    picture = the picture of 8.1 + mistake * 0.85 ^ (ticks since the last picture)

Only `smooth` numbers, and only if the mistake is at most N. For an `i32` the fraction of what is left is cut off, not rounded: a mistake of 1 would never go away otherwise. After 6 ticks a third of it is left, after 15 a tenth. The next picture's mistake contains what is left of this one, so nothing has to be remembered but the last picture and its moment.

Because the mistake is measured against today's worlds and not against yesterday's, an ordinary movement is no mistake, and an evenly moving thing stays even on a screen of 144 pictures a second.

After a whole world came or the match was changed there is nothing to compare with: the new world shows at once. A world of the same match that repairs a wrong one (5.6) is faded like any correction.

What it costs for each picture: one tick, four copies of the world, three walks over its smooth numbers: 0.1 ms for 1,000 things natively, 0.2 in a browser (reckoned from the tick and the copies of `spike-rollback.md`).

## 8.4 A sound that happens once

A tick puts cues into a list each time it runs. The room keeps, for every tick it has worlds for, the cues of the last run, and a list of what it has told the game already.

After each step, for the ticks from the last settled one on:

1. Each cue finds itself in the list of told ones: an equal one, in the same tick first, then in the nearest tick, at most 12 away. Each told cue is used only once, so two equal cues in a row stay two.
2. What has no partner is new: the game hears it, unless its tick is more than 30 ticks old. Half a second late, a splash only confuses. So of two equal cues close together one can stay silent (new): a room takes the first one back, the second one finds what was told of it, and the next room puts the first one in again when it is that old. *(Measured: random matches, seed 26561.)*
3. What was told and whose tick is settled leaves the list, and so does what was told and never came true, 12 ticks after the settled ones have passed it.
4. **A confirmed tick is not final yet** (new). When a new room takes it back (6.7), what was heard of it is still on the list and finds itself again. What the new room puts into it is new, and is heard. *(Measured: random matches, seed 41318: the old room had closed a tick without a press and the new one had the press in it, so only two of three were heard. A goal that somebody shot in such a tick would have been silent as well.)* When the machine takes the world of another match, the list of told cues is emptied.
5. When a match of its own begins (after `leave`, or 6.8), what was told of the ticks before its first is never the partner of a cue after it (new). A guess that the old room had not said by then comes true no more, so the press of a moment later is another one. What was told of its first tick and of later ones is forgotten: a world may have put this machine back just before, and then it plays those ticks anew *(measured: random matches, seed 504869)*. The same holds when a whole world comes for the match that it is in: what was told of the ticks before it stays unproven for good, and would swallow a sound right after it. And what was told of a tick after it is never the partner of a cue before it (new): in the same step the ticks before that world may come as well, with a press in them of which this machine never knew. That one took the place of a later one, and the later one was heard twice *(measured: random matches, seed 1308977)*.

So a cue comes once, also when its tick runs ten times, moves by some ticks, or is run by the stand-in. What cannot be taken back is a cue of a guess that was wrong: a bump that did not happen. It is rare and short. **What must not be wrong** the game takes from `sure()`: scores, achievements, the end of a round, a save. Its world is about a tenth of a second old and nobody can take it back. Only whoever has just got a whole world sees that one until the next tick is settled, and if another one comes before that, the other (new). *(Measured: random matches, seed 58917: the room changed right after somebody had come in, and for a few steps `sure()` still showed the world from before, with ticks that nobody had any more.)*

A cue says what and whom, never where, and its derive refuses fractions for that reason (part 9): a tick that runs again puts the thing a little elsewhere, and the same bump would be a new cue. The place is in `world()`.

The numbers 12 and 30 are assumed. A cue that comes from another player's press lies as far off as the press was late, 7 ticks at 120 ms.

# 9. What a world is made of

`@derive(net.World)` stands above every struct and every enum in the world. Code: `net/world.blood`, `net/pad.blood`, `net/cue.blood`. What is refused stands in `tools/refused`, with all messages in `messages.txt` (measured: all 33 are refused, word for word).

## 9.1 What may be in it

| Type | As bytes | Note |
|---|---|---|
| `u8` to `u64`, `i8` to `i64` | 1 to 8, lowest first | |
| `f32`, `f64` | 4, 8 | 9.3 |
| `bool` | 1 | Anything but 0 and 1 is refused when read |
| `str` | 4 and the text | Has to be UTF-8 when read |
| `Vec<T>` | 4 and the entries | 9.4 |
| `Option<T>` | 1 and the value | |
| A struct of the game | its fields in order | Needs a mark, or `value: true` (9.5) |
| An enum of the game, with or without fields | 1 and the fields | At most 256 forms |
| `std.rand.Rng` | 8 | 9.2 |
| `net.Mark` | nothing | 9.5 |

Not there: tuples, arrays with a fixed length, `Map`, `Set`, functions, handles, shared things. A tuple becomes a small struct with a name; an array becomes a `Vec` with as many entries as the first world puts in.

A world has no hidden part: whatever the rules remember stands in it. What only the picture needs, sparks or a camera, does not belong into it. It lives beside the room and follows the cues.

## 9.2 Chance

`rng: std.rand.Rng` in the world, begun with `std.rand.seeded(1)`, and drawn from in the rules: `w.rng.range_f32(-100.0, 100.0)`. Every machine draws the same numbers, also when a tick runs again, because the state goes back with the world.

A match that always begins with the same number would always go the same way. Two cures, both allowed:

- The first world may hold a number from the outside. `main` draws it and hands it to `World.new`. Only the machine that opens the match does that; everybody else gets the world itself.
- Draw one number in every tick of the lobby. When the players start decides how the match goes. A program without a player needs this one, because it begins again and again with the same first world.

## 9.3 Fractions

Twelve million results of `sin`, `cos`, `sqrt`, `atan2`, `exp` and `pow` were the same to the last bit in a release build, a dev build and WebAssembly, and `a * b + c` is never pulled together into one step (measured and read, `spike-rollback.md`). So a world may hold fractions, and rules may use all functions of `std.f32` and `std.f64`. Not measured: ARM, macOS, Linux, and the same twelve million in real browsers.

**The one difference is not-a-number.** `0.0 / 0.0` has other bits in a dev build than in a release build, `atan2` and `pow` too (measured). So `World.write` writes every not-a-number as the same one. The sums then agree, and so do comparisons, which say `false` everywhere. What a rule must not do is look at the bits with `to_bits`. A not-a-number does not split a match; it makes a figure vanish on all screens alike. That is a mistake in the rules, and the small test for that rule finds it.

**Browser builds** need `BLOOD_CPU=-mno-simd128` (decision 24). Without it, loops that shift `u8` or `u16` lists come out differently there (measured, `sceptic.md`; the starter `b` sets it).

## 9.4 Lists

- A thing is named by its number in the list, never by a reference. Two lists of the same things keep the same order.
- Taking a thing out of the middle gives all later ones another number: whatever named them names somebody else, and the picture slides (8.2). Keep it, with `alive: bool`, or put a new one in its place.
- No `Map`: two equal maps can have different orders, because the order depends on how they were filled: two equal ones gave 1234 and 4321 (measured, `spike-rollback.md`). `for k in map` is refused by Blood, but `keys_view` is not, so the derive refuses the map itself.

## 9.5 The mark against silent copies

`let foe = w.foes[0]` and `foe.hp -= 1` looks right, compiles, and changes a copy. Every machine makes the same mistake, so all worlds stay equal, and no sum and no test of the network ever finds it (measured, `fact-check.md`).

With `mark: net.Mark` in the struct Blood refuses to copy it: the mark holds a `std.cell.Cell<()>`, which cannot be copied and takes no room. All seven ways to lose a change are refused then (measured, `sceptic.md`). The derive sees to it that nobody forgets it: a struct in the world needs a mark, or a field that has one, or `@net.World(value: true)`.

`value: true` is for a small struct that is only ever replaced as a whole, `Pair { x, y }`, and for a list of plain numbers. There the trap is open: `let v = a.speed` and `v.x += 1.0` is lost. Whoever writes `value: true` promises to look.

The price is that the usual loops do not work on marked things: 1.9, point 1.

## 9.6 What is refused, and what the author reads

| What they wrote | Who refuses it | What it says |
|---|---|---|
| `std.sys.Clock.now()` in a tick, also inside a helper | Blood | this call needs `std.sys.Clock`, which the enclosing definition does not hold |
| `std.rand.below(...)` in a tick | Blood | the same with `std.sys.Random` |
| Files, network, printing, arguments, threads, a global that changes, raw memory, C | Blood | the same with the name of the service, or that it is not allowed (measured, `spike-rollback.md`, part 3) |
| `let foe = w.foes[0]`; `for f in w.foes`; `w.clone()` | Blood | `.clone()` on a type parameter needs `std.Clone` in its bounds ... It means: this thing has a mark and is not copied. Read it by number |
| `for f in w.foes { f.hp -= 1 }` | Blood | cannot mutate local `f` through an immutable borrow ... iterate `for f in mut xs` |
| `w.foes.any { ... }` | Blood | a cell view argument that is not a place cannot be expanded yet |
| A struct without a mark | derive | NoMark: a change to a copy would be lost without a word: give it a field `mark: net.Mark`, or write `@net.World(value: true)` above it if it is only ever replaced as a whole |
| `hits: Vec<u32>` | derive | hits: a change to a copy of this list would be lost without a word: make what is in it a struct with a field `mark: net.Mark`, or write `@net.World(value: true)` before the field and change it only through the world |
| A `Map`, `Set` or `OrderedMap`, also deep inside | derive | names: two equal maps can have different orders, and then two machines walk through them differently: keep a list, and let things name each other by a number |
| A thing that holds things of its own kind | derive | Own: a thing cannot hold things of its own kind: keep them in one list, and let them name each other by a number |
| `smooth` before a text, before an `Option`, an enum or a struct in which no such number is | derive | name: only an `f32`, an `f64` or an `i32` can be smooth, or a struct of such numbers |
| `smooth: 0`, or with an N below it | derive | x: `smooth: N` is the longest way that is still shown as a movement: N has to be more than 0 |
| `smooth` inside a form of an enum | derive | x: what is in a form of an enum is never shown on its way: put a number that has to be smooth beside the enum |
| A bare list in an `Option` | derive | the same as for `hits: Vec<u32>` |
| A thing with a mark itself in an `Option` or in a form of an enum | derive | foe: Blood cannot look at a thing with a mark that is itself in an `Option` or in a form of an enum: keep it in a list, which may be empty, or write `@net.World(value: true)` above it and only ever replace it as a whole |
| A list of marks | derive | all: there is nothing in it: a world has at least one byte for everything |
| An enum with more than 256 forms | derive | Many: an enum in a world has at most 256 forms |
| A struct with nothing but a mark | derive | OnlyMark: there is nothing in it: a world has at least one byte for everything |
| A function or a handle in the world | Blood | no impl of `net.World` for `fn(u64) -> u64` |
| `cells: [u8; 9]`, also inside of a list or an `Option` | derive | cells: a world keeps lists, not arrays: write a `Vec` with `@net.World(value: true)` before it |
| `home: (i32, i32)`, also inside of a list or an `Option` | derive | home: give what is in it names: a small struct with `@net.World(value: true)` above it |
| A fraction, a text or an enum in a pad | derive | x: a pad holds whole numbers and `bool`s: a stick is two `i8`, an angle a `u16`, a choice a `u8` |
| A pad of more than 128 bits | derive | WidePad: what a player holds down has at most 128 bits: it travels 60 times a second |
| Anything but `bool`, `u8` and `u16` in a cue, such as a place | derive | x: a cue says what happened and to whom, with `bool`, `u8` or `u16`: a tick that runs again would give another place, and the sound would come twice |
| `open` without `close` | Blood | linear value `room` must be consumed before scope exit |

## 9.7 What Blood accepts and what splits a match all the same

| In a tick | What happens | Who notices |
|---|---|---|
| `std.perf.now_ns()`, a `Span` | Another number on each machine | The guard below; the sum in the first tick |
| `heap_allocs`, `heap_bytes`, `rss_bytes`, `thread_id` | the same | the guard |
| `std.hot` handles, `std.cpu.has_aes()` | Differ between builds and PCs | the guard |
| `std.os.target_os()` | Windows here, a browser there | Only the sum, in a mixed match |
| The bits of a not-a-number, `to_bits` | see 9.3 | Only the sum |
| `dbg(...)` | Harmless | - |
| A number below zero in a `u32`, an index beyond the end, a division by zero | The program ends, on every machine | Nobody, before it happens |

(measured, `spike-rollback.md`, part 3)

**The guard** is a test that runs the rules under `--engine vm`. Blood grades every test by all the code that it can reach, also branches that never run, and refuses one that reaches the machine: "host effects require native execution". It refused all 8 probes and accepts pure rules (measured, `spike-rollback.md`). Each game has one: `blood test --engine vm --tag rules` runs it. The pattern is the test with the tag `rules` in `games/stars`. For the two that it does not see, the check of 11.8 looks for the words `target_os` and `to_bits` in the files of the rules.

## 9.8 Another version of the rules

Two builds with other fields never meet: `shape` differs at the door. Two builds with the same fields and other rules do meet, and find out by the sum. So whoever changes a rule raises the number in `net.game("floe", 3)`, which the ways compare before a line stands (`ways.md`).

# 10. Limits and costs

## 10.1 Limits

| What | Limit | Beyond it |
|---|---|---|
| Seats | 1 to 8, and one program without a player | `Setup.seats` is cut to 1 or 8 |
| World as bytes | 524,288 | Nobody can join or come back; `trouble` says so. The match itself goes on |
| Things that move | about 1,000 | No limit in the code: the time per picture is the limit (10.3) |
| Pad | 128 bits; at most 48 of them that change in every tick | Refused by the derive; `trouble`: "what the players hold down changes too fast for one packet: the match falls behind" |
| Cues in one tick | no limit | |
| Packet | 1,100 bytes | Rows and pads are left for the next one |
| Ids of a person | 3, of 80 bytes | The weakest are left out |
| Name | 128 bytes | Cut at a letter |
| Bans in a match | 32 | The oldest makes room |
| List | 6,310 bytes | |
| New numbers in one match | 2,097,000 | The match goes on, but nobody can come in and the room cannot move |
| Length of a match | 4,294,967,295 ticks, 828 days | Not dealt with. A program without a player begins anew whenever it is empty |
| Pads from the outside | for 128 ticks beyond the last closed one | The rest is ignored |

Largest world and time: a proven run sent 265,175 bytes in 87 steps and 530,175 in 187, at 80 ms and 1% loss; from about 900,000 bytes on it never arrived (measured, breaker, `p-big`). So 524,288 is well inside. Everybody whose way in takes three seconds plays on in their own world meanwhile.

## 10.2 Bytes a second

The table is in 3.9. The worst line of it: with 2 players a guest sends 2.8 KB/s and gets 4.3; with 8 it sends 2.8 and gets 12.5, and the holder sends 88. A pack adds at most 3 x 1,100 x 60 = 198 KB/s to one guest, 396 KB/s to all, for as long as it takes. For Steam we set 512 KB/s for one connection (`ways.md`); whether Valve's relay carries that nobody has seen yet. Over the meeting server the relay sees the same bytes once more.

## 10.3 Time per picture

One thing costs a square root, an `atan2`, a sine, a cosine and a random number per tick: 52 µs a tick for 1,000 things in a release build, 58 to 60 in WebAssembly, 249 in a dev build (measured, `spike-rollback.md`). The library adds: a copy of the world, 2 to 5 µs with marks (measured, `sceptic.md`); the world as bytes with its sum, 120 µs for 1,000 things of ten numbers (measured, `steam-judge.md`), once for each word and not for each tick. Reckoned from that, at 60 pictures a second:

| | 64 things | 1,000 things | 1,000, browser | 1,000, dev build |
|---|---|---|---|---|
| The holder: 1 tick, 1 sum, 1 picture. Alone without the sum | 0.02 ms | 0.3 ms | 0.35 ms | 1 ms |
| A guest at 120 ms round trip: 14 to 15 ticks, 1 sum, 1 picture | 0.1 ms | 1.0 ms | 1.2 ms | 4.6 ms |
| The worst step after a crash: 60 ticks | 0.3 ms | 3.4 ms | 3.9 ms | 15 ms |
| The most that one step may run: 128 ticks | 0.7 ms | 7 ms | 8 ms | 32 ms |
| Packing the world for a newcomer, once | - | 0.1 ms | 0.1 ms | - |

So a game has 15 of its 16.7 ms left, and rules that cost ten times as much for each thing still fit in a release build at 120 ms. `Room.step` is the place to measure: a test plays the match with 1,000 things and prints these numbers; it passes if the guest's middle value is below 2 ms in a release build and below 3 ms in Chrome on this PC (new). A screen of 144 pictures a second pays for the picture each time, 0.1 ms.

## 10.4 Memory

| | 64 things | 1,000 things | the largest world |
|---|---|---|---|
| 128 worlds | 0.4 MB | 6 MB | 64 MB |
| 512 rows with 8 seats, pads of 16 bytes | 0.1 MB | 0.1 MB | 0.1 MB |
| 2 packs at most, and one that comes in | 10 KB | 150 KB | 1.6 MB |

(reckoned) Everything has a fixed size after the first seconds: the rings are filled in place (`World.become`), a pack is let go when it has arrived or is 480 ticks old, and no list grows with the length of a match. The test with 1,000 matches in one process shows it (part 11).

## 10.5 Against a flood

- 256 packets in one step, the rest later: at 1,100 bytes that is 17 MB a second. Reading one costs a few microseconds (assumed), so a flood takes at most about 1 ms of a step.
- A stranger costs one answer of 6 bytes in 20 steps. A knock costs nothing until it passed all questions of 5.1.
- Nothing is stored for somebody who has no chair, except when they were last answered, of at most 64, and their last words, of at most eight (new, 6.6). The oldest is forgotten first.
- How many people may stand at the door at once is for the ways (`Busy`).

# 11. Tests

## 11.1 How they work

No test opens a socket, needs Steam or a browser, makes a sound or waits for real time. A room needs no service at all to be tested: `Core.step(now, mail, pad)` is plain computing.

- **The made-up network** is `net/lab/lab.blood`. Every machine in it is a real `Core`. In each step the lab wakes them in another order, gives each its mail, takes the errands that it wrote down, and lets each `Send` fly as the `Line` of that direction says: so many steps, so many of a hundred lost, doubled or late. The seed decides everything, so the same seed is the same match on every computer.
- **A scene** is `net/lab/scene.blood`. A match starts among real machines, then only one of them stays real. The others are puppets: the test writes their packets. So one rule can be asked for alone.
- They lie in the package, in the namespace `net.lab`, because only there they see what is not `pub`. A game that uses `net` gets nothing of it.
- One test: `blood test --exact -k "NAME"`. With `(seed: u64)` in its head it runs with the seeds 0 to 7.
- A number that a test asks for stands in it as a number, never by its name from `numbers.blood`. Else a wrong number in that file is found by nobody.

**Each rule of part 6 has a small test of its own.** That is no luxury. The breaker left 18 rules out of the proven code, one at a time (measured, `queue.log`): 4,000 random matches found 8 of them, three small tests found 3 more, and 7 were found by nobody. 11.4 has the list.

## 11.2 The small tests

These have to be there at the end. The files have more small ones beside them, found while building: they stay. A rule of parts 3 to 6 that is marked "(new)" and has no test here gets one, and a bug beside it.

| `net/term_tests.blood` | What it shows |
|---|---|
| rule: of two halves exactly one has enough | For 1 to 9 machines, every chief and every way to split them: never both halves, never neither |
| rule: a machine that was started again has no say | Another life at the same place does not count |
| rule: two lives at one place are not a third | 6.6, last rule: `Rule.of` before `\|` |
| over: a match is over only when enough can never come together again | 6.8, second case |
| life: a number that is still counted is not given again | 5.8: after 127 comes the first one that nobody counts |
| life: no two rooms give the same one | 5.8: the rooms at all nine places go on from the same list, and ten people sit down on the same chair in each: 90 lives |
| life: where all of them are still counted there is no next one | 5.8: it ends, and says so; with one that nobody counts only its own room gives it |
| pick: nobody asks alone | 6.5, point 1 |
| pick: whoever knows most, and the third attempt names another | 6.5, points 3 and 4 |
| pick: only somebody whom enough hear and who hears them | 6.5, point 2; the breaker's `p-middle` |
| pick: whoever has a wrong world or no list is not named | `fit` 0 |
| pick: whoever leaves finds an heir among two, and the better home among many | 6.5, 6.6 |
| pick: a room that gives itself up names whoever reaches the most of the others | 6.5, below the points. No line between two of them, or only in one direction; not when the room is lost, not somebody who may be stopped at any moment, and nobody without a say before one who has it. Somebody who has only just come counts among the others |
| pick: a word that was given away counts for whoever holds it | Three players, one said goodbye, one crashed: the third goes on |
| pick: a word that is only lent counts for whoever knows as much as its owner did | 6.5, second point |
| pick: a word counts also with whoever has no say, and they are named when nobody else can be | 6.5, points 1 and 2 |
| pick: a program without a player is the best home, but not one that may be stopped | 6.5, point 3. Also: after a crash the better home of two who know the same |

| `net/packet_tests.blood` | What it shows |
|---|---|
| packets: what a player says is read back the same | Every field of 3.5, with any value it can have |
| packets: the room's word is read back the same | Every field of 3.6, 1 to 8 seats |
| pack: a world is read back the same, and one that was cut short or has a wrong byte is refused | 3.7 |
| list: what is written is read back the same, and one that cannot be is refused | A life of 200, four ids, a name of 200 bytes, ten chairs, a host at place 9 |
| hostile: no bytes end a reader | Real packets with changed bytes, cut ones, and noise, into every reader |

| `net/world_tests.blood` | What it shows |
|---|---|
| world: what is written is read back the same | Also into a world that was another one before (`World.become`) |
| world: every not-a-number is written as the same one | 9.3 |
| world: the first field that differs is named | ".things[1].hp is 4 here and 5 in the room" |
| world: a length that is a lie takes no memory | 3.7 |
| world: another name of a field is another shape | 9.8 |

| `net/picture_tests.blood`, `net/busy_tests.blood` | What it shows |
|---|---|
| alone: one tick for each step, and nothing is a guess | 2.2 |
| picture: what is held down now is in the next picture | 8.1 |
| picture: a correction never jumps | 5 points off: no picture moves more than 0.8, after 15 ticks less than a tenth is left |
| picture: a new place is a jump | 50 points off, `smooth: 10` |
| cue: a tick that runs again is heard once | Also when the cue moves by three ticks |
| cue: two equal ones stay two | 8.4, point 1 |
| cue: half a second late is too late | 8.4, point 2 |
| cue: a guess of the match before is not taken for a sound of the new one; cue: what was told of ticks that the next match plays anew is forgotten; cue: what was heard from before a whole world is not taken for a sound after it; cue: what was heard from after a whole world is not taken for a sound before it | 8.4, point 5 |
| cue: what was heard stays heard when a new room takes ticks back; cue: what a new room puts into a tick that it has taken back is heard; cue: whoever comes into another match hears nothing of the one before | 8.4, points 3 and 4 |
| cue: the draft of a picture is silent | 8.1 |
| busy: the room goes on while the game does something else | Five seconds without `step`: 298 to 302 ticks. It runs in Blood's own machine with a clock that jumps, so it takes no time |
| busy: whoever left while a way held the game up is gone | 7.2. The game's `Came(5)` is held up, the stand-in hands in `Left(5, ..)` meanwhile: nobody is on the list afterwards |
| busy: of two signs the newer one stays up | 7.2. The first `open` is held up, meanwhile somebody sits down: the last sign that the way saw has them on it |
| busy: no sign goes up after a `dial` | 7.2. The stand-in has a sign due when `join` is called: the way sees no `open` until the join is over |
| wish: an empty one opens the door again, and leads nowhere | 4.2, point 1. A door that lets in more people than those who were invited stays as it is |
| wish: a door that opens by itself leaves standing what the player reads | 4.2, point 1. Whoever opens it themselves has read it |
| busy: the stand-in comes after 50 ms and then every 8 | 7.2, 4.9. With `BUSY` at 200 ms, and with a look every 200 ms, it has to fail: count the words that go out, not the ticks at the end |

| `net/lab/scene_tests.blood` | The rule it asks for |
|---|---|
| begin: waits for whoever knows more | 6.3, rule 5 |
| begin: does not wait for somebody who is heard no more | rule 5: after 8 steps |
| rule: when no number is left the match goes on as it is | rule 1: it begins with the count 2,096,990. Nothing ends |
| patience: a hundred attempts in vain end nothing | 4.6: the shift stops at 3 |
| patience: nobody asks the same one again under a new number, unless somebody spoke of a higher one | 4.6: their first word may be on its way |
| patience: a room that has just begun may stand still for longer than one whose ticks settle | 4.6, `gone` |
| patience: a higher number that somebody spoke of before counts too when the same one is asked again | 4.6, 6.2, `top` |
| patience: a late packet of somebody who had lost everybody does not say that they have again | 3.5, `adrift`. When they really have, it counts |
| yes: binds although the answer is lost | rule 2, second line |
| yes: between two numbers only the one it said yes to counts | rule 4 |
| yes: whoever names itself afterwards is still bound | rule 2, first line |
| yes: not while the room is heard | rule 3 |
| yes: a room takes a higher number that names it as long as nothing is settled under its own | rule 3. Once a tick is settled 6.4 decides |
| yes: a room is over when so many have said yes to a higher number that nothing can be settled under its own | rule 3. Not while the others may still be enough. Whoever named themselves may take its words, whoever was silent for a second is not counted |
| yes: a room is over also when only the rule before is not enough any more | rule 3, as long as nothing is settled |
| yes: a room is not over as long as it is enough with the words of those who left | rule 3. Words that the room has, and words that others have. Not when somebody has it who takes no word under this number any more |
| yes: not while the room is heard, also when nothing can be settled under its number | rule 3. Only the room itself gives way |
| yes: whoever says yes to another is no room any more | rule 2, third line |
| begin: both rules until a tick is settled | rule 5 |
| begin: a yes does not say that somebody has a tick | rule 5, `had` |
| begin: a term counts only with both rules | rule 5 |
| begin: the new rule stands beside the old one | rule 5, the new term |
| begin: the others send what the successor lacks | 4.2, WAITING |
| begin: whoever may not take what it lacks names the one who has it | 6.5, point 6. Also when that one has no say |
| begin: somebody without a say is named when only they know enough for a word that is lent | 6.5, point 2 |
| begin: whoever misses the world of a room that is gone can hold the room | 6.5, point 2. But not as long as that room may still send it |
| begin: whoever misses a world lets somebody hold the room who has it | 6.5, point 2. Also a page that may be stopped, but not somebody who cannot hold the room at all |
| agree: the wish for a world ends with the room that has it | 5.6, point 1 |
| settle: a tick of another history is not the same tick | rule 6, `cut` |
| want: whoever is far ahead in another history is heard all the same | rule 6, the end |
| late: one word of the room that says too much does not count for ever | 3.6, `first`. 23 late ones in a row change nothing, nor do 72 in one step after a sleep |
| late: only the words of the same room under the same number say that one of them was spoiled | 3.6, `first`. Not the ticks that somebody else sends, and not the room of an older number |
| late: one packet that says too much does not count for ever | 3.5: 20 true ones after it look late, after 24 they count |
| word: what the old room said after the cut is taken back | rule 7 |
| word: ticks that begin after a hole are left out, and the rest counts | 3.6, 5.2 |
| goodbye: the heir takes the last ticks before it says yes | 6.6, point 4 |
| goodbye: the heir waits for the last ticks only as long as it hears whoever left | 6.6, point 4. Then the word is a lent one |
| goodbye: whoever hears that they are out gives their word to the one who says so | 6.6, point 1. Not to somebody who is lost and speaks in every step |
| goodbye: the room goes to whoever reaches the most of those who stay | 6.5, below the points; 6.6, point 1. Between two guests there is no line, or only in one direction, and the one who reaches both lacks a tick and the newest list |
| goodbye: whoever lacks only the list gets the word before somebody who has not come over | 6.6, point 1. Also when they were heard a moment ago. Not when they lack a world as well, not when they have the list and cannot hold the room all the same, not when they have not come over either, and not when whoever leaves knows nobody there itself |
| goodbye: whoever cannot wait gives its word to somebody who is there | 6.6, point 1. Six cases: who has more ticks, who was heard last, also after more than a second, who speaks only every half second, who is lost, who is lost and silent while somebody has just got a chair |
| goodbye: whoever comes back with another life gives the word of the one that they had | 6.6, point 1. The first tick of the room's number still needs it |
| goodbye: nobody tells ticks that they have no more | 6.6, point 2: B held the room and sent C a world, then it followed D, who had parted from it before that world, and now it leaves |
| goodbye: whoever may need somebody's word keeps the line to them | 4.2: A holds the room, C has crashed, and B hears nobody while its player sits down at another PC, or while the host sends it out. The line is back just after the last `NO` |
| goodbye: nobody who was sent out gets the word or the room | 6.5, point 2: A has just sent C out and leaves, while the line to B was dead for a moment. Or A crashes, and C had the newest tick |
| goodbye: nobody sends on a world from ticks that they took back | 6.6, point 2: B held the room and packed its world for C. Then D holds it from an earlier tick on, by D's sum B's world is wrong, and D is gone before its own world comes. The same when D goes on from before the first tick of B's number |
| goodbye: the heir answers once in a step, however many last words are there | 6.6, point 2: 40 last words wait for whoever wakes up |
| goodbye: the heir counts the word only when it knows as much | 6.6, point 4 |
| goodbye: the heir counts the word only when it has said yes to as much | 6.6, point 4 |
| lent: the heir takes the word at once and says how much its owner knew | 6.6, point 4. The ticks that it may not take any more are of its own number, or of a newer one. The goodbye is not answered |
| lent: the heir does not begin with it | 6.3, rule 5. And it does not name itself |
| lent: whoever is named counts it if they know as much as its owner did | 6.3, rule 5. With one tick less they are not named, and do not begin when somebody else names them |
| lent: the word goes on to the next heir, with what its owner knew | 6.6, point 6 |
| lent: the word goes on to the next heir and to nobody else | 6.6, point 4: whoever had it only lent has not left without it |
| lent: what is only lent is said of the life that is said | 3.5. Of two lives of one place `speaks` shows one, and `less` is about that one |
| lent: whoever is stuck opens no new match with the word of somebody who knew more | 6.8, the fifth condition. Their own word, and one that somebody else holds |
| lent: the match goes on although the heir may never take the last ticks | 6.6, point 4. Five real machines, two have crashed and the holder leaves: the story of S22 |
| lent: three leave one after the other, and those who stay are one match | 6.6, point 6. Five real machines: the story in which C forgot a word and two took it |
| lent: a word that no rule here counts stays for as long as its owner knew more | 6.6, point 6. With as much as the owner knew it is forgotten |
| lent: a word that comes along is lent when whoever brings it knew more | 6.6, point 4 |
| lent: of several words it says of each how much its owner knew | 3.5 |
| lent: last words say what was only lent | 3.5, 6.6, point 6 |
| lent: a word that nobody can use takes no other one with it | 3.5, 6.6, point 4. Two real machines: what the one says the other one counts |
| lent: a word stays lent when its machine goes over to a room that is older than whoever gave it | 6.6, point 4 |
| lent: nobody goes over into another history and forgets a word that they have only lent | 5.8. With the right list it goes, and forgets nothing |
| goodbye: the heir's ticks count for whoever left, but not beside a yes to something else | 6.6, point 5 |
| goodbye: whoever has left says yes to nobody any more | 6.6, point 3 |
| goodbye: whoever has gone is not named | 6.5. With `fit` 0 and with `fit` 3: with 0 alone another rule keeps them from being named |
| goodbye: the word of somebody whose heir has left too is for the lowest place that is left | 6.6, point 4 |
| goodbye: whose word it is does not change when somebody else has the chair of the heir | 6.6, point 4. Not when one of the two had the word when they left, nor when the one who was named has crashed |
| goodbye: the word of somebody whose heir had no say and has left too is for the lowest place that is left | 6.6, point 4: the heir needs no say for that; but nobody takes it when the one who has the say at a lower place is not known here |
| goodbye: a word for somebody new is for nobody else | 6.6, point 4. And the other way round: somebody new takes no word that was meant for the one before |
| goodbye: whoever is back at once says yes for nobody else | 3.1: a machine with an old list does not give their yes to the life before |
| list: somebody with another life than in the room's list comes anew | 3.1, 3.3: the holder's list tells them |
| list: whoever speaks with the life that they had before gets it, also when they do not say that they miss it | 3.1: three times in 41 steps, and not after last words |
| stranger: a list under a number that counts no more tells whoever is stuck that they have another life | 3.3, "While I am stuck": C has said yes to B's next number, B began the one before. Nothing in the first second |
| list: the next life of a chair is that of the room that gives it | 5.8: A comes back while B or C holds the room |
| list: nobody takes a life that they have had before | 5.8: the room gives C the same life as before, C knocks once more and gets the next one |
| goodbye: the first words of a stay may be its last | 6.6, point 4 |
| goodbye: the last words of whoever had the chair before still count | 6.6, point 4. Only from their start, only last words, only while they have a say |
| goodbye: whoever was out before this machine came says which place they had | 6.6, point 4. Only in a number of the same line or of the one right before, as far as the heir knows that, from the second packet on; not a word that they have only lent, and not when somebody else is known by that place and life. Also when somebody hands it on, when this machine comes into that number later, and when it has that chair now |
| goodbye: whoever leaves brings the words that they had, also when no list here has them | 6.6, point 4. From a line on which an id of a chair here was proven, also of one that is free by now, but not when they were sent out or banned; or handed on by somebody who sits here; from a number that this machine knows, and not when they could be somebody with a say there. Twenty-one cases |
| goodbye: whoever stands in the same number with the newest list says who had a chair there | 6.6, point 4. Not when they say it only once, stand in another number or may lack the list, nor when the list has somebody else with this life there or the life has no say |
| goodbye: a word out of an older history may be somebody else's here | 6.6, point 6. Whoever slept through two rooms leaves. In the room right before nobody else can have had that life, nor in the present one, and what they had only lent is from the number of whoever knew so much. Out of a newer number that this machine does not know it has them lent |
| goodbye: last words count also when the list that says who hands them on comes later | 6.6, point 4: as often as they came, and only what that one said last. Not from somebody else's line, and never without that list; of nine the newest eight |
| goodbye: whoever leaves says which place it had | 6.6, point 4. Not with a list of another history, and not in place of the word of whoever sat there before |
| goodbye: a word that waits for a tick waits on when the chair has somebody else | 6.6, point 4 |
| list: whoever had a chair in another history says nothing in this one | 5.8. But if it grew right out of this machine's own, and they have a say from before its first tick, their word counts |
| list: whoever has their chair again by the list of the next room has pressed what they had pressed; list: whoever has the same chair in another match is somebody of whom nothing is known | 5.8 |
| list: whoever lacks only what has changed since the history right before goes on with everybody | 5.8: the holder leaves right after a change, and its heir crashes in the first step |
| list: whoever goes over needs a list of the new history or of the one right before | 5.8. Nineteen ways to have come by the list that is there, each also after the last room has changed its own |
| list: the one that a holder sends under its own number counts without a word of it | 5.8. It comes with a world, before it or after it; and it does not count when a word has named another one, or this machine has said yes to somebody else since |
| list: whoever forgot a word on the way into another history has it again with the list | 5.8. A word that was theirs because the heir had left without it, and one that came along with the heir's. Not when somebody else has that chair, nor when they have another life |
| list: whoever was there before this machine came is the same in every history that has it | 5.8 (new). Their word comes back also when their chair is another machine's by now or free; not when somebody else has it with that very life, and not when they came later than this machine |
| list: whoever knows nobody of its number takes the list of the history right before | 5.8. Somebody who never came over hands it on, also when it is here already. Not from somebody who may lack the newest one or said so in another number, not from an older number, somebody else's or a newer one, not when there is one here that came under a newer number, or when everybody is known; no word and no world instead of it, and none in which this machine is not |
| list: whoever knows nobody of its number takes any list of that room, also when it has heard of a newer one | 3.3: also under an older number of that room; not while somebody who stands in the newer number is heard, none of another room or of an earlier line, and no older one |
| list: whoever stands in the newer number of a list gets it under that one | 5.8. Also when that room has asked everybody again since; whoever stands in the older number gets it under that one, and so does everybody of one's own room |
| list: whoever has one from another number hands it on under that one | 5.8. And one of its own number under that |
| goodbye: an heir to whom a newer world is on its way gets the last ticks | 6.6, point 2 |
| goodbye: a guest takes the last ticks of its room before it says yes to the heir | 6.6, point 4 |
| goodbye: last words that somebody hands on count like the leaver's own | 6.6, point 2. Only with their start, from the second one on, and only for the heir |
| goodbye: whoever has heard last words hands them on to the heir | 4.2, 6.6: every 8 steps, until it has them; to nobody who is silent; nothing without a say; also with the list of another history, and when they left out of a number above its own (new) |
| goodbye: two leave for each other, and of those who are left each has heard only one of them | 6.6, point 2. `(seed: u64)`, four machines |
| goodbye: whoever cannot tell whose word it is now tells everybody that they have left | 4.2, 6.6, point 2: they left in a number that this machine does not know, or named somebody whom it does not know; also whom it takes for somebody without a say |
| goodbye: while whoever has to take a word is silent everybody hears of it | 4.2, 6.6, point 2: every 8 steps, only while stuck, and not to those who have the word or have left; nor when the word is for this machine by now |
| goodbye: whoever hands on last words says whose they are now | 6.6, point 2: whom they named, as long as that one is not known to have left without them, else the next one |
| goodbye: whoever leaves has said it often enough after one step | 6.6, point 2. The holder or its guest crashes or falls asleep in the step after, and the other one goes on |
| goodbye: whoever leaves two matches in one step says its last words in both | 6.6, point 2. The world of the other match and the word that it is out there come while it sleeps |
| goodbye: whoever has another life by the newest list tells whoever shows it what it has heard | 3.3, 6.6, point 4. Also what it heard on the way back into this match, where it hears nothing else. Not after one packet, not from somebody else's line or from somebody unknown, not for another stay or another start there. Eight cases |
| goodbye: last words count from another program of somebody who has a chair here | 6.6, point 4: from the second packet on, also when that seat is free by now. Not from somebody who is nobody here or banned, and not about another start than the one who sat there |
| goodbye: last words count also when the list that says whose they are comes later | 6.6, point 4: for the heir, and for whoever hands them on; also when somebody else has handed them on. Not after one packet, not for another stay, not from somebody else's line; of nine the newest eight, and none in the next match |
| goodbye: what somebody said twice before the chair was somebody else's counts without a third time | 6.6, point 4 |
| goodbye: nobody waits for whoever left in the same moment as the room | 4.6: whoever has said yes to somebody who has left is adrift at once, and takes the yes of whoever is still there |
| goodbye: an heir to whom a world was sent gets the ticks after it and those before it | 6.6, point 2: nobody knows whether the world has come |
| list: whoever says that theirs is old is named after somebody whose list is new | 6.5 |
| goodbye: whoever leaves while nobody holds the room sends its heir the list as well | 6.6, point 2. Four real machines: without it the last one stands still for good |
| goodbye: whoever leaves sends no list to the one who made it, and none of another history | 6.6, point 2 |
| goodbye: whoever came while this machine heard nothing hears its last words as well | 6.6, point 2: once in every step, like everybody else, also when they were last heard in another match; then the line stays |
| goodbye: nobody of the match into which somebody goes hears the last words for the one before | 6.6, point 2 |
| goodbye: whoever hears the last words is not told that they are a stranger | 3.3. An old packet of B from another match comes in every step while C says its last words, and one of D, who hears none |
| goodbye: the next one takes the word also when it has gone on from the number of whoever left | 6.6, point 4: one number further, or two; not eight, and not after it went over without the list |
| goodbye: the next one takes the word also when it is still behind the number of whoever left | 6.6, point 4: when a room told it of that number, of the same history or of one right out of it |
| goodbye: whoever holds the room hears of a goodbye from the others when that line is dead | 6.6, point 2: the holder is the heir of a guest. Its seat is free within a second, on four real machines |
| goodbye: a word that only somebody else has heard finds its heir | 6.6, point 2. Four real machines, one has crashed |
| packets: last words that are handed on are read back the same | 3.8 |
| goodbye: a word that was used and forgotten is for nobody | 6.6, point 4. The scene stands below this table |
| goodbye: the heir keeps the word of somebody without a say until their chair is free | 6.6, point 6. It goes over into a number in which they have a say; the chair is free; somebody else has it; the list is from another history. And of two lives of that place it shows the one that has a say here |
| goodbye: one packet alone takes nobody's chair or word | 6.6, point 4 |
| goodbye: late last words do not count for the next stay | 6.6, point 4 |
| goodbye: a line that leads to where the machine is on its way to stays | 6.6, point 2. Not when they are somewhere else, when it is on no way any more, or when its player has asked for a place |
| goodbye: whoever is given a chair while others still hear its last words keeps the lines to them | 6.6, point 2. In no step two packets of a kind to one machine |
| list: whoever went over without its list counts nobody | 5.8: it begins nothing, takes no word and sends an empty `speaks` |
| list: whoever knows nobody of the first room of a match does not count a word that is not lent | 5.8. There was no line before that one *(measured: counted, 6 of 20,000 random matches had two rooms for good, the first with seed 2497)* |
| list: whoever knows nobody of its number counts the words that somebody has only lent, because they say where their owner stood | 5.8. After a second, also to say that it can be named; those of its own line and of the one right before. Not when their owner stood in an older number or knew more, when nothing says that they are lent, when they are not enough for both rules, or without the yes of whoever has them; and not those of somebody who has left or is silent |
| list: whoever knows nobody of its number goes on with the words that somebody of that number gave it | 5.8. After a second without a tick, with its own list and alone in the rule. Not with the yes of somebody else, and not with last words that do not name their place and life, have that word only lent, or come from before the line right before |
| list: whoever knows nobody of its own number lends a word out of a newer one | 5.8: and takes none out of a number of which it has no list, unless whoever leaves says which place and which life they had there; not with another life, not as a word that is only lent, and not out of a number older than its own |
| list: whom a machine knew by its own list it knows in that number also by another one | 5.8, 6.6, point 4: out of its own number and out of those that it remembers; not when somebody else has the chair by now, nor whom its own list never had; in a third history no more |
| list: a guest takes every list of its holder, also after 255 changes and one with fewer | 3.7, `mark` |
| list: the one that the room itself sends is the last one, also when none of its words has come | 3.7, `mark`. Under a newer number and under the same one; a word and a list from before it come late; somebody else hands on the one from before; whoever takes it holds the room no more, and may know nobody there; a number that does not count |
| list: a room that asks everybody again keeps its own | 6.4 |
| list: a new one comes only from whoever the others mean | 3.3. Not before somebody known has named them, not without both of us in it, not with another number or mark |
| piece: the same one again is no sign of life | 4.6 |
| stuck: whoever has given the room up for somebody who is gone says yes to the next one at once | 4.6: to give the room up is no sign of life either |
| line: nobody speaks for somebody else who has a line | 3.1 |
| sleep: what waited is no sign of life | 4.2, point 3. Also after `Hidden(false)` |
| lease: a cut-off room stops | 4.5: at most 32 ticks |
| lease: a new number gives no new lease | 4.5: at most 64 ticks and one for each number |

```blood
// B left and gave its word to A. A used it, forgot it and left as well, out of a newer number. C was cut off meanwhile.
test "goodbye: a word that was used and forgotten is for nobody" {
    let s = scene(3, 2)
    let (m, t) = (s.num(), s.first())
    for _ in 0..3 { s.says(1, net.Said { heir: .Some((0, s.life(0))), ..farewell(m, m, t) }); s.steps(1) }
    let later = s.names(s.names(m, 0), 0)
    let heir = net.number_above(later, 1, s.life(1) + 1)
    for _ in 0..3 { s.says(0, net.Said { heir: .Some((1, s.life(1))), ..farewell(heir, later, t + 200) }); s.steps(1) }
    s.steps(300)
    assert s.core().given.len() == 0 && !s.core().room
}
```

(passes `blood check` on the branch of the core; not played yet)

| `net/lab/match_tests.blood` | What it shows |
|---|---|
| guess: every wrong guess is run again | Four players in four seats, 10% loss: all worlds equal, looked at 20 times |
| wrong: a machine whose world is spoiled gets the room's, and the second time the field is named | 5.6 |
| wrong: both guests differ, the holder crashes, and the match goes on | 5.6, 3.5: whoever differs keeps its `fit` |
| wrong: whoever was wrong twice is not named while there is somebody else | 5.6 |
| wrong: whoever gets a second world before a tick is settled shows the first one nowhere | 8.4, `sure()` |
| wrong: a sum from before says nothing of the world that a machine has now | 5.6 |
| wrong: a world that was packed before the room asked again sets nobody back; wrong: an old world that comes again and again keeps nobody from going on | 6.3, rule 7; 4.6: it is no sign of life |
| rule: a slow member does not set off new numbers | 6.4: the two matches of the trial, 4 players with one at 400 ms and 6 with one at 333 ms, and 7 players with ordinary ways of 5 steps and one of 9. One goodbye, two minutes: at most 6 new numbers, and none in the second minute |
| patience: a match over 400 ms goes on after a crash | 4.6: three and four players 400 ms apart, and four of whom one is 400 or 500 ms away |
| gone: a far room that waits is not taken for gone in each round trip | 4.6. The holder is 20 steps away from everybody and once heard nobody for 22 steps. Also when a packet needs up to 8 steps more |
| gone: how long a far room waits is forgotten when that is over | 4.6: when all are near each other for a while, and when somebody else holds the room |
| gone: only a pause of the room counts, and never more than a second of it | 4.6: not the time in which this machine slept |
| gone: a silence of a third of a second changes nothing | 4.6. All lines are dead, and in a second round only those of the holder: with all of them dead nobody could be named anyway |
| still: a crash of the holder stops nobody's picture | 3 and 4 players at 120 ms: never more than 2 steps without a tick |
| still: a goodbye of the holder stops nobody's picture | The same with 2, 3 and 4 |
| still: the holder leaves right after somebody has come or gone | 6.6, point 4. 3 to 5 players, never more than 2 steps without a tick |
| list: whoever missed somebody's coming learns it from them when they hold the room | 3.3. `(seed: u64)`, five players. Nothing reaches D while E comes; A leaves; E holds the room, and D is in it |
| goodbye: no press is lost | 4.7: the 40 ticks after a goodbye hold what everybody pressed for them |
| goodbye: two players, in the middle of a silence | 6.6: 200 of 200 stood still in the trial |
| away: the last press is repeated for 60 ticks and no longer | 4.3 |
| pace: a new room says how early somebody's presses come once they have said yes to it | 4.4. The room goes to a machine that has heard a guest every 30 steps only |
| pace: a room says nothing about the presses of whoever it does not hear | 4.4. A line that is cut in one direction for 100 steps; and three players far apart, without any line for 22 |
| pace: what a room said in a silence is forgotten when it says nothing more | 4.4. A guest has just looked at its pace when nothing of it reaches the room any more, for 100 steps: it makes up for nothing |
| pace: whoever stood still knows before the room does that its lead is gone | 4.4, 4.8. 16, 20 and 40 steps: at most 3 ticks go without the right press |
| pace: whoever is too early gives it back also in a match that goes slower than the clock | 4.4. Three players 17 steps apart, one of them 12 ticks further ahead at once. And the same 3 steps apart: one tick in 17 steps, no more |
| pace: whoever has held the room forgets what was said of its presses before | 4.4. It has held the room, is cut off, and is a guest again: until the new room speaks of its presses it runs nothing extra |
| pace: whoever is far away gains or gives back what is missing once and not three times | 4.4. The way of 17 steps gets a little longer or shorter, so that the presses come 0, 1, 6, 7 or 9 ticks early |
| pace: whoever is far away runs the ticks that they miss once and not three times | 4.4. The way gets 17 steps long in each direction. And 10, with a line that falls silent after the first six ticks |
| pace: presses come 2 to 5 ticks early, also when the way gets longer | 4.4 |
| pace: after a second without any line nobody is ahead for long | 4.7. Three players at 120 ms: 60 steps after the lines are back the presses come at most 10 ticks early. Without the rule it takes about 400 steps (reckoned) |
| joiner: a large world arrives over a bad line | About 160 KB with 30% loss |
| door: a knock said twice is one chair | 5.1 |
| door: a knock that comes late gives no chair | 3.4: a person who comes and goes four times, 60% of the packets late. With `(seed: u64)` |
| door: a knock from before does not take the chair back from another machine of the same player | 5.1: at the room that gave both of them the chair and at the next one, with that machine there and after it has left. After 1,200 steps the visit counts for nothing |
| door: whoever is on the way learns that their player has come in at another machine | 5.1: `Out(Elsewhere)`, and the other machine stays |
| door: whoever comes back gets their chair | 5.3: the same seat, another life |
| door: somebody banned stays out, also after the room has moved | 5.7 |
| again: three players, both guests start their games again, and the match goes on as a new one | 6.8 |
| again: the host of two starts their game again and is back in their seat | 6.8: within 12 s of the crash, 5 of them away |
| stuck: two and two for 40 seconds, and nobody opens a match | 6.8: one half goes on, the other says `Retrying`; 5 s after the lines are back all four are in the same match |
| alone: whoever is the last one left goes on by themselves, also with a world that is wrong | 6.8, 3. `(seed: u64)`. In the second case a third one crashed before: then it takes a press |
| alone: nobody goes on by themselves while anybody else may still hold the match | 6.8, 3: a guest that lacks the ticks of everybody's last words; three cases in which it goes on and eleven in which it does not |
| alone: whoever was sent out may have the words that this machine does not hold | 6.8, 3: the two stories in which the match goes on with somebody who was sent out. Nobody opens another one, and the player is asked |
| alone: whoever leaves last may have lost their chair before | 6.8, 3: their player sat down at a second PC and left there; the first PC leaves last. Nobody goes on before that, nor in the second after it, nor when it knew a newer room |
| alone: whoever left in another history is not the one who has that life now | 5.8, 6.8, 3: the same chair and the same life, by another start |
| list: whoever is named may have another history, and then a word is somebody else's there | 5.8: the list came first, by another start, by the same one, and with a chair that is nobody's any more |
| alone: whoever sent out all others and hears none of them is asked | 6.8, 3: it reads `Retrying`, and one press opens a match |
| list: whoever hears that somebody unknown is to hold the room speaks to them at once | 3.3, 4.2. But whoever has a say in this number and is not on its last list is out, and then that list is not old (new) |
| stuck: one press takes along whoever is left | 6.8: within a second, and whoever crashed keeps their chair |
| stuck: two who press at once end in one match | 6.8 |
| stuck: of two new matches out of the same one everybody goes to the lower number | 6.8. Not when the list comes from somewhere else, not after ten seconds, and never back into a match out of which their own came |
| stuck: somebody who may come back is waited for | 6.8: the holder has started again, the fourth has only lost their line |
| stuck: a no of somebody without a line counts once nothing comes forward, and only if it sends this player out | 3.3: `Banned` while stuck: out, alone. `Banned` while all is well, `Closed` and `NotInvited`: nothing |
| stuck: a second PC of the same person proves nothing | 6.8: the PC with the word sleeps, its player knocks from another one. Nobody opens a match until somebody presses |
| stuck: a match that runs elsewhere after all is not opened again | 6.8: two old members knock at somebody who was cut off, and find the room elsewhere |
| stuck: one of four plays on alone, and nobody opens a match | 6.8, the fifth condition |
| cue: over a real line each of my own sounds is heard once | 8.4 |

| `net/lab/time_tests.blood` | What it shows |
|---|---|
| still: whoever comes back after a little more than a second goes on at once, however much changes | 5.2, 4.8. Eight players with 16 changing bits, three with 48: the picture stands still for a few steps, not for the length of the outage once more |
| still: nobody waits for a room that lacks more than one packet brings | 6.5, point 7 |
| agree: nobody names somebody who lacks more than their packets bring | 6.5, point 7 |
| agree: nobody waits for somebody who lacks more than their packets bring | 6.5, point 7. They have named themselves, and it has said yes |
| agree: whoever hears the room of a newer number waits for it, although it has not said what it has | 4.6, 6.5, point 7 |
| agree: a piece of a world tells of its number like a word | 6.2 |
| goodbye: the heir gets the world when it lacks more than one packet brings | 6.6, point 2 |
| joiner: a world that is on its way outlives a new number | 5.2 |
| joiner: the ticks after a world come with the next packet, and not after one more way there and back | 5.2, point 3. The holder is 20 steps away. Somebody comes in anew, or needs a world |
| busy: the last press counts for 60 ticks, and then the seat is away | 7.2, 4.3. A guest and the holder, for 20, 90 and 300 steps, to the tick |
| busy: a slow game looks the same to the others | 7.2. The stand-in and the game take turns |
| busy: a press for which no tick was due is not lost | 7.2 |
| busy: what was pressed ahead of a world that has set it back is not pressed again; busy: whoever comes into a match has pressed nothing there yet | 7.2: a press belongs to its match and its tick |
| away: whoever starts again has pressed nothing yet, also in the first second of a match | 4.3 |
| away: whoever has no line when the room changes keeps their last press for 60 ticks | 4.3: a new room counts from its first tick |
| away: nobody is there in the first tick of their chair, however early they press | 4.3, point 4. A room stands still while somebody is back, at once or later, or somebody else gets the chair, or one that nobody had before |
| away: a chair from ticks that are taken back begins with the next room | 4.3. The next room began two ticks before, with that change; or it closed nothing; or a third one goes on from the first, and the second does not count there |
| away: a new room repeats no press of whoever had the chair before | 4.3. Somebody is back, or somebody else sits there, and this machine lacks the last ticks before that. After a tick in which they are away the press is theirs, and with the last ticks from before the change it is not, whether these come with the list or after it; and it need not know who was there before |
| away: whoever has their chair again by the list of the next room keeps their last press | 4.3, 5.8. That room has closed ticks by then, or none; its list comes with its first word, or before it |
| away: whoever got their chair in a room whose ticks are lost begins with the next one | 4.3. The list of that room is here, but nothing else |
| away: whoever has just come in knows since when everybody is there | 4.3. After a second room, with nothing but the world and the list; and in a new match nothing from the old one counts |
| pace: after a stall of its program the room catches up with those who ran on | 4.8. Two and three players, a third of a second to three seconds |
| pace: a press from before a stall does not live longer because of it | 4.8, 7.2 |
| pace: a room waits for the silent only in its first steps | 4.7, `low` |
| pace: after a crash the new room catches up, and its own player waits for it | 4.7, 4.4 |
| lease: nobody runs more than 127 ticks beyond the last settled one, however many numbers there are | 4.5 |
| patience: after a yes everybody waits longer, so five far players go on sooner | 4.6, `gone`. Five crashes at different steps, the middle one counts |
| begin: the holder crashes before it knows that the third one has its say | 6.3, rule 5: the machine that made the number has its ticks |
| rule: whoever is heard but takes no tick loses their say; rule: two guests crash one after the other, and the holder goes on; rule: what the room before said does not keep its say when it comes late (new) | 6.4 |

`net/lab/known_tests.blood` has two more (11.6). Every game has the guard of 9.7 and "rules: no world and no press ends a tick" (random worlds, 1.9): `games/stars` is the pattern.

**More of `net/lab/match_tests.blood`.** Where a name comes from moves, its code is in `F/room-moves/rollback/room_tests.blood` and is moved to the new lab.

| Test | What it has to show |
|---|---|
| line: two players who lose each other but not the room notice nothing | moves: two runs, with and without the cut, end in the same world at the same tick |
| sleep: a room that slept finds out that it is not the room any more and plays on | moves: 60 to 460 steps, with a full and with an empty queue |
| sleep: a guest finds back to a room held by somebody who came while they slept | 3.3, "While I am stuck": B sleeps, C comes, A leaves, B wakes. C is not on B's list |
| sleep: whoever lost their chair while they slept gets another one, also when the room has moved | 3.3: `STRANGER` counts from anybody whom the list names |
| late: whatever the old room said comes once more after the change and does nothing | moves: 200 packets, 3 players. Now 4 to 6 players, two crashes in a row, and 30 old packets in every step from the first crash on (breaker, `p-ghosts`: 40 of 40 go on) |
| again: the room crashes again and again and the match goes on until two are left | moves: from five down. Then the last guest stands still, and nobody opens a match |
| two: the room crashes and the guest stands still | moves, and now: `Retrying` after 60 steps, and nothing else for 3,600 |
| two: the guest crashes or leaves and the room goes on without a frame lost | moves |
| two: only the line breaks: the room goes on, the guest stands still and comes back | moves |
| joiner: a late player gets the world and nobody else stands still for it | moves |
| again: the next room crashes in its first steps | 5 to 8 players; the crash 1 to 30 steps after it began; the match goes on every time (breaker, `p-twice`) |
| joiner: the holder crashes 20 steps after a third one has joined | goes on (breaker, `p-third`) |
| lines: one direction between two survivors is dead, and the third one is named | breaker, `p-deaf4`: 0 of 20 went on before |
| lines: whoever reaches both sides is named, and is sent the tick that it lacks | breaker, `p-middle`: 2 of 200 |
| lines: all are dead for two seconds | the same match goes on, within 130 steps |
| goodbye: all but one of eight leave in the same step | breaker, `p-atonce`. In one of 1,000 the heir begins, and leaves before the words of the others reach it: then the last one goes on alone |
| goodbye: a guest who leaves just after the holder crashed costs nobody the match | 6.6, point 1. `(seed: u64)`, four machines, 1 to 40 steps after the crash |
| goodbye: whoever falls asleep right after leaving says it when they wake up | 6.6, point 2. `(seed: u64)`, for 50 steps and for 200 |
| goodbye: whoever takes leave again and again is written down once | 6.8, the fifth condition. 30 times between two steps: only the word is kept, once. And a life whose player has started the game again is written down once |
| door: a life of which somebody without a chair has the word is given to nobody | 5.8 |
| again: a server starts again and knows nothing of its match, and its only player goes over to it | 6.8, 2. Not when somebody else fell asleep, not when the server stands up at another PC, and not when somebody knocks |
| again: the line of a program that is gone is no server that stands there again | 6.8, 2. A server falls over, comes back into the match and falls over once more. Its first line is still open: nobody sets out for the match of which that one spoke, and the player can press. When it is started a third time they go over to it |
| again: a number of which somebody here has a tick is not over because of the rule before it | 6.8, 2. This machine has one, the other one who is here, both, or neither: only then a new match opens |
| again: whoever is here and has a tick of the newest number can still give it to the others | 6.8, 2. This machine has one, or somebody else who is here and stuck: then the rule before that number does not matter. Nobody has one: a new match opens |
| again: whoever stands in an older number may go on without the newer one | 6.8, 2. By their own rule, by the one before, with a word that they have, and with one that they may still get |
| again: the word of whoever opens a new match is for somebody who has started the game again | 6.8, 2. Not for one of them who had said goodbye before |
| again: nobody opens a new match while the last words of somebody may still be on their way | 6.8, 2, the third condition. It opens 60 steps after they were heard last |
| again: nobody is let into a match that somebody has just left | 6.8. Three who have started their games again knock at a stuck holder, and somebody leaves meanwhile: nobody gets a chair in the old match, and after a second a new one opens |
| again: whoever says goodbye and then starts the game again has given their word away | 6.8, 2. Five real machines: the heir goes on, and nobody opens a match |
| again: a word that was given away is gone only with whoever has it | 6.8, 2. Six cases in which it is with somebody, two in which it is gone |
| again: nobody waits for somebody who has left when the one who got their word is gone | 6.8, 2. C leaves and gives its word to B, B's game is started again, and A goes on with B in a new match |
| again: no new match is opened while a room of the old one is heard | 6.8, the fifth condition. Of a newer number somebody without a chair here speaks as the room, or says as a player that they stand in it |
| again: a stranger who spoke of a newer room keeps nobody waiting once they are gone | 6.8, the fifth condition. A number that cannot be, and one that can be and whose line is gone |
| goodbye: the answer of the heir ends it | 3.2, 6.6. Two players at 120 ms: whoever leaves is done after one round trip, not after half a second |
| goodbye: somebody who is told once more that they are out still says it | 3.3, 6.6. `(seed: u64)`, three machines: B slept while A sent it out, and A has told it three times |
| hostile: no packet ends a machine, and the match is whole afterwards | Every kind of packet with changed bytes, cut or made up, from members and from strangers, into a running match of three; in every second one the world is too large for one piece. Only the first knock of whoever comes in is left alone: with another visit it asks for another chair, and rightly. 300 quiet steps later `whole()`: everybody has the room's number, its list, and at most 60 ticks back the world that it had. Without the rule of 3.5 one match of 200 is not whole (measured, core); "late: ..." guards that rule |
| door: each refusal says its reason | Another format, another shape, another number of seats, banned, closed, full, each with 30% loss: `Out` with that reason, and the match the player was in goes on |
| door: the same door once more changes nothing | 600 calls of `admit(.Friends)`: one change of the list, one sign |
| door: nobody gets the place of the house by saying so | 5.1, line 7: `NO` `Closed` |
| door: two halves get together again by the old link | 5.1. Two friends, the line breaks for two minutes, one of them presses "Play on without them". Then they open the other one's link |
| leave: nobody comes along, also when the line is down | 1.6. Two are stuck, one leaves: that one is alone on their seat, all others empty; the other one still reads `Retrying` |
| leave: during a search and on the way it ends only that | 1.6 |
| leave: whoever goes to another match right after it comes there, and not back into the one that they left | 2.3. At once, after 100 and after 500 ms; the line to the holder is whole, or has just broken |
| stuck: a press that comes after the line is back does nothing | 1.6. `play_on` one step after the first new tick: the same match, everybody in it |
| door: knocks that are lost do not begin the wait of two who knock at each other anew | 5.1. Three lost knocks, shortly before the 300 steps are over |
| door: of two who knock at each other, and know it, only one answers | 5.1, with 0 to 11 steps between them |
| door: two who knock at each other end in one match | 5.1. In half of them the ways tell both that the other one is there. Neither of them reads "Nobody answered." |
| door: whoever only stands at the door neither ends the way to somebody else nor leads it to themselves | 5.1. An honest match that is closed or open, and a changed program that says `NO`, `STRANGER` and `KNOCK` in every step. The line to the right one stands after 1, 30 or 240 steps |
| door: whoever names the match has their chair at once, also while the holder's player is on the way to another place | 5.1. Not without the name of the match, not when the machine has a chair elsewhere already, and not when it is stuck |
| door: whoever is found to be there late counts from then on | 5.1. A `NO` that came before, and somebody who is not knocked at any more |
| door: whoever stands at the door does not keep somebody on the way to where they are | Part 0, point 9: 120 steps later nothing has happened, and nobody reads anything |
| door: whoever gets in somewhere keeps the line to somebody whom they had refused at home | 3.8. Whoever stays at home closes it after two seconds, as always |
| door: whoever comes and goes 64 times between two steps does not stop the room | 5.8, lives: every life of a chair counts, and the next knock is heard |
| door: words that nobody counts any more take no life | 5.8 |
| door: whoever knocks again and again with another visit is given a chair three times a second | 5.1, line 5 |
| door: the holder's player gets their chair at a second machine also from a page that gives the room back at once | 5.3 and 6.5. The page is hidden. A new room has given nobody a chair yet, and keeps the match for 40 steps |
| door: the room moves once for a machine of the holder's player that cannot reach the next one | 5.3. There and back again, and the newcomer hears `Elsewhere`. Its next visit is tried anew |
| joiner: whoever asks for another world in every step keeps nobody out | 5.2, the last paragraph |
| joiner: whoever is gone takes no world any more | 5.2, the last paragraph. Two crash before they have theirs, and a third one needs the world of another tick: it is packed as soon as the first of them has been silent for a second |
| door: a place where they are already changes nothing | `Refused(NoAnswer)` in the first 60 steps: no `Out`. After 300 steps: `Out(NoAnswer)` |
| door: no sign goes up while a `dial` is under way | A newcomer sits down here meanwhile: one `Open` afterwards, with them in it |
| door: the same person at a second machine gets the chair, and the first one is told | `Out(Elsewhere)`. In a second round it is the holder's own chair (5.3) |
| door: a machine that wakes up does not throw its own player out at the other one | 5.4: it hears `NO` `Elsewhere`, not `STRANGER` |
| door: a copied start speaks for nobody, also when its owner was away | 3.1. A second peer has a guest's `start` and another key. The guest's line ends after 60 s, and the guest comes back: they are heard, and the copy is not |
| door: whoever left and came back at once has a new life | 5.3, the visit |
| door: a stranger's words change nothing | Somebody without a chair sends `NO`, `STRANGER`, `ROOM`, `PIECE` and `PLAYER` to everybody: the match is the same as without them |
| host: a guest who is the host sends somebody out, and a crash of the holder does not lose the order | 5.7 |
| host: the say passes on | At once when the seat is empty, after 3,600 steps when it is away |
| host: nobody else's order counts | An order from another place changes nothing |
| list: somebody who sat down when the holder crashed knocks again | 5.8 |
| list: the one that the room of the own number named is its own, whoever hands it on | 3.3: and none that was named under another number, or that came from there. The next holder may send it itself, and the number before is not forgotten then |
| list: somebody who came back when the holder crashed knocks again | 3.1. The others know them from their stay before |
| stranger: whoever is on the way sees by the list of the next room that their chair is gone | 3.1. Not by a list from before that comes late, nor by one that a guest hands on |
| list: whoever misses the list of a room that is gone takes it from anybody who has it | 3.3. The right mark in the same number; a newer number, after a second. Not another mark, not from somebody without a chair in it. One of the same holder counts at once, unless somebody has another start there. A list that came under a newer number stays, but not against the one that was named or one from the room itself |
| list: under the same number whoever is stuck takes the one that has changed more often, from whoever is in it | 3.3. Not in the first second, not an older one unless its own is from another history, not under an older number of another room or from before this line of it began, not one without the sender or without this player. One of its own number also when it has heard of a newer room |
| list: whoever does not hear this machine gets it, once nothing has come forward for a second | 3.3. Every 20 steps, and never whoever hears it and can be named; whoever cannot be named also when they have the same one. The same when nobody has the last one any more, and then also whoever says that they lack it too |
| list: whoever missed somebody's coming goes on with them when the holder crashes | 3.3. `(seed: u64)`, three players. No list reaches B after C has come, and the holder crashes: both go on, and nobody ever reads `Retrying` |
| list: whoever slept while somebody came goes on with them when the holder has crashed | 3.3. `(seed: u64)`, the same, but B heard nothing at all |
| list: whoever stands in an older number gets the list as soon as nobody holds the room | 3.3. `(seed: u64)`, the same, but B's lines are back when the holder has crashed |
| begin: a new room waits for the list that it knows to miss, when somebody who said yes has it | 6.3, rule 5. The list comes after six steps; it never comes, and the room begins after twelve; nobody has it, or nothing is missing: at once |
| list: whoever says yes to somebody who misses the list sends it along | 6.3, rule 5: also when it went out a moment before, and again every four steps until they have it |
| list: a newer one goes out soon, however lately the last one did | 5.8: the door is shut and opened again within six steps |
| list: whoever is adrift and does not say yes to the same number gets it, although they hear somebody at this place | 3.3. Not whoever hears a room, and not whoever says yes, also when they are far away |
| stuck: whoever is stuck takes the ticks that somebody else hands on | 3.3. In its own number and in a newer one of somebody it knows. An unknown room is still knocked at |
| stranger: whoever has left a match and is in it again answers like anybody else | 3.3, 5.4 |
| stranger: whoever has just come from another match is greeted like everybody else | 4.2. In 60 steps in which all is well each guest gets two packets, whichever of them was last heard in another match |
| stranger: whoever is in another match hears little from somebody who is stuck | 4.2. Six times a second, and a knock three times: one who is not on the list, one who is, and, once the player has set out, one who has said nothing yet |
| stranger: a guest tells somebody who is out why, like the room | 3.3. Banned, or at another PC; three times in 90 steps. Not to somebody who hears a room, not after last words, not while it lacks the list. While it is adrift only to whoever says the life that they had here before this list came, and then also when the other PC has left again |
| stranger: whoever is out and does not hear a guest of the same number gets its list | 3.3. Once in 20 steps, also when many packets of theirs are here in one step (3.2). Without the newest list, or with one of another history, it is only the reason. Also when somebody who left has named them for the room (new) |
| list: whoever is stuck sees by a newer list of their own number that they are out | 3.3. Not by one of another number or that has not changed more often, nor by one in which they have a chair |
| list: whoever is out sees it by the list of somebody who came later, and gives them their word | 3.3, 6.6. Banned, sent out, or at another PC. The one who came later has their seat, or another one |
| stranger: whoever has a word that is needed here gets the list, also from an older number | 3.3. Once in 20 steps, while nothing goes on here. Not without such a word, unless they have their chair here under a later life; not to somebody who would not be believed, and not when the list proves nothing. Sixteen cases |
| list: whoever has the word of somebody and no chair by the list of a newer number gives it away and comes anew | 3.3, 6.6. Their lines stay, they knock on as long as anybody speaks of that match, and they read a real answer. Not without such a word, with a chair in that list, when they have heard of a newer number, or while their room is there. Eight cases |
| list: whoever is out in a newer number gives the words that they have to those who need them, and comes back | 3.3. The whole of it with real machines, and once more when those who need the word sleep for longer than 120 steps |
| stranger: whoever is stuck believes anybody in the match that they are out | 3.3. Somebody without a chair in B's list says `Banned` and `Elsewhere`: nothing in the first second, the end of the match for B after it. `Full`, `Goodbye` and another match's number change nothing |
| stranger: whoever asks for the place where they are already still hears that their chair is gone | 3.3. They come anew at once. On the way to another place they do not turn back for it |
| stranger: whoever was sent out gets a chair only for a knock of their player | 5.7, 5.1. The last eight, each once |
| door: whoever is sent out while their line is down reads it, and comes back only when their player asks | 5.7. Half a minute later, when somebody else holds the room and somebody else has had the seat |
| stranger: whoever was banned and did not hear it learns it, whoever holds the room by now | 3.3. `(seed: u64)`, five players: D is cut off and banned, E gets its chair and holds the room later |
| host: whoever is cut off carries out no order, and it is over when somebody else holds the room | 5.7. `(seed: u64)`. The host sleeps, or is cut off, or all are for a moment |
| host: a room that is adrift keeps the order of a host who is a guest | 5.7 |
| host: whoever turns to somebody else shows nobody the door any more | 5.7 |
| home: a page that is hidden gives the room away, and one beside a program after five seconds | 6.5 |
| home: whoever gave the room away as the only one with a say takes it back when nothing comes of it | 6.5: B has only just sat down, gets the room and crashes |
| house: a program without a player begins again | When the last seat is empty, and after 18,000 steps without anybody: the first world, an empty list, the door that it asked for |
| house: a server whose network was away for half a minute has its guests again | 6.8, 4: two play on without it. Somebody new asks when the lines are back, and is in when the two are; the sign meanwhile |
| house: a server whose guests are all gone lets in whoever comes | 6.8, 4: after 360 steps, somebody new, and one of two whose game was started again. The only guest is back at once, in the same match |
| house: a server that was wrong twice begins again and lets people in | 6.8, 4 |
| house: a server that a guest sends out begins again and lets people in | 6.8, 4: two guests who fell silent, and one alone who takes the room with a changed program |
| house: a guest who had the say for a while does not shut a server for good | 6.8, 4 |
| house: a guest cannot send a server out of its own match | 5.7 |
| door: nobody who plays gets the chair of the house from a changed program | 3.7 |
| list: an empty word among the bans bars nobody | 3.7: the liar has left long ago, and nobody else is sent out |
| door: a match near the end of the count spoils nobody's own | 3.7 |
| search: a guest's search on a server ends when somebody else sits down | 5.9 |
| house: a player who was away for half a minute is back in a seat | 6.8, 4: in the same match; and in the new one if somebody else has come meanwhile. 3.3: `STRANGER` for whatever number |
| house: the last player reads that they were sent out, although the server has begun again | 6.8, point 4. The first `NO` is lost on the way |
| house: whoever a server has sent out reads it also long after it has begun again | 5.7: also when their line was down for longer than the answer lasts, or a knock got another one; also a ban; not about another match |
| search: a found match is tried at once, and a refusal lets the search go on | 5.9 |
| status: each line of 2.1 at its moment | One match that passes through all seven. With the door open to friends and no way in open it stays "You are playing alone." |
| trouble: a world that is too large, and pads that are too large | The two sentences of 10.1. And none while somebody asks for a world for seven seconds that does not reach them |
| numbers: a match that has used them all goes on | It begins with the count 2,096,990: nothing ends, and a newcomer is refused |
| host: a guest who is the host gives three orders in one moment | 5.7. One after the other, and the door as well |
| host: the last wish for the door stays until there is another one, whatever the list here shows | 5.7 |
| host: whoever is banned while their line is down stays out and reads it | 5.7 |
| host: whoever is banned goes also when they have come in once more before the room heard of it | 5.7. With the same chair and another life. Whoever else has it by then stays, and in the host's next match the ban is over |
| search: whoever is not alone opens the door and looks for nobody | 5.9 |
| door: an invitation opens a closed door and leaves an open one as it is | 1.6 |
| door: what the sign says, and who the players are | 1.6. Whoever opened the match sits at seat 2 |
| door: whoever moves into another match hears nothing of the old one again | 8.4 |
| door: between two people a seat is empty for a tick, and whoever comes back finds it as it was | 1.9, point 8 |
| door: where nobody is, nobody answers | 2.3. Still on the way after 2,390 steps, `Out(NoAnswer)` after 2,410 |
| door: of a crowd in front of it the room remembers 64, and none for good | 10.5. 100 knocks in one step at a closed door |
| door: nobody gets a life that still counts somewhere | 5.8. In the rule, the one before it, a given word, in what somebody speaks for who is there, and who has left |
| door: a place that is no place says so | 1.6. `join("")` while one way has no link |
| room: any number of calls a second sends 60 packets a second | `Room.step` 20, 60, 144 and 240 times a second, with a `Net` that counts |
| memory: a thousand matches need no more than two hundred | A room without a player; `std.perf.heap_bytes()` after 200 and after 1,000 matches: at most 64 KB apart |
| still: while the world stands still the picture does too | 8.1. A guest whose room is silent, 200 pictures after its 60 ticks are used up: all alike |

| `net/lab/measure_tests.blood` | What it shows |
|---|---|
| still: with five players a crash or a goodbye of the holder stops nobody's picture either | At 120 ms: never more than 2 steps without a tick, and all who are left have the same world |
| still: every number of players is judged, and so is a fifth of a second | 11.7: one bad number in any of the judged rows, and `rooms still` does not end with 0 |
| still: a far match goes on, also when it is looked at in the middle of a round trip | 11.7. Whoever hears nothing any more is never up to date |
| random matches count only if their worlds were compared | 11.3: 500 for each match at least |

## 11.3 The random matches

New files: `net/lab/storm.blood` plays one, `net/lab/referee.blood` watches it, `net/lab/main.blood` plays many. Take `play`, `mishap` and `post` of moves (`lab.blood:255-400`) and `storm`, `set_out` and `blow` of the breaker (`F/room-breaker/rollback/storm.blood`), and add what is new here.

**One match.** `fn storm(mut t: std.Tape, cut: bool) -> Tally fails { Wrong }`; `cut` is for the program's word of that name below. Everything is drawn from the tape of the seed, `std.tape.fresh(seed)`, so that a match that goes wrong can be made smaller (`story` in `main.blood:36` of moves). It plays the toy.

- 2 to 8 players, 0 to 2 more seats, at most 8. The machines get a home by chance: page, program, and in one of eight matches a program without a player.
- One match of eight begins with high numbers: `changes` 250, lives 120, visits 250 and the count 2,096,000. Then all of them run over their ends, and enough is left for one match. `KEEP_SEAT` and `HOST_GONE` are longer than a match and have tests of their own (11.2).
- Each direction has its own way: 1 to 3 steps and up to 6 more. In one of eight matches one machine is far away, 12 to 18 steps in each direction.
- 0 to 900 steps with trouble, then 1,000 quiet ones: all lines are whole, everybody is awake, nothing happens any more. After 600 of them whoever is still `Retrying` presses "Play on without them". By then every match that can go on has to have done so: 192 steps of patience at the most, the change itself, and once more if two were named.
- During the trouble something happens every 10 to 100 steps, drawn once for each match.
- Lines come and go as with the ways (`ways.md`, new). Over a line that a machine has closed nothing comes to it any more, also when the other end does not know it yet, because the goodbye was lost. Two at one place who have no whole line get another one after 240 steps: whoever still has an end asks for it after three seconds of silence, and then both have to greet.

**What can happen.** The program counts in how many matches each kind struck.

| Kind | How much |
|---|---|
| lost packets | 0, 10, 20, 30 or 40 of 100 |
| twice | 4 of 100 |
| late, and so in another order | 18 of 100 by up to 20 steps, 1 of 100 by 30 to 329 |
| old packets come once more | 1 to 6 in a step, for up to 300 steps |
| a line cut; cut in one direction | up to 300 steps |
| all lines of one machine cut; it hears nobody; nobody hears it | the same |
| the match cut in two; one half does not hear the other | the same |
| nobody hears anybody | up to 150 steps |
| every second direction dead | up to 300 steps |
| the holder crashes; a guest crashes | |
| the holder and another one crash in the same step | |
| the holder sleeps; a guest sleeps; all sleep | up to 300 steps, 150 for all; the queue is full or empty afterwards |
| the holder says goodbye; a guest does | |
| whoever has just begun crashes, sleeps or leaves | 1 to 30 steps after it began |
| somebody comes late | also while the holder crashes |
| somebody who crashed starts the game again and comes back | another `start` with the same upper half; they have whole lines to everybody for 120 steps (part 0, point 13), in one of four cases to all but one |
| a program without a player starts again (new) | in every second match with one it is ended and started again: 1 step to half of the trouble later, before all is quiet. After any other crash of it that happens in three of four cases, after 30 to 429 steps. It stands there with the first world and looks for nobody. Whoever has it on their list calls there again and again, and gets a line |
| the same person comes from a second machine | with an id that has a chair, and a `start` of which both halves are others |
| a third one comes while a guest sleeps, and then the holder leaves | the guest has to find back to a holder that is not on its list (3.3) |
| somebody leaves and is back at once | 1 to 60 steps |
| a knock comes late or twice | up to 330 steps |
| the host sends somebody out, or bans them | also the holder, also when the host is a guest. It counts when they are out, or have read it, and not when the host only wanted it (new) |
| the door is closed and opened again | |
| a page is hidden and shown again | |
| a game is busy | 1 to 300 steps without a pad |
| a machine is slow | it leaves out every 2nd to 13th step |
| a world is spoiled | one number in the world and all worlds of the ring of a guest, and the sums that it has taken of them are forgotten (new: else it could, as the next room, name the sum of a world that it has no more; random matches, seed 563800). Each one in another way than those before it: else the two agree about it, and nobody can tell (new: seeds 62283, 632822, 653414). If this guest is named before the next sum, the referee takes its world for the truth, from the `start` of its number on. Not for whoever has no tick of that number yet: they still have the right world, and when the next room begins with them at the same tick, that one is the truth again (new; random matches, seeds 89985, 93024) |
| "Play on without them" (`play_on`) | whoever has been `Retrying` for 60 to 600 steps |
| a far player | see above |

**The referee** knows the truth: from what each holder closes it keeps the rows of every history and runs its own world along them. A room may close ticks in the very step in which it leaves, and its machine does not know them any more. They count if it has told them to somebody, in its last words or as a world, then or later in that half second (new; random matches, seed 105413). After each step it looks at every machine that ran. Each of these ends the match with a sentence:

| What must never happen | Sentence |
|---|---|
| A confirmed world is not the referee's world of that history and tick | confirmed a wrong world, tick N |
| Two different rows are settled for the same tick of one match | two halves went on, tick N |
| A settled tick is taken back | a settled tick was taken back |
| A machine that said yes to a number loses, when it goes over to it, a tick it had when that number began. Whoever has said yes to a newer number by then does not go over to it | a player who agreed had to go back |
| A number begins from ticks that no machine has | a room began from ticks that nobody has |
| A holder closes more than 4.5 allows | a room went on alone |
| Somebody who has said their last words closes a tick or says yes, or sends a world from after them (new) | went on after a goodbye |
| A machine opens a new match by itself, and a tick of the old one is settled afterwards | a match was opened although the old one went on |
| A press that was in time is not in its row, of a guest or of the room's own player. One for which no tick was due belongs to the next one that the machine runs (7.2), also in another match, or when it has got the ticks before from somebody and holds the room in the same step (new). Whoever is set back by a world presses every tick from there on anew, also the one that it runs in that very step (new). What a guest hears of somebody who has lost their chair counts too, as soon as the list of the next room gives them that chair back (5.8); a room hears nothing of them (3.3) (new). In the first tick of a chair none counts (4.3, point 4), also when a new room begins with that tick (new) | a press was lost |
| A seat is `Away` in a tick although a press for it, or for one of the 60 ticks before, was in time, and less than 128 ticks ahead of what the machine had when it began to read (3.5) | a seat was away too early |
| A seat is `Here` in a tick although no press for it, and none for the 60 ticks before, can have been there. In the first 60 ticks of a new room there can have been one, but not if the chair changed hands with its first tick or later (4.3). A machine runs at most 60 ticks more by itself than it has confirmed; with a wrong world, what it has beyond that came with the room's words, and no press of its player was for that (7.2) (new) | a press went on for too long |
| A machine whose game is busy closes no tick for 8 steps although it may, or says nothing for 40. One that only knocks, because its chair is gone, does so at those who speak of the match to which it goes and have not refused it (4.2, 5.1), and has nothing to say to the others (new). Nor has one whose only line leads to a program that is gone (new, random matches, seed 585156) | a busy game held up the others |
| A cue of the player's own presses in a settled tick was heard twice, or never although it was known in time, also when only a new room put it into a tick that was confirmed before (8.4, point 4). Not if a room took the press out again and it came back when it was more than 30 ticks old: then its sound may have gone to the one beside it (8.4, points 1 and 2) (new). A busy game asks for no cues. What its machine runs meanwhile counts when it asks again, also what was run before a whole world came *(new: random matches, seed 491648)*. When a machine reads ticks and then a whole world in one and the same step, what a room had closed before that world may be heard, but need not *(new: seed 599575)*. | a cue was heard N times |
| `trouble()` says something, and no world was spoiled in this match | trouble without a cause |
| A packet above 1,100 bytes; two of one kind from one machine to another in one step. Only last words and the last ticks go out twice, the first time that somebody says them (new), and three times more than otherwise when their program ends with it (6.6, point 2). Somebody can come into a match and leave it in one step, when all of its packets are there at once after a sleep. The last words of its stay before count by themselves when it is back in the same match (6.6, point 1), and have to stay the same as well. It has another place then or another life (3.1), and at another place it may have the same life (new; random matches, seed 301213: life 9 in the fifth seat, and then in the second one). The same with the last ticks: those of the number in which it stood then (new: seed 537044) | too much was sent |
| At the end somebody who runs is in no match that goes on. It goes on when in the last 100 steps they have got 50 more ticks, and every tick that they had before that is settled by now (new). Not every step settles one: whenever somebody gets a say, nothing is settled for a way there and back (6.3, point 6), and everybody plays on meanwhile *(random matches, seeds 26308, 31072 and 92679: a far holder, and two who got their say one after the other)* | stands still for good |
| In the quiet end the holder begins a fourth number with the same rule and the same chief. Whoever comes into its match is a reason to ask everybody again, and so is their going on into another one, and after that the rule is the one from before (6.4). So it counts anew with everybody who comes there for the first time in that time (new; random matches, seed 45289: three came one after the other and went on). Whoever comes and goes again and again is found | asks without end |
| 600 quiet steps are over, and somebody is still `Retrying` although their match can go on: `Term.over` is false for the lives of those who run and are in it, with the words they were given, and with the word of everybody who said goodbye, if it can be used (see below) | goes on too late |
| At the end of the quiet steps a guest's presses come more than 10 ticks early, and earlier than their match has fallen behind the clock (see below) | still ahead of the room |
| At the end the members of one match do not agree about the holder, the list or the last settled world. What has just changed gets 80 steps for that (new): a list takes three ways, for the word that names it, the answer of whoever misses it, and the list itself (5.8), and no way takes more than 24 steps. When the room changes something once more meanwhile that time begins anew *(random matches, seed 98415: the list changed in the last step, and it came 61 steps later)* | did not come together |
| At the end two taken chairs belong to one start, or somebody who runs has no chair | the list is wrong |
| At the end somebody whom the host sent out sits there with the same life, or the door stands otherwise than the host wanted it last (new) | an order of the host is still owed |
| At the end somebody banned has a seat, at any machine of theirs (new) | somebody banned has a seat |
| A room answers a knock with `Full` or `Closed`, although its door was open and the same seat free before that step and after it (new). If somebody else has sat down there in that step, it was free for nobody, also when another one is free after it | somebody was refused at an open door |

**What it does not ask for** (new). It asks for what the text promises, no more and no less. It leaves out these seven things, computes each from the truth and not from what the machines believe, and for each except the one about presses a test shows that the sentence comes when the case is one step on the other side.

- **What a match has fallen behind the clock.** Each step in which its room closes no tick lets everybody else run one tick further ahead, 60 at most (4.5): nobody holds it, the lease stops it, those with a say are too far away, or ticks are lost when the room changes. A new room catches up only as far as everybody's presses are there (4.7). When the room moves to a machine that is nearer to a guest, their presses come earlier by as much. They give one tick back in 17 steps (4.4). The referee counts all of that for each machine, from the ticks that the rooms have closed.
- **A word that nobody who is there can use** by 6.6. Nobody there knows as much as the one who left. Or its heir is not there: they crashed, came back as another life, or left without it, and the lowest place with a say that has not left without it as well is not there either. Whoever leaves gives on the words that they have, but only if somebody who is there hears their goodbye. Then somebody has to know as much as they did, or as the `need` of that word if they had it only lent (6.6, point 6).
- **A goodbye of which fewer than two packets came** to anybody who is there, from the leaver or handed on by somebody else. But if a whole line led to them for 12 steps and lost none of its packets, the leaver said too little, and it counts. What reaches somebody who sleeps and loses what is sent to them is lost, also when the way is so long that they fell asleep only after those 12 steps (new, *random matches, seed 743543*). Its heir, and what the leaver knew, are read from everything that it says about this match, also when it speaks in the next one in the same step or has left that one as well (new, *random matches, seed 369479*). A line of which only the leaver's end stands is no whole line. A packet that finds no end of its line is lost as well: when the receiver has closed it, or the two got another line while the receiver slept and the old packets lay in its queue, or when the packet comes after the news that the line is closed (new: also in the queue of somebody who sleeps, *random matches, seed 211338*). Whoever left the match and is back is somebody new: they have forgotten what they heard (5.8). Nor does it count what only somebody has heard whom the host had sent out (new), when a room has done it and nobody else who is there has them on their list any more: nobody believes what somebody without a chair hands on (6.6, point 4), and once they have one again they have forgotten it. But it counts when the word is for themselves *(random matches, seed 13069: the one who was to have the word slept and heard nothing of it, and sat on the chair of the only one who had)*.
- **Which tick a press was for**, in four cases: in the step after a machine stood still for 250 ms or more, for the ticks that it had run when a world set it back, and while its own world is wrong. Then a missing press is no fault, and one that is there is none either. And a press that comes in the same mail as the world that brings a machine into the match counts for it only if it reads it after that; the referee takes both for right (new). *(Before, such a press had never been there for the referee, and a player who had crashed "went on for too long" in the first ticks of the next room. Random matches, seeds 46168, 92996.)* Nor can anybody tell from outside what a room had read of somebody when, in the same step, it gave their chair to another machine of the same player. If the next room gives it back, what was read before that counts (5.8), and the referee takes both for right (new) *(random matches, seed 306656: a room slept, and all of that lay in its mail)*. Of two who had the same seat and have pressed for the same tick it knows both presses, whichever packet came last (new) *(random matches, seeds 4053 and 524031: somebody at another PC got the chair, and the last words of the one before came right behind what they had pressed)*. And what somebody presses 128 ticks later hides nothing that they had pressed in time (new) *(seed 506101: a room slept for three seconds and closed the ticks from then in the step in which it woke up. The last words of that player were in the same mail)*.
- **Somebody who was sent out for good** and was not told. A room has done it, and nobody is there whose list lacks them. A program without a player that sends out the last one has done it as well: it begins again in the same step (6.8, point 4). If somebody is, they have to say so (3.3).
- **Whoever has lost their chair with the room that gave it**, as long as there is no seat for them (5.8, new). No room but the one that gave them the chair has ever had them on its list, and that one has not taken it back. And when the next one began, it did not have to wait for that list: it did not know that it misses one, or the one that it missed had come by then (new: another one that somebody has is from the room before, *random matches, seed 329496*), or nobody who had said yes to it said that they have it, or half of its patience was over (6.3, rule 5). That ticks were settled after they had come says nothing: for that nobody needs the list *(random matches, seeds 117797, 122551 and 166771: 4, 32 and 21 ticks)*. The match goes on, and neither they nor their player have a chair there. Somebody who is refused asks again after 120 steps, and from one refusal to the next it took 210 to 230. So if a seat was free, with the door open, in 240 of the quiet steps, they had to get it, and it counts.
- **Whoever's own player had their chair at another PC and has left again** (new), in the same way as long as there is no seat for them. The room does not know them any more, they come anew, and the match may be full by then (3.3). As long as that other PC is there they have to read that their player is there. *(Random matches, seed 446855: a laptop that slept, and of the four who sat there afterwards two had crashed.)* Only a room that has had them on its list can give their chair away. On the list of any other one their player may still sit where they were before: then it is lost with the room that gave it, as above (new, *random matches, seed 1062438*).
- **An order of a host** who has left, is not the host any more, or whose machine was the room and is it no more, or hears too few: then it is over (5.7). A ban that everybody in the match had on their list stays.

**The program** is `rooms.main` in `tools/rooms`, built as `out/rooms.exe`; what its words do are functions in `net/lab/main.blood`. It is a package of its own because Blood lets no package that others depend on hold a program that provides the PC, and because an `@export` in `net` would force `allow_ffi` on every game (both seen while building).

| Words | What it does |
|---|---|
| `match FROM COUNT` | Plays the seeds `FROM` to `FROM + COUNT - 1` on all processors. For a match that goes wrong it writes "seed S: step N, machine M: SENTENCE" and goes on |
| `cut FROM COUNT` | The same with one thing certain, for line 3 of the plan: in each match the lines between two parts of the players are dead for 60 to 1,200 steps, in both directions or in one, and meanwhile the holder crashes, sleeps, says goodbye or goes on |
| `tale SEED` | Makes that match as small as it gets and tells it step by step |
| `still COUNT` | Line 3 of the plan, see 11.7 |
| `known` | The known match, 11.6 |
| `time` | A match with 1,000 things, 10.3 |

It writes first how many matches each kind of trouble struck, how many changes of the room there were, and how long after the trouble all played on: the middle and the longest (275 steps in the proven code; measured, breaker, `s-full`). The last line is the proof:

    100000 matches, N worlds compared, 0 differ, C changes of the room, P new matches by a press, R by a restart, K kinds of trouble, each in at least 5000 matches

It ends with 0 only if that many matches were played, none went wrong, N is at least 500 for each match, every kind struck in at least 5 of 100 matches, and P and R are not 0. A usual match has about 7,000 worlds to compare, the shortest of 400 had 977 (measured). `cut` ends with

    20000 matches cut in two: in A both parts closed ticks, in B the part without the old holder went on, in 0 both did for good, P new matches by a press

and with 0 only if A and B are at least one in ten and as many worlds were compared, which it writes in the line before.

The breaker's matches took 65 ms each on one processor (measured, `s-full`), so 100,000 take about seven minutes on 16, and ten with the longer quiet end (reckoned). `blood test` plays eight: "storm: a random match goes on when it can, and all worlds are right". Eight find only the coarsest bugs, such as a room without a lease. What random matches ever found in the proven code is found by 10,000 (reckoned from the first seed that showed it, times three); for what they never found the scenes and the model are there.

## 11.4 Bugs to plant

`accept.bugs.main` plants each alone in a copy of the repository, and the test named beside it has to pass before and fail after. How it works: `checks.md`, part 6. They stand in `room_bugs()` in `tools/accept/room.blood`, one line each: the file, the words that are right, the wrong ones, and the test. Those of the ground (packets, lists, rules, worlds, pictures, the stand-in) and of the numbers in `net/numbers.blood` are there and not repeated here. Whoever writes a rule plants its bug, in the same form. The core has these:

*Trial*: who found the same bug when it was planted in the code or the model of the trials (measured, breaker, moves and the model). A seed is that of a random match; "nobody" means 4,000 random matches in vain.

| What is wrong | Part | Trial | The test that has to find it |
|---|---|---|---|
| A yes to somebody else does not end the words of the old room | 6.3, rule 2, second line | seed 412 | yes: binds although the answer is lost |
| Whoever names itself forgets whom it said yes to before | rule 2, first line | nobody; the model after 10 steps | yes: whoever names itself afterwards is still bound |
| A room goes on after its yes to somebody else | rule 2, third line | nobody | yes: whoever says yes to another is no room any more |
| Whoever hears the room says yes all the same | rule 3 | moves: seed 0 | yes: not while the room is heard |
| A room under whose number nothing can be settled any more keeps to it; or gives way as well when a tick is settled there, while the others may still be enough, or for those who named themselves; or counts whoever was silent for a second, or drops whoever was silent for 8 steps; or looks only at its rule, or only at the one before; or leaves out the words that it has, or those that others have, or counts whoever has left; or a guest that hears it says yes in its place (thirteen rows) | rule 3 | random matches, seeds 82677, 92449 and 95985 | yes: a room takes a higher number that names it ...; yes: a room is over when so many have said yes ...; yes: a room is over also when only the rule before ...; yes: a room is not over as long as it is enough ...; yes: not while the room is heard, also when nothing can be settled under its number |
| Every word from `least` on counts | rule 4 | - | yes: between two numbers only the one it said yes to counts |
| It begins although one of those who said yes knows more | rule 5 | moves: seed 3 | begin: waits for whoever knows more |
| The rule before the last is not asked | rule 5 | nobody; nor the model, 20 million states with 3 players | begin: both rules until a tick is settled |
| Whoever says yes counts in `had` | rule 5 | nobody; the model after 9 steps | begin: a yes does not say that somebody has a tick |
| A term counts with its own rule alone | rule 5 | seed 2,112 | begin: a term counts only with both rules |
| `before` of a new term is the new rule | rule 5 | the model after 9 steps | begin: the new rule stands beside the old one |
| Ticks of another history count | rule 6 | seed 2,340 | settle: a tick of another history is not the same tick |
| Whoever is more than 128 ticks ahead is not listened to at all | rule 6, the end | what the proven code does | want: whoever is far ahead in another history is heard all the same |
| What the old room said after the cut is kept | rule 7 | seed 0 | word: what the old room said after the cut is taken back |
| The last seat is left out when guesses are compared | rule 7, the end | - | guess: every wrong guess is run again |
| Going back begins one tick late | rule 7, the end | - | guess: every wrong guess is run again |
| Only whoever stands in the present number is in the new rule | 6.4 | what the proven code does | rule: a slow member does not set off new numbers |
| Somebody who has gone can be named | 6.5 | nobody | goodbye: whoever has gone is not named |
| Whoever left out of a newer number counts as one who never had the word | 6.6, point 4 | - | goodbye: a word that was used and forgotten is for nobody |
| A guest gives its word to the last yes at once, heard or not | 6.6, point 1 | - | goodbye: a guest who leaves just after the holder crashed costs nobody the match |
| What comes from the match that was just left is dropped; or every `NO` from there ends the last words | 3.2, 3.3 | the referee knows nothing of a goodbye (random matches, seed 494961) | goodbye: the answer of the heir ends it; goodbye: somebody who is told once more that they are out still says it |
| With the list of another history a machine begins and takes words all the same | 5.8 | - | list: whoever went over without its list counts nobody |
| It never begins, although the last words of somebody who stood in its line or in the one before are enough; or it does so at once, or with the yes of somebody whom it does not know; or it takes such words when they do not say whose they are (nine rows) | 5.8 | random matches, seeds 705785 and 656326 | list: whoever knows nobody of its number goes on with the words that somebody of that number gave it |
| It leaves out the words that somebody else has only lent, or never says that it can be named; or counts them although their owner knew more or stood in an older number, or without a yes; or says that it can be named at once, without enough words, with words of its own that are only lent, or for somebody who has left or is silent (fourteen rows) | 5.8 | random matches, seed 1056030 | list: whoever knows nobody of its number counts the words that somebody has only lent, because they say where their owner stood |
| It counts a word of which nobody says that it is lent | 5.8 | random matches, seeds 2497, 4705, 6924, 13493, 13986 and 16028: two halves went on | list: whoever knows nobody of the first room of a match does not count a word that is not lent |
| The next one takes the word only when it stands in the number of whoever left; or counts out who has a say by the number in which it stands; or by one of which it cannot know who is who | 6.6, point 4 | random matches, seeds 22870, 34007, 51299 | the two tests goodbye: the next one takes the word also when ... |
| Whoever hands on last words leaves the one in them who has left without them | 6.6, point 2 | the same | goodbye: whoever hands on last words says whose they are now |
| Whoever cannot tell whose word it is now keeps last words to itself, tells everybody also while all is well or when the word is its own, or only the one at the place that was named, or also of somebody whom nobody counts (five rows) | 6.6, point 2 | random matches, seeds 323887, 325724 | goodbye: whoever cannot tell whose word it is now tells everybody that they have left; goodbye: whoever has heard last words hands them on to the heir |
| Last words are handed on only to whoever has to take the word, also when nobody hears that one; or to everybody at any time, also when that one is there, when the word is for whoever hands them on, or to somebody who has left (five rows) | 6.6, point 2 | random matches, seeds 274120, 366500 | goodbye: two leave for each other, and of those who are left each has heard only one of them; goodbye: while whoever has to take a word is silent everybody hears of it |
| Whoever comes into another match and is out in the same step says nothing in the one before, or only once | 6.6, point 2 | beside random matches, seeds 15705, 71154 and 86825 | goodbye: whoever leaves two matches in one step says its last words in both |
| Whoever leaves says it only once the first time; or a program that ends says it twice more in the next step | 6.6, point 2 | random matches, seed 74505 | goodbye: whoever leaves has said it often enough after one step; referee: whoever leaves says it twice in that step, and once in every other one |
| The heir looks whether it is adrift before it takes the word | 6.6, point 4 | - | goodbye: no press is lost |
| What somebody said before their chair was somebody else's counts from the beginning | 6.6, point 4 | - | goodbye: what somebody said twice before the chair was somebody else's counts without a third time |
| Whoever has said yes to somebody who left in the same moment as the room waits for them | 4.6 | - | goodbye: nobody waits for whoever left in the same moment as the room |
| An heir to whom a world was sent gets only the ticks after it, or only those before it (two rows) | 6.6, point 2 | - | goodbye: an heir to whom a world was sent gets the ticks after it and those before it |
| Whoever is to be named does not say that their list is old | 6.5 | - | list: whoever says that theirs is old is named after somebody whose list is new |
| Last words of somebody who is not on the list are dropped, or only when somebody else hands them on; or they count for any stay, from any line, or after one packet; or all of them are kept, or also for the next match | 6.6, point 4 | random matches, seed 55566 | goodbye: last words count also when the list that says whose they are comes later |
| Whoever is on the way back into the same match hears no last words, or everything that a player says; or whoever has their chair here under a later life is shown no list, or also when they stand in this number, have a word that does not count here, or have no chair; or by that list nobody looks for those whose last words they keep, or tells of them after one packet, from any line, for any stay or start, or also what somebody unknown has said, or not what somebody of this match has handed on; or whoever can go on with that list does so as well (fourteen rows) | 3.3, 6.6, point 4 | random matches, seed 320815 | goodbye: whoever has another life by the newest list tells whoever shows it what it has heard; stranger: whoever has a word that is needed here gets the list, also from an older number; goodbye: last words count also when the list that says whose they are comes later |
| Last words that somebody hands on who is not on the list are dropped; or they count when a list has that start, on whatever line it came; or twice, however often they came; or again and again; or without any such list; or only when whoever hands them on has a chair with that very start; or they take the place of what the leaver said (nine rows) | 6.6, point 4 | random matches, seeds 67608, 917504 | goodbye: last words count also when the list that says who hands them on comes later; goodbye: last words count from another program of somebody who has a chair here; goodbye: last words count also when the list that says whose they are comes later; goodbye: whoever was out before this machine came says which place they had |
| Whoever leaves does not say which place it had; or says it also with a list of another history, or on top of the word of whoever sat there before (three rows) | 6.6, point 4 | random matches, seed 34457 | goodbye: whoever leaves says which place it had |
| Whoever never had somebody on a list cannot tell whose last words these are; or not when somebody else hands them on, or when it has that chair now; or it takes the first place with that life (four rows) | 6.6, point 4 | random matches, seed 34457 | goodbye: whoever was out before this machine came says which place they had |
| The words that somebody had who leaves are lost when no list here has them; or they count from anybody's line, also of somebody who was sent out or banned, or only while their player has a chair; from the first packet on, also when they are for somebody else, from a number of which nobody knows, or when it could be somebody with a say there or somebody whom this machine knows otherwise; or it does not say yes to their number, or does so although it hears its room (nineteen rows) | 6.6, point 4 | random matches, seed 262 | goodbye: whoever leaves brings the words that they had, also when no list here has them |
| What somebody hands on about a chair that has gone says nothing to whoever came over later; or it counts also when they say it only once, stand in another number or may lack the newest list, or when the list has somebody else with this life there, or what they say about somebody without a say is not kept (six rows) | 6.6, point 4 | random matches, seed 293763 | goodbye: whoever stands in the same number with the newest list says who had a chair there |
| Whoever leaves brings a word out of a history older than the one right before; or one out of a newer number does not count any more, or a word that is only lent goes by the number of whoever brings it (three rows) | 5.8 and 6.6, point 6 | found by reading | goodbye: a word out of an older history may be somebody else's here |
| Only the holder sends its heir the list; or everybody does, also to the holder; or also a list of another history | 6.6, point 2 | random matches, seed 30392 | goodbye: whoever leaves while nobody holds the room sends its heir the list as well; goodbye: whoever leaves sends no list to the one who made it, and none of another history |
| Whoever leaves says so only to those who have a chair in its list, or not to somebody who was last heard in another match, or to somebody twice in a step; or it closes the line to somebody of whom it does not know that they are there; or it says so also in the match into which it goes | 6.6, point 2 | random matches, seeds 45168 and 150389 | goodbye: whoever came while this machine heard nothing hears its last words as well; goodbye: nobody of the match into which somebody goes ... |
| The list that the own room named is one of another history, because somebody in a newer number hands it on, or the next holder sends it itself; or every list with that mark is the own one (six rows) | 3.3 | random matches, seeds 6948, 61054, 98012 | list: the one that the room of the own number named is its own, whoever hands it on |
| Of somebody without a chair here only the room's word counts for a newer number; or any number that they say | 6.8, point 2 | random matches, seeds 34070, 58597 | again: no new match is opened while a room of the old one is heard; again: a stranger who spoke of a newer room keeps nobody waiting once they are gone |
| It takes no word out of a newer number of which it has no list, although whoever leaves says which place they had there; or also out of an older one, or when they do not say it, or with another life, or when they have that word only lent (five rows) | 5.8 | random matches, seed 962088 | list: whoever knows nobody of its own number lends a word out of a newer one |
| With the list of a newer number it takes no word at all, not even to lend it; or one out of any newer number; or it does not note that the same list came once more | 5.8 | random matches, seeds 13655, 29376, 68300, 75681 | list: whoever knows nobody of its own number lends a word out of a newer one |
| With the list of a newer number it takes no word of somebody whom it knew by its own list; or one of anybody in a number that it remembers, one of them in any number, or only one out of its own; or it takes whoever has the chair now for the one before, or for somebody whom it knew; or it forgets them in the next number of its own room, or still knows them in a third history (eight rows) | 5.8 | random matches, seed 119065 | list: whom a machine knew by its own list it knows in that number also by another one |
| Whoever goes over into another history forgets its words for good; or counts them before the right list is there; or takes somebody else with the same life for whoever gave it, or somebody with another life; or notes who gave them only after the list of the other history is here (seven rows) | 5.8 | random matches, seed 79362 | list: whoever forgot a word on the way into another history has it again with the list; list: a word that was given stays until this machine goes over |
| A machine forgets who had a chair although the next history grew right out of its own and they have a say from before; or it remembers them also in one that did not, or whoever has a say only since then (four rows) | 5.8 | random matches, seed 770515 | list: whoever had a chair in another history says nothing in this one |
| By the right list a machine does not know again who was there before it and has no chair any more; or it believes that also when somebody else has that very life, or of anybody (three rows) | 5.8 | random matches, seed 388093 | list: whoever was there before this machine came is the same in every history that has it; list: whoever forgot a word on the way into another history has it again with the list |
| A holder's list under its own number counts only when a word names it; or also when a word has named another one, when this machine has said yes to somebody else since, or when it is older than the one here; or a newer one of the same holder does not; or it is no yes to that number (six rows) | 5.8 | random matches, seeds 207553 and 299885 | list: the one that a holder sends under its own number counts without a word of it |
| Whoever knows nobody of its number does not take the list of the history right before; or takes it although it knows them, from an older or a newer number, from somebody else's, from somebody who may lack the newest one, for a newer one that it has, or when it is not in it itself; or takes a word or a world for such a list (fourteen rows) | 5.8 | random matches, seed 26499 | list: whoever knows nobody of its number takes the list of the history right before |
| Whoever comes into the number under which their list came knows nobody; or not when it is a later one of the same room; or also when it is another room's, or one from before that list, or of an older history; or they hand on that list under their own number, or any list under an old one (seven rows) | 5.8 | random matches, seed 4913 | list: whoever goes over needs a list of the new history or of the one right before; list: whoever has one from another number hands it on under that one |
| A list is handed on under one's own older number to somebody who stands in the newer one from which it came as well; or under the newer one to everybody, or only to who stands in just that number; or under an older one of one's own room (four rows) | 5.8 | random matches, seed 1308398 | list: whoever stands in the newer number of a list gets it under that one |
| The list of the history right before is like that of any other; or any list is like it; or nobody notes in which history theirs was made | 5.8 | random matches, seeds 2939, 16292, 17008, 18209, 18707 | list: whoever lacks only what has changed since the history right before goes on with everybody; list: whoever goes over needs a list of the new history or of the one right before |
| Whoever is stuck hands on only the newest list of which they know, and takes no other | 3.3 | seeds 10958, 12171 | list: whoever does not hear this machine gets it, once nothing has come forward for a second; list: under the same number ... |
| Whoever says `fit` 0 does not get the list that they say they have; or gets it from somebody who knows nobody themselves, or before anybody is stuck; or does not learn from an older number of the same room that it counts (four rows) | 3.3 | random matches, seed 538915 | list: whoever does not hear this machine gets it, once nothing has come forward for a second; list: whoever knows nobody of its number takes any list of that room, also when it has heard of a newer one |
| A list of the same holder under a newer number is one of another history | 5.8 | seed 18499 | list: whoever misses the list of a room that is gone takes it from anybody who has it |
| Whoever has the list of another history hands on no last words, or nobody does when they were said out of a number above its own (two rows) | 6.6, point 2 | seeds 8510, 394447 | goodbye: whoever has heard last words hands them on to the heir |
| A new room begins with the list it has, although somebody who said yes has the newer one that it knows of; or it waits for it for good; or it waits although nobody has it; or they do not send it along, or only once they are adrift | 6.3, rule 5 | whoever came last is out for good (random matches, seeds 2820, 5714) | begin: a new room waits for the list that it knows to miss, when somebody who said yes has it; list: whoever says yes to somebody who misses the list sends it along |
| They send it along once, and again only after 20 steps; or everybody who misses it gets it every four steps (two rows) | 6.3, rule 5, and 3.3 | random matches, seed 505876 | list: whoever says yes to somebody who misses the list sends it along; list: whoever does not hear this machine gets it, once nothing has come forward for a second |
| A new list goes out only 20 steps after the one before | 5.8 | the same, seed 2820 | list: a newer one goes out soon, however lately the last one did |
| Nobody but the holder sends a list; only whoever says that they miss it gets it; or any list counts from anybody | 3.3 | nobody goes on (random matches, seeds 66, 268, 303, 1179, 1268, 1349, 1571, 1654) | the three tests list: whoever misses the list of a room that is gone ..., missed somebody's coming goes on ..., slept while somebody came ... |
| Whoever is stuck knocks at everybody who sends it a `ROOM` of somebody else | 3.3 | nobody goes on (random matches, seeds 756, 1214, 1780, 1954) | stuck: whoever is stuck takes the ticks that somebody else hands on |
| Only the room says why somebody is out; or a guest says it without the present list, or to somebody who is not adrift; while it is adrift to nobody, or also to somebody whom it never knew; when the other PC has left again to nobody, or also while there is a room, or also to whoever was only away for too long | 3.3 | random matches, seeds 402, 455, 1806, 3752, 96186 | stranger: a guest tells somebody who is out why, like the room; stranger: whoever was banned and did not hear it learns it ... |
| Whoever does not hear the guest gets only the reason; or the list also when they stand in another number or hear the guest, or when it is not the newest or not of this history; or in every step, or once for each of their packets after a sleep (seven rows) | 3.3 | random matches, seeds 49199 and 70569 | stranger: whoever is out and does not hear a guest of the same number gets its list |
| Whoever has said yes to the number of somebody who is out takes its own list for old; or never does so when somebody is named whom it does not know, or not when the room spoke of another list, or when its own is from another history, or when somebody stands in a newer number (five rows) | 3.3 | random matches, seed 295282 | stranger: whoever is out and does not hear a guest of the same number gets its list; list: whoever hears that somebody unknown is to hold the room speaks to them at once |
| Whoever knows nobody of its number refuses the list of that room when it has heard of a newer one, or when it comes under an older number of that room; or takes also one of somebody else's room or of an earlier line, or one while whoever stands in the newer number is still heard (and that is asked of somebody who was heard long ago, who stands in an older number, or in another room), or an older one of the same number (eight rows) | 3.3 | random matches, seeds 415167 and 492764 | list: whoever knows nobody of its number takes any list of that room, also when it has heard of a newer one |
| Whoever has the list from two rooms before knows nobody although the last room goes on with the very list of the one between; or knows everybody also when that one has changed since, when the last room changes it later, when they knew nobody there already, or when the list was named by a room in which they never stood; or whoever only misses changes of one room knows nobody once it changes the list again (eight rows) | 5.8 | random matches, seed 372900 | list: whoever goes over needs a list of the new history or of the one right before |
| Whoever is stuck believes a list of another number, or also when it has a chair there; or does not see that it is banned, was sent out, or that another machine of theirs has the chair; or does not say which place it had, or says it also with a list from another history (seven rows) | 3.3, 6.6 | random matches, seeds 49199 and 70569 | list: whoever is stuck sees by a newer list of their own number that they are out; list: whoever is out sees it by the list of somebody who came later ... |
| Whoever stands in an older number and has a word that is needed here gets no list; or gets it also in the same number, when that word does not count here or was only lent, when nobody would believe them, while the match goes on, by a list that proves nothing, or beside their last words; or they take no notice of it, or go also without such a word, with a chair in it, or when they have heard of a newer number; or they close their lines, do not come back, give up after 120 steps, knock on when nobody is left, or do not read why they are not let in (twenty-two rows) | 3.3, 6.6 | random matches, seed 304446 | stranger: whoever has a word that is needed here gets the list, also from an older number; list: whoever has the word of somebody and no chair by the list of a newer number gives it away and comes anew; list: whoever is out in a newer number gives the words that they have to those who need them, and comes back |
| The room sends its list only to somebody with another life who says that they miss it; or also after last words; or whoever is stuck leaves the list of a holder whose number they passed over; or takes it before they are stuck | 3.1, 3.3 | the match goes on, and one of them stands still for good (random matches, seed 12414) | list: whoever speaks with the life that they had before gets it, also when they do not say that they miss it; stranger: a list under a number that counts no more tells whoever is stuck that they have another life |
| Whoever is on the way does not look for their chair in the list of the next room; or looks in every list, or also in that of a guest (three rows) | 3.1 | random matches, seed 77870 | list: somebody who came back when the holder crashed knocks again; stranger: whoever is on the way sees by the list of the next room that their chair is gone |
| Whoever has just left calls somebody a stranger who hears its last words at that moment; or nobody at all | 3.3 | random matches, seed 11796 | goodbye: whoever hears the last words is not told that they are a stranger |
| A player who asks for the place where they are already does not hear for ten seconds that their chair is gone; or a `STRANGER` calls somebody back who is on the way to another place | 3.3 | random matches, seed 253351 | stranger: whoever asks for the place where they are already still hears that their chair is gone |
| Whoever is stuck believes a late `STRANGER` of somebody who has said yes to them since then; or none of theirs any more, however long they are silent | 3.3 | random matches, seed 16932 | stranger: a late one of somebody who has said yes to this machine changes nothing |
| Whoever cannot read the rows of a word drops all of it; or takes it for one that ends where they begin | 3.6 | random matches, seeds 771, 9856, 11276, 13176, 16810 | word: ticks that begin after a hole are left out, and the rest counts |
| While a world is on its way the room's word has no rows; or it counts as a match that falls behind when these rows do not fit | 5.2, point 3 | random matches, cut in two, seeds 16757 and 17152 | joiner: the ticks after a world come with the next packet, and not after one more way there and back; trouble: a world that is too large, and pads that are too large |
| A far room that pauses in every round trip is taken for gone each time | 4.6 | random matches, seeds 5459 and 12642 | gone: a far room that waits is not taken for gone in each round trip |
| A guest greets nobody at seven of the nine places who was last heard in another match | 4.2 | random matches, seed 19241 | stranger: whoever has just come from another match is greeted like everybody else |
| Whoever is stuck believes only those on their list that they are out | 3.3 | random matches, seeds 9856, 13459, 17961 | stranger: whoever is stuck believes anybody in the match that they are out |
| The wish for the door is forgotten with the next one, because an old list shows it as done | 5.7 | random matches, seeds 26711, 64254 | host: the last wish for the door stays until there is another one, whatever the list here shows |
| The host's machine forgets a ban once that chair has another life, bans whoever has the chair by then, or keeps the ban when somebody else has had the say or in its next match | 5.7 | random matches, seeds 66399, 414396, 469904 | host: whoever is banned goes also when they have come in once more ...; the say passes on; whoever is cut off carries out no order ... |
| A room that is adrift carries out an order, says it in its packets, or keeps it when somebody else holds the room | 5.7 | random matches, seeds 492, 1899 | the three tests host: whoever is cut off carries out no order ..., a room that is adrift keeps the order ..., whoever turns to somebody else ... |
| A machine keeps silent towards strangers in a match that it had left once | 5.4 | random matches, seed 1913 | stranger: whoever has left a match and is in it again answers like anybody else |
| A list counts only when a word has named it; or one from before the last change names itself again, by a late word, a late piece or somebody who hands it on; or one under a number that does not count; or whoever takes it goes on as the room, or as if it knew everybody there (twelve rows) | 3.7 | random matches, seed 28426 | list: the one that the room itself sends is the last one, also when none of its words has come |
| A piece of a list that looks older is dropped (two rows) | 3.7 | - | list: a guest takes every list of its holder, also after 255 changes and one with fewer |
| The shift of the patience has no end | 4.6 | - | patience: a hundred attempts in vain end nothing |
| A late packet of somebody who had lost everybody says that they have again; or nobody's packet ever says so (two rows) | 3.5 | random matches, seed 721276 | patience: a late packet of somebody who had lost everybody does not say that they have again |
| Whoever is named again gets another number | 4.6 | 2 | patience: nobody asks the same one again under a new number, unless somebody spoke of a higher one |
| To give the room up is a sign of life | 4.6 | random matches, seeds 82677 and 92449 | stuck: whoever has given the room up for somebody who is gone ... |
| More than one tick in a step only after a change of the room | 4.7 | - | pace: after a second without any line nobody is ahead for long |
| A new room calls the presses late that went to the one before | 4.4 | 7243 | pace: a new room says how early somebody's presses come once they have said yes to it |
| A room calls the presses late of whoever it does not hear | 4.4 | 96353 | pace: a room says nothing about the presses of whoever it does not hear |
| A guest goes on making up for a silence of which the room says nothing any more | 4.4 | 10628, with a program without a player in each match | pace: what a room said in a silence is forgotten when it says nothing more |
| A guest that stood still waits until the room tells it that it is late | 4.4 | measured beside 96353 | pace: whoever stood still knows before the room does that its lead is gone |
| Whoever is too early gives back one tick in 17 steps, also where the room loses as much | 4.4 | 571473 | pace: whoever is too early gives it back also in a match that goes slower than the clock |
| Whoever has held the room makes up for what an earlier room had said of its presses | 4.4 | 590225 | pace: whoever has held the room forgets what was said of its presses before |
| Whoever is far away runs the ticks that they miss at every look, until the room speaks of a press after that | 4.4 | 3213 and seven more | pace: whoever is far away runs the ticks that they miss once and not three times |
| What somebody far away gains or gives back with a lean is not counted; what they have gained counts for good | 4.4 | 9920 and four more | pace: whoever is far away gains or gives back what is missing once and not three times |
| The holder writes down for ever what its own ticks give back | 4.4 | | pace: after a crash the new room catches up, and its own player waits for it |
| The heir counts a word that is only lent for itself | 6.3, rule 5 | the model after 6 steps | lent: the heir does not begin with it |
| Whoever is named counts a word that is only lent and does not know as much | 6.3, rule 5 | the model | lent: whoever is named counts it if they know as much as its owner did |
| Nobody notes that the leaver knew more; or that the owner of a word that comes along did | 6.6, points 4 and 6 | the model | lent: the heir takes the word at once and says how much its owner knew; lent: the word goes on to the next heir, with what its owner knew |
| In the choice a word that is only lent is like any other | 6.5 | - | pick: a word that is only lent counts for whoever knows as much as its owner did |
| In the choice whoever has no say counts for nothing, not even with the words of others, and is never named; or is named although somebody with a say can be | 6.5 | random matches, seeds 2254, 3257, 5785 | pick: a word counts also with whoever has no say, and they are named when nobody else can be; begin: somebody without a say is named when only they know enough for a word that is lent |
| A list from before the room asked everybody again is refused by whoever has heard of the newer number; or one of any older number is taken (four rows) | 3.3 | random matches, seed 399862 | list: under the same number whoever is stuck takes the one that has changed more often, from whoever is in it |
| So it is by whoever stands in the newer number; or they take any older one of that room, or knock at somebody who only hands on its ticks (three rows) | 3.3 | random matches, seed 494350 | list: under the same number whoever is stuck takes the one that has changed more often, from whoever is in it; stranger: the room is with somebody who came while nothing was heard |
| Whoever has heard of a newer room refuses the newer list of the one in whose number they stand; or takes one of any older number for it, an older one, or one that says nothing to them because their own is from another history (four rows) | 3.3 | random matches, seed 744221 | list: under the same number whoever is stuck takes the one that has changed more often, from whoever is in it |
| Two who are stuck stand in the same number, one of them has the newer list, and the other one never learns it; or takes an older one for newer | 3.3 | random matches, seeds 11249, 14897, 19129 | list: under the same number whoever is stuck takes the one that has changed more often, from whoever is in it; list: whoever does not hear this machine gets it, once nothing has come forward for a second |
| Whoever lacks the last list keeps the one that they have to themselves, although somebody who says the same has an older one; or a list from before takes the place of one that came under a newer number, or refuses even the one that was named or that the room itself sends (eight rows) | 3.3 | random matches, seed 711275 | list: whoever does not hear this machine gets it, once nothing has come forward for a second; list: under the same number whoever is stuck takes the one that has changed more often, from whoever is in it; list: whoever misses the list of a room that is gone takes it from anybody who has it; list: the one that the room of the own number named is its own, whoever hands it on |
| Whoever is adrift, hears somebody at my place and does not say yes to my number is taken for somebody who knows me; or gets the list although they hear a room, although they do say yes, or before their yes can be here (four rows) | 3.3 | random matches, seed 2879 | list: whoever is adrift and does not say yes to the same number gets it, although they hear somebody at this place |
| Whoever left with a word that was only lent counts as one who never had it | 6.6, point 4 | the model | lent: the word goes on to the next heir and to nobody else |
| The heir forgets a word that is only lent because no rule that it knows counts it | 6.6, point 6 | the review of the lent word; the sharper stories of the model | lent: a word that no rule here counts stays for as long as its owner knew more |
| The heir forgets the word of somebody without a say at once; or keeps it although their chair is free, or by the list of another history; or of two lives it shows the one that has no say here, or whichever came first (five rows) | 6.6, point 6 | random matches, seed 56695 | goodbye: the heir keeps the word of somebody without a say until their chair is free |
| A machine goes over into another history without its list and forgets a word that is only lent; or it stays although it has the list and forgets nothing | 5.8 | the review of the lent word | lent: nobody goes over into another history and forgets a word that they have only lent |
| Of a word that comes along nobody asks how much its bringer knew; of several the last one counts for all of them; last words keep quiet about it; or going over makes a lent word a whole one | 3.5, 6.6, points 4 and 6 | the review of the lent word | the four tests lent: a word that comes along ..., of several words ..., last words say ..., a word stays lent ... |
| Of several words that are only lent the highest `need` counts for all of them | 3.5, 6.6, point 4 | random matches, seed 140711 | lent: a word that nobody can use takes no other one with it |
| "I have your word" is said while it is only lent | 6.6, point 4 | - | lent: the heir takes the word at once and says how much its owner knew |
| A new match is opened with a word that is only lent | 6.8, the fifth condition | - | lent: whoever is stuck opens no new match with the word of somebody who knew more |
| An heir without a say counts as one who had the word | 6.6, point 4 | seed 11065 | goodbye: the word of somebody whose heir had no say and has left too is for the lowest place that is left |
| Whoever has the chair of the heir by now hides that the heir has left without the word, or whoever has the chair of somebody at a lower place does; or it is not looked at whether they had it (three rows) | 6.6, point 4 | random matches, seed 271374 | goodbye: whose word it is does not change when somebody else has the chair of the heir |
| The heir waits for the last ticks for good | 6.6, point 4 | seed 483 | goodbye: the heir waits for the last ticks only as long as it hears whoever left |
| A room that goes looks only at the list and the ticks of the others, not at their lines; or also after a crash, or also at the third attempt, or before the say or before whether they may be stopped, or in one direction only; or whoever says that they hear themselves reaches one more, or somebody who still waits for the world does not count (nine rows) | 6.5, below the points | random matches, seed 972590 | pick: a room that gives itself up names whoever reaches the most of the others; pick: whoever is named can hold the match, and somebody is named whenever anybody can; goodbye: the room goes to whoever reaches the most of those who stay |
| Whoever lacks only the list gets the word after somebody who has not come over; or they get it also when they have the list, lack a world, have not come over themselves, or when no list goes along; or only as long as they speak in every step (six rows) | 6.6, point 1 | random matches, seed 903498 | goodbye: whoever lacks only the list gets the word before somebody who has not come over |
| Whoever leaves gives their word to somebody lost who sleeps, before somebody who has just got a chair | 6.6, point 1 | random matches, seed 13655 | goodbye: whoever cannot wait gives its word to somebody who is there |
| Whoever comes back with another life says no last words for the one before | 6.6, point 1 | random matches, seed 17472 | goodbye: whoever comes back with another life gives the word of the one that they had |
| Whoever reads that they are out gives their word to whoever speaks most | 6.6, point 1 | seed 483 | goodbye: whoever hears that they are out gives their word to the one who says so |
| The heir takes it although it has said yes to less | 6.6, point 4 | the model after 6 | goodbye: the heir counts the word only when it has said yes to as much |
| The heir is known by its place alone | 6.6, point 4 | the model after 23 | goodbye: a word for somebody new is for nobody else |
| The life in a `PLAYER` is not looked at | 3.1 | M4 in storm-found.md | goodbye: whoever is back at once says yes for nobody else |
| The first words of a stay are never its last | 6.6, point 4 | seed 910 | goodbye: the first words of a stay may be its last |
| Last words are lost when the chair gets somebody else | 6.6, point 4 | seed 1,677 | goodbye: the last words of whoever had the chair before still count |
| The word of somebody whom the heir has never known counts also when they stand in another number, or have it only lent, or when the heir knows somebody else by that place and life (three rows) | 6.6, point 4 | none | goodbye: whoever was out before this machine came says which place they had |
| It counts only in the heir's own number: not in the first one of its line or of the line before, or not in another one of either in which the heir was; or in any in which it was (five rows) | 6.6, point 4 | random matches, seed 388093 | the same |
| Nobody hands on last words | 6.6, point 2 | cut 105 | goodbye: a word that only somebody else has heard finds its heir |
| Only the heir gets the last ticks | 6.6, point 2 | - | goodbye: a word that only somebody else has heard finds its heir |
| Words that are handed on count without the start | 3.8 | - | goodbye: last words that somebody hands on count like the leaver's own |
| The last ticks begin only at what the heir says it has | 6.6, point 2 | the review of agree, S18 | goodbye: an heir to whom a newer world is on its way gets the last ticks |
| The heir's ticks count for whoever left also while `num` is not `state` | 6.6, point 5 | the model after 7 | goodbye: the heir's ticks count for whoever left, but not beside a yes to something else |
| Whoever has left goes on saying yes | 6.6, point 3 | the model after 5 | goodbye: whoever has left says yes to nobody any more |
| The successor is not sent the ticks it lacks | 4.2 | a small test, seed 5 | begin: the others send what the successor lacks |
| Mail that waited during a sleep is a sign of life | 4.2, point 3 | - | sleep: what waited is no sign of life |
| The sums are not compared | 5.6 | a small test, seed 0 | wrong: a machine whose world is spoiled gets the room's, and the second time the field is named |
| A guest compares the sum that it took of a tick when it closed that one itself | 5.6 | random matches, seed 348568 | wrong: a sum from before says nothing of the world that a machine has now |
| Whoever differs says `fit` 0 | 5.6 | - | wrong: both guests differ, the holder crashes, and the match goes on |
| Whoever misses a world says `fit` 0 for ever; or never; or whoever knows more is not looked at, or is waited for although they cannot hold the room; the wish for a world outlives its room (five rows) | 6.5, 5.6 | random matches, seeds 68406 and 86022 | begin: whoever misses the world of a room that is gone ...; begin: whoever misses a world lets somebody hold the room ...; agree: the wish for a world ends ... |
| Whoever was wrong twice is as good as anybody | 5.6 | - | wrong: whoever was wrong twice is not named while there is somebody else |
| `sure()` still shows the world that somebody took before the one that they have now | 8.4 | random matches, seed 58917 | wrong: whoever gets a second world before a tick is settled shows the first one nowhere |
| Whoever wants a world takes one from before what they have, because its pieces have a newer number | 6.3, rule 7 | random matches, seed 74867 | wrong: a world that was packed before the room asked again sets nobody back |
| The visit is not looked at | 5.1, line 4 | - | door: a knock that comes late gives no chair |
| A knock from before gets a chair as soon as somebody else has the one that it was for; or a visit from before counts for good; or whoever is still on the way hears nothing (three rows) | 5.1 | random matches, seed 306880 | door: a knock from before does not take the chair back from another machine of the same player; door: whoever is on the way learns that their player has come in at another machine |
| A later visit gets a new chair at once, whoever sat down there last | 5.1, line 5 | every knock costs every machine a new list | door: whoever knocks again and again with another visit is given a chair three times a second |
| Whoever gave the room away as the only one with a say counts as alone and waits for good | 6.5 | seed 4576 and six more | home: whoever gave the room away as the only one with a say takes it back when nothing comes of it |
| A room that has just begun gives its better home the room back at once, or the holder gives it away for the same knock again and again | 5.3, 6.5 | the room goes to and fro three times a second, and the newcomer never comes in | door: the holder's player gets their chair at a second machine also from a page that gives the room back at once; door: the room moves once for a machine of the holder's player that cannot reach the next one |
| A dropped word still takes a life; the search for one goes round without end | 5.8 | the room stands still for good | door: words that nobody counts any more take no life; door: whoever comes and goes 64 times between two steps does not stop the room |
| A room whose player is on the way to another place answers nobody who names its match; or it answers those who name none as well, or when it is stuck, or when it has a chair elsewhere already (four rows) | 5.1 | random matches, seed 795210 | door: whoever names the match has their chair at once, also while the holder's player is on the way to another place |
| The player's own way ends without a word when somebody comes by themselves whom it had asked as well; or it goes on when it was to them | 5.1 | the player waits for a place that they have given up without knowing it | door: whoever names the match has their chair at once, also while the holder's player is on the way to another place |
| Whoever is not `there` counts as well: their `NO`, their list, a knock of theirs after 60 steps of this way | 5.1 | the player reads the reason of a stranger, or is in their match | door: whoever only stands at the door neither ends the way to somebody else nor leads it to themselves |
| Whoever is not `there` waits 300 steps from their first knock on | 5.1 | seed 23 of "two who knock at each other" | door: knocks that are lost do not begin the wait of two who knock at each other anew |
| A new pack takes the place of one that somebody is taking | 5.2 | nobody else ever gets a world | joiner: whoever asks for another world in every step keeps nobody out |
| A pack is kept for whoever is gone; or not even for somebody who has been silent for 8 steps (two rows) | 5.2 | random matches, seed 957603 | joiner: whoever is gone takes no world any more |
| Whoever comes back keeps the old life | 5.3 | - | door: whoever comes back gets their chair |
| A new room goes on with the press of whoever had the chair before; for somebody else the seat is not even empty for a tick; or it takes a press of the new one for an old one (three rows) | 4.3 | random matches, seeds 43327, 96498, 43117, 416311, 51851, 685207, 660890 | away: a new room repeats no press of whoever had the chair before |
| Somebody is there in the first tick of their chair, or in no other one either (six rows) | 4.3 | random matches, seeds 29969 and 247957 | away: nobody is there in the first tick of their chair, however early they press |
| A machine takes every line in which it ever stood for one of its own history, or none; or a chair from another history for one of its own, or the other way round (five rows) | 4.3 | random matches, seeds 25358 and 90026 | away: a chair from ticks that are taken back begins with the next room; away: whoever got their chair in a room whose ticks are lost begins with the next one; away: whoever has their chair again by the list of the next room keeps their last press |
| Whoever has just come in, or opens a new match, does not know since when the others are there; or it is forgotten as soon as somebody's ids are known better (four rows) | 4.3 | random matches, seeds 10958 and 14310 | away: whoever has just come in knows since when everybody is there; referee: whoever came back with the tick where the next room begins has pressed nothing before it |
| Whoever has set out for another match since closes the line to those who are there; or keeps one to somebody else, or when it is on no way any more (four rows) | 6.6, point 2 | random matches, seed 786221 | goodbye: a line that leads to where the machine is on its way to stays |
| Whoever has a chair again while others still hear its last words asks those for the world as well; or it closes its lines to them | 6.6, point 2 | random matches, seeds 45234, 83321, 90231 | goodbye: whoever is given a chair while others still hear its last words keeps the lines to them |
| The heir answers each packet with last words | 6.6, point 2 | S25 in storm-found.md | goodbye: the heir answers once in a step, however many last words are there |
| A tick is final for the ear as soon as it is confirmed: what a new room puts into it is never heard, or what was heard of it is heard twice | 8.4, point 4 | random matches, seed 41318 | cue: what a new room puts into a tick that it has taken back is heard; cue: what was heard stays heard when a new room takes ticks back |
| A guess of the match before swallows a sound of the new one, from before its first tick or from after it (two rows) | 8.4, point 5 | S27 in storm-found.md; random matches, seed 504869 | cue: a guess of the match before is not taken for a sound of the new one; cue: what was told of ticks that the next match plays anew is forgotten |
| A sound from before a whole world swallows one after it, or one from after it is taken for one before it, and is heard twice (two rows) | 8.4, point 5 | random matches, seeds 1100650 and 1308977 | cue: what was heard from before a whole world is not taken for a sound after it; cue: what was heard from after a whole world is not taken for a sound before it |
| Last words come with ticks of a history that was given up | 6.6, point 2 | S28 in storm-found.md | goodbye: nobody tells ticks that they have no more |
| The line to somebody who is out is closed after two seconds although their word is needed; or only when somebody else has their chair, or only when nobody has it, it stays; or one packet of last words is taken for enough; or the line stays although something is settled under a number that does not count it | 3.7 | random matches, seeds 173485 and 165439 | goodbye: whoever may need somebody's word keeps the line to them; door: whoever hears no refusal reads the reason when the line is closed |
| Whoever gets in somewhere closes the line to somebody whom they had refused at home, and who is on the way there as well; or closes it on the way (two rows) | 3.8 | random matches, seed 332261 | door: whoever gets in somewhere keeps the line to somebody whom they had refused at home |
| Somebody who has no chair any more is named or gets a word | 6.5, point 2 | random matches, seed 172786 | goodbye: nobody who was sent out gets the word or the room |
| Last words come with a world from ticks that were taken back; or with one from before the first tick of its number | 6.6, point 2 | random matches, seed 109531 | goodbye: nobody sends on a world from ticks that they took back |
| Every room gives the life right after the last one | 5.8 | S23 in storm-found.md | life: no two rooms give the same one |
| Whoever comes anew takes a life that it has had before | 5.8 | S23 in storm-found.md | list: nobody takes a life that they have had before |
| The bans do not travel with the list | 5.7 | - | door: somebody banned stays out, also after the room has moved |
| Only the `start` is compared, and the newest line with it counts; the same, and the first line counts | 3.1 | - | door: a copied start speaks for nobody, also when its owner was away (both) |
| `STRANGER` counts only from the holder of my term | 3.3 | - | sleep: whoever lost their chair while they slept gets another one, also when the room has moved |
| Whoever is stuck listens only to those on its list | 3.3 | - | sleep: a guest finds back to a room held by somebody who came while they slept |
| The holder answers `STRANGER` only to its own number | 3.3 | - | house: a player who was away for half a minute is back in a seat |
| A program without a player that has begun again says `NO` with the number of its new match | 6.8, 4 | random matches, seed 6827 | house: the last player reads that they were sent out, although the server has begun again |
| A program without a player that has begun again knows nothing any more of whoever it sent out, or only of those who are not banned; it says it with the number of its new match, or to whoever speaks of any other match (four rows) | 5.7 | random matches, seed 46225 | house: whoever a server has sent out reads it also long after it has begun again |
| `STRANGER` also for somebody whose id sits here with another `start` | 5.4 | - | door: a machine that wakes up does not throw its own player out at the other one |
| A knock with `house` gets place 8 if it is free | 5.1, line 7 | - | door: nobody gets the place of the house by saying so |
| Whoever has a chair here is not knocked at | 5.1 | - | door: two halves get together again by the old link |
| Stuck machines open a match by themselves after 600 steps | 6.8 | - | stuck: two and two for 40 seconds, and nobody opens a match |
| A knock with another start opens a match, and `Term.over` is not asked | 6.8 | - | stuck: somebody who may come back is waited for |
| A new match opens by itself although two who are here could go on, because only one of them had a say in the rule before | 6.8 | - | again: a number of which somebody here has a tick is not over because of the rule before it |
| A new match opens although those in an older number can go on without it (seven rows) | 6.8, 2 | random matches, seed 31483; the model | again: whoever stands in an older number may go on without the newer one |
| A new match opens by the rule before the newest number, although somebody who is here has the first tick of that one (three rows) | 6.8, 2 | the model | again: whoever is here and has a tick of the newest number can still give it to the others; again: a number of which somebody here has a tick is not over because of the rule before it |
| Whoever opens a new match gives their word to the heir that they had, or to somebody who has left | 6.8, 2 | the model: a hundred million stories, 11 with two matches | again: the word of whoever opens a new match is for somebody who has started the game again |
| A new match opens, or a stuck holder gives a chair, in the very second in which somebody has left (five rows) | 6.8, 2 | the model | again: nobody opens a new match while the last words of somebody may still be on their way; again: nobody is let into a match that somebody has just left; alone: whoever leaves last may have lost their chair before |
| Whoever said goodbye and starts again counts as gone with their word; or as there although their heir is gone as well (nine rows) | 6.8, 2 | the review of the lent word; the model | again: whoever says goodbye and then starts the game again has given their word away; again: a word that was given away is gone only with whoever has it |
| A knock from a second PC of the same person counts like a new start on the first | 6.8 | the first one sleeps and goes on alone when it wakes up: two matches (random matches, seeds 543, 779, 1902) | stuck: a second PC of the same person proves nothing |
| The list of the new match is not followed | 6.8 | - | stuck: one press takes along whoever is left |
| Whoever has opened a new match goes back into the one before, or into one from before that, when its list comes | 6.8 | seed 942238 | stuck: of two new matches out of the same one everybody goes to the lower number |
| Whoever is left alone waits for ever; or one of the conditions of 6.8, 3 is left out (twelve rows) | 6.8 | - | alone: whoever is the last one left goes on by themselves ...; alone: nobody goes on by themselves ...; alone: whoever leaves last may have lost their chair before |
| Whoever has their chair again by an older list is somebody of whom nothing is known; or is not, also in another match | 5.8 | random matches, seed 68961 | list: whoever has their chair again by the list of the next room has pressed what they had pressed; list: whoever has the same chair in another match is somebody of whom nothing is known |
| Whoever has the list of another history before it goes over there takes its words along | 5.8 | reading the two joined mends | list: whoever is named may have another history, and then a word is somebody else's there |
| Whoever goes over to another history still takes a life of the old one for gone | 5.8 | reading the two joined mends | alone: whoever left in another history is not the one who has that life now |
| Whoever falls asleep right after leaving never says it | 6.6, point 2 | random matches, seed 1971 | goodbye: whoever falls asleep right after leaving says it when they wake up |
| Whoever sent out all others and hears none of them reads "You are playing alone"; the same with only the rule before | 2.1 | - | alone: whoever sent out all others and hears none of them is asked; alone: whoever was sent out may have the words ... |
| The fifth condition is left out | 6.8 | - | stuck: one of four plays on alone, and nobody opens a match |
| Whoever lacks more than one packet brings gets rows all the same; is waited for, or named; or gets no world from somebody who leaves (six rows) | 5.2, 6.5, 6.6 | review of the agreement | still: whoever comes back after a little more than a second ...; still: nobody waits for a room that lacks more ...; agree: nobody names somebody who lacks more ...; goodbye: the heir gets the world ... |
| Whoever hears the room of a newer number gives up its yes at once, for what that machine lacked before; or as soon as the patience of the yes before is over (two rows) | 4.6, 6.5, point 7 | random matches, seeds 415213 and 500348 | agree: whoever hears the room of a newer number waits for it, although it has not said what it has |
| A world from before the present number is thrown away; the number of a piece is not looked at | 5.2, 6.2 | review of the agreement | joiner: a world that is on its way outlives a new number; agree: a piece of a world tells of its number like a word |
| A press goes on while the game is busy, for a guest or for the holder; or one is lost, or belongs to another tick or match (eight rows) | 7.2, 4.3 | review of the agreement; random matches, seed 876 | the five that begin with "busy:"; away: whoever starts again has pressed nothing yet ... |
| A room does not make up for a stall, leaves the ticks out, or takes a press for the wrong ones (seven rows) | 4.8 | review of the agreement | pace: after a stall of its program ...; pace: a press from before a stall ... |
| A room that began after a goodbye waits for whoever was heard in the last 90 steps for good | 4.7 | review of the agreement | pace: a room waits for the silent only in its first steps |
| Nobody had asked for eight rules of 4.3 to 4.7, 6.3 and 6.4 (eight rows) | 4, 6 | review of the agreement: each stayed green | the other tests of `net/lab/time_tests.blood` |
| A program without a player ends in a match for one like anybody else; or with the door that a guest left | 6.8, 4 | it turns everybody away until it is started again | the three tests house: a server that was wrong twice ..., a server that a guest sends out ..., a guest who had the say for a while ... |
| A program without a player begins again after 600 steps without its guests, whether anybody asks or not; or never; or it gives a seat beside those who are missing; or its sign says that it is full meanwhile (thirteen rows) | 6.8, 4 | the whole game over Steam, over the meeting server and by address: two matches at one link | house: a server whose network was away for half a minute has its guests again; house: a server whose guests are all gone lets in whoever comes; house: a program without a player begins again |
| Whoever has the say sends a program without a player out | 5.7 | the same | house: a guest cannot send a server out of its own match |
| The last chair is given to somebody who plays; an empty ban counts; a world of tick 4,294,967,000 is taken | 3.7 | the review of the door | door: nobody who plays gets the chair of the house ...; list: an empty word among the bans bars nobody; door: a match near the end of the count ... |
| A `join` leaves a leave under way as it is | 2.3 | a game on made-up Steam: whoever left was back in the match that they had left | leave: whoever goes to another match right after it comes there, and not back into the one that they left |
| The new match of a program without a player counts for nothing; or it counts from anybody, from another PC, while somebody is missing, or while somebody knocks | 6.8, 2 | the review of the lines: the only player waits for good | again: a server starts again and knows nothing of its match, and its only player goes over to it |
| A program without a player stands there again as long as its line is open, also when it has said nothing for long; or for a minute; or nobody writes down when it spoke (three rows) | 6.8, 2 | random matches, seed 802069 | again: the line of a program that is gone is no server that stands there again; again: a server starts again and knows nothing of its match, and its only player goes over to it |
| Nobody remembers who was sent out; or they are remembered also when their player asks, or after they sit here again, or all of them, or more than once; or only the room or only the guests tell them | 5.7 | the review of the door: a kick undoes itself | door: whoever is sent out while their line is down reads it ...; stranger: whoever was sent out gets a chair only for a knock of their player; stranger: a guest tells somebody who is out why, like the room |
| Of three orders only the last is kept; an invitation narrows an open door; whoever has company searches; seat 0 is called the host; the sign counts one player; "Nobody answered." comes too late; every stranger is remembered; a seat goes from one to the next without an empty tick, or is empty for whoever comes back; a life is given that still counts | 5.7, 1.6, 5.9, 2.3, 10.5, 1.9, 5.8 | the review of the door: no test guarded them | the ten tests of 11.2 from "host: a guest who is the host gives three orders in one moment" on |
| Only whoever holds the room ends their search | 5.9 | the review of the door | search: a guest's search on a server ends when somebody else sits down |

Four more of the breaker's 18 are planted in the ground: half is enough (random matches: seed 24), an old life has a say (seed 594), the same one is named again and again (nobody), a room without a lease (seed 0). One is found by "pack: a world is read back the same ...": a whole world without the presses of the tick before (a small test, seed 0). One is a rule that nothing needs: `least = max(least, n)` at the end of rule 4. Nobody found it missing, nor did the model in 20 million states, and it can do nothing, because rule 4 begins with `n >= term.num`. It stays as a second lock. So does `or least > term.num` in rule 2 (new): without it nothing breaks in 12.2 million cases with three players and a million stories. Whatever counts in between comes from the holder of my own term, who knows it when it asks again. One more cannot happen here: ticks known under another number of the same history (seed 3,300). In the proven code a new number could begin below the last closed tick; here it begins at it.

**What the breaker found in the proven code, and what answers it.** A to H are the cases in section 2 of its report: all bytes whole, and nobody means harm. The two with spoiled bytes are from the end of that section.

| | What happened | Answer | Test |
|---|---|---|---|
| A | Four players, one direction between two survivors is dead, the holder crashes: 1 to 5 of 200 went on | 6.5: only somebody whom enough hear can be named | pick: only somebody whom enough hear and who hears them; lines: one direction between two survivors is dead, and the third one is named |
| B | Two players, the goodbye falls into a silence of 10 steps: 0 of 200 went on | 6.6: it is said until the heir has it, for half a second. After that the player decides (6.8) | goodbye: two players, in the middle of a silence |
| C | Whoever is missing starts their game again: 0 of 60 went on, with two, three and four players alike | 6.8: a new match by itself, with the same world and the same seats | again: the host of two starts their game again ...; again: three players, both guests ...; the random matches |
| D | One of four is 400 ms away, the holder crashes: 23 of 40 stood still, at 500 ms all 40 | 4.6: patience that doubles | patience: a match over 400 ms goes on after a crash |
| E | One far player and one goodbye: all numbers used up in an hour, and after that no crash is survived | 6.4: nobody asks again without a reason | rule: a slow member does not set off new numbers; numbers: a match that has used them all goes on |
| F | Three players, one is just back after 1.5 s of silence, and the holder crashes within 4 steps: 0 of 40 went on | None. It is the price of going on without silent players. After a second the player is told and can play on (6.8) | stuck: one press takes along whoever is left |
| G | A world of 901 KB never arrives | 5.2, 10.1: a pack lives until everybody has it; above 524,288 bytes `trouble` says so | joiner: a large world arrives over a bad line; trouble: a world that is too large, and pads that are too large |
| H | A holder that is cut off and still hears one of the others names itself again and again: 1,579 ticks taken back after 30 s | 4.5: at most 64 beyond the last settled one | lease: a new number gives no new lease |
| spoiled | One wrong byte in a world ended the program | 3.7: the sum comes first. 1.9 for a holder that lies | pack: a world is read back the same ...; rules: no world and no press ends a tick |
| spoiled | One wrong word of a player, and all true ones after it were ignored | 3.5 | late: one packet that says too much does not count for ever; hostile: no packet ends a machine ... |
| spoiled | One wrong word of the room that ended far ahead, and no list that it named after that was asked for | 3.6 | late: one word of the room that says too much does not count for ever; hostile: no packet ends a machine ... |

## 11.5 The model of the agreement

The package `agree` is in the repository. It proves the rules of part 6, not the code. There is no time and no network in it: anybody may name anybody at any moment, any packet may arrive at any later moment, twice or never, and whoever crashed does nothing any more. So what holds in it holds at any timing, but for the one point below. A player in it is a life at a place, as in every packet: somebody new at a place is somebody else, and last words say for whom they are by both (new). None of its rules asks for more than a machine in that place can know (new). It looks for two things that must never be: two halves go on; somebody who said yes has to go back. The stories look for a third (new): somebody has opened a new match by 6.8, alone or because the old one was over, and the old one goes on.

`agree.main` walks every case of five small matches (measured). The first one already sees a word that is used twice, because a tick of the old room is settled with it. In it two at least have a say from the start. With those matches in which only the holder has one it would be too large; the third one and the stories have them. The first and the last one are walked in two parts, by how many have a say (new): each is more than the 7,340,000 cases for which there is room.

| Players | Numbers | Ticks | Who leave | Cases | What it adds to the first one |
|---|---|---|---|---|---|
| 3 | 2 | 2 | 2 | 7,450,862 | |
| 3 | 3 | 1 | nobody | 3,119,198 | a machine that names itself and forgets its older yes |
| 3 | 3 | 2 | 2, the first of them at once | 2,877,316 | whoever takes a word that was used begins a room of their own with it |
| 4 | 1 | 2 | 1 | 1,081,644 | |
| 4 | 1 | 1 | 2 | 7,455,258 | two who want the word of the same one; somebody new at a place who is taken for the one before |

Then it tells random stories: ten million of four players with five numbers, four ticks and three who leave, and two million sharper ones of five players with five numbers, five ticks and three who leave (new). In the sharper ones one leaves after the other, most often whoever has just got a word, and some of the others miss the room between. In half of all stories somebody starts their game again. After 16 to 20 minutes beside other work, with 4.3 GB of memory at most (measured):

    never two matches in all 13447376 cases with three players, in all 8536902 with four, and in 10000000 random stories with four players and 2000000 with five: the match moved in 5630853; the word of somebody who had left was needed for that in 2205837, one that was only lent in 47566, and it came with the yes of a guest in 412515; such a word at a guest settled a tick in 306674; somebody else than the heir took a word in 3161959, a word that was only lent went on to the next heir in 91181, a word was used up and forgotten in 417850, all words were forgotten on the way into another history in 63928, a yes that had grown old counted in 13704, the last one left opened a new match in 2422927, and somebody did because too few were left after others had started again in 811476. With five: the match moved in 1710825; the word of somebody who had left was needed for that in 818864, one that was only lent in 35696, and it came with the yes of a guest in 143436; such a word at a guest settled a tick in 102423; somebody else than the heir took a word in 1038884, a word that was only lent went on to the next heir in 86944, a word was used up and forgotten in 203664, all words were forgotten on the way into another history in 83577, a yes that had grown old counted in 22, the last one left opened a new match in 43664, and somebody did because too few were left after others had started again in 24975

Each of these numbers has a smallest one, for four players and for five, and below it the program fails: a proof in which nothing happened is none.

Why five: with the old mistake of 6.6, point 6 none of the ten million stories of four players goes wrong, and 33 of the two million of five do (measured).

The first model, without goodbyes, also held with 3 players, 3 numbers and with 4 players, 2 numbers: 12.5 and 25.1 million cases (measured, moves). 55 mistakes planted in the new one are all found; its bugs and its checks are in `tools/accept/agree.blood`.

- **It knows** rules 1 to 8 of 6.3, the given words of 6.6 with a measure for each word that is only lent, who goes over into another history without its list (5.8), who starts their game again, and who opens a new match because they are the last one left or because the old one is over (6.8). `.Take` asks only that somebody has said their last words, not which way they came or when. So words that others hand on are in it already, and those of somebody whose chair has somebody else by now.
- **No walk reaches** two mistakes: to take the word of somebody without a say, and one that `speaks` hides behind another life of the same place. For them three of four have to leave, and that is more than the 7.3 million cases for which 4.3 GB are enough. A scene looks for each.
- **It does not know** times and patience, who is named (6.5), when to ask again (6.4), and what else is in a list (5.8): they only forbid or delay, or look like lost packets, so they cannot make two matches out of one. And it takes for granted what 5.8 has to see to, that whoever starts again is somebody new.
- **It takes one thing about time for granted** (new): once a new match has opened, nobody hears any more what somebody said before they started again. Without that 4 of 20 million stories of four players have two matches (6.8, what is left open). It also leaves out the other thing that stands open there, somebody who got a say and whom the list of the lonely machine does not know.
- **A word without a say is forgotten at once in it, and in the code only when the chair is free** (new, 6.6, point 6). Tried apart, with the stories alone: nobody forgets such a word by themselves, but at any later moment, or never. In 28 million stories there were never two matches, and in 3,989 of them a room began that would not have without just such a word (measured). So to forget it keeps things small, and nothing hangs on when.
- **The guard of 5.8 is caution** (new). Without it two rooms begin with the same word, but in 30 million stories it never made two matches (measured): nobody speaks for that word in the first one any more. The small tests and the random matches are for all that.
- **Whoever wants to change a rule** changes it in `agree/agree.blood` first and lets `agree.main` run. Then comes the code.

The scenes of 11.2 tie the two together: each asks the real core for one of the rules.

## 11.6 The known match

`net.lab.known.replay(7, 6_000)`: four players push each other for 6,000 ticks and shoot, with positions as `f32`, sine, cosine, roots and chance. The game is that of `F/spike-rollback/rollback/sim.blood`, and the result has to stay

    14074086621384593480

It was the same in a release build, a dev build and as WebAssembly in bun (measured, `spike-rollback.md`). It is computed over the bits of all numbers and not over `World.sum`, so that it stays what it was. Two tests:

- "known: the match of seed 7": the rules alone.
- "known: over a made-up network": four real machines play it over a line of 50 ms, with 50 ms back. Each of them has to come to the same number (measured with the core). So the room changes nothing in a match.

A changed number means that Blood computes differently or that somebody changed the rules. Decision 25: a new version of Blood comes in only if it does not change. In a browser the same function is exported from `rooms.page` in `tools/rooms`: `@export("known") fn known() -> u64`. It reckons while a game is on in `net.play`: a page has one thread, and if the stand-in waited there for its turn, no number would ever come out.

## 11.7 Other checks

- **How long a picture stands still**: `rooms still 1000`. 3 and 4 players at 120 ms there and back with 1% loss, 1,000 crashes and 1,000 goodbyes of the holder each. For every player who is left it takes the longest row of steps without a new tick, and beside it how long the room's word was missing. Beside that it plays a tenth as many matches with each of 5, 6, 7 and 8 players, and with 3 and 4 who are a fifth of a second apart. Its last line:

      400 crashes and 400 goodbyes with 5 to 8 players, and every time the match went on; 200 crashes and 200 goodbyes with 3 and 4 players at 217 ms, and every time the match went on; 2000 crashes and 2000 goodbyes with 3 and 4 players, and every time the match went on. A picture stood still for A steps in the middle and B at most after a crash, for C and D after a goodbye. The room's word was missing for E and F, and for G and H

  It ends with 0 only if every match went on, A is at most 15 (a quarter of a second, line 3 of the plan), C is 0, B is at most 60 and D at most 2: a guest that slows down a little leaves out one tick now and then. The same is asked of each of the other rows, which stand before that line, but that with 5 to 8 players C may be 1: of so many somebody leaves out a tick at nearly every goodbye. If one of them fails, the row says so, and the last line begins with "NOT GOOD ENOUGH".

  It also writes, and does not judge, how it is farther away: with one of those who are left at 350 ms and the others near, and with everybody at 350, 417, 517 and 617 ms. A way there takes so many steps or one more, and the number is what a packet and its answer need in the middle. A match has gone on when everybody who is left has 300 ticks more after 600 steps, and is up to date at one moment of the next second: a room that far away closes its 32 ticks in one go in every round trip (4.6).
- **What the compiler refuses**: the folder `tools/refused`, outside of `workspace.blood`. `accept.refused.main` copies it beside `net` into `out/refused`, runs `blood check` there, and passes if every line of `messages.txt` that begins with `[` comes out word for word: 33 of 33 (run). The folder has a `package.blood` of its own, and `accept.clean` knows that it lies outside of the workspace on purpose. A new version of Blood may word them differently; then part 9.6 has to follow.
- **The guard for rules**: `blood test --engine vm --tag rules`. Every game tags that one test with `rules`. For what it does not see, `accept.refused.main` looks into Floe's rules too: the words `target_os` and `to_bits` must not stand there.
- **A page.** `net` has none of its own, so these belong to the game (`game.md`), with `tools/browser`. (a) A page holds the room and is hidden for 60 s: the others get 60 ticks a second all the time; and when a program is in the match, the room moves there. (b) A page that holds the room is closed: the others go on without 24 silent steps, so its last words arrived. (c) No call into the page takes longer than 100 ms, from its start to the end of a match. (d) The match with 1,000 things: the middle value of a step below 3 ms.

## 11.8 What proves which piece of the plan

`promises.blood` cuts the plan into whole pieces, and one check has to prove one whole piece alone. What a check claims it counts, and its last line says it. The room has one file of its own there, `tools/accept/room.blood`: `room_checks()` with one line in `all_checks()`, and `room_bugs()` with one line in `planted()`.

| Line | Piece | Check |
|---|---|---|
| 1 | "100,000 random matches on a bad made-up network (...) with 0 differing worlds" | `rooms match 0 100000`, 11.3 |
| 1 | "at least 12 bugs planted on purpose, each found by a test" | is there: `accept.bugs.main`. `room_bugs()` brings those of 11.4 |
| 2 | "The known match gives the same result in the release build, the dev build, Chrome and Edge" | `accept.known.main`, new in `tools/accept/known.blood`. It starts `rooms known` and `rooms-dev known`, opens `known.wasm` in both browsers, writes the four numbers, and ends with 0 only if all are 14074086621384593480. Floe's own known match has a check of its own beside it (`whole --prove known`, `game.md` 7.4) |
| 3 | "From three players on the match goes on: after a crash with a freeze of at most 0.25 s (...), after a goodbye with none" | `rooms still 1000`, 11.7 |
| 3 | "There are never two matches" | `rooms cut 0 20000`, 11.3: the code keeps the rule. That the rule itself holds at any timing shows `agree.main`, which is there already (`tools/accept/agree.blood`) |
| 7 | "Its memory does not grow over 1,000 matches" | the game's, with `floe.house` seen from outside. The test "memory: ..." of 11.2 looks at the room alone |
| 11 | "All tests" | is there: `blood test` without any filter, with all of 11.2 and 11.5 in it. The two of 11.7 that need a command of their own stand beside it |

`room_checks()` is there with the builds, the known match, the refusals and the guard. These three come with the programs of 11.3 and 11.7:

```blood
program(1, ["100,000 random matches on a bad made-up network (loss, delay, duplicates, cut lines, late joins, sleeping and crashing machines) with 0 differing worlds"], .Think, "random matches", "rooms match 0 100000", .Ends("100000 matches, "))
program(3, ["From three players on the match goes on: after a crash with a freeze of at most 0.25 s (middle value at 120 ms round trip), after a goodbye with none"], .Think, "how long a picture stands still", "rooms still 1000", .Ends("400 crashes and 400 goodbyes with 5 to 8 players, and every time the match went on; 200 crashes and 200 goodbyes with 3 and 4 players at 217 ms, and every time the match went on; 2000 crashes and 2000 goodbyes with 3 and 4 players, and every time the match went on"))
program(3, ["There are never two matches"], .Think, "matches cut in two", "rooms cut 0 20000", .Ends("20000 matches cut in two"))
```

`.Ends("..")` asks for these words in the last line, and the program writes them only when all of it was done (`tools/accept/judge.blood`). A build proves nothing and names no piece. A check has 30 minutes; only all tests and all planted bugs together have three hours each. The random matches need about ten of them (11.3).

## 11.9 Assumed: what only a test can tell

| What | The test |
|---|---|
| The stand-in takes over in time also when all tasks of the pool are busy (it took 58 ms on an idle PC, 7.2) | A program that sleeps 8 ms 10,000 times while the pool is full, and writes the middle and the longest |
| `Net.next` is called every 16 ms, and that is enough for the ways | The ten-minute match of line 6, with a game that stops for 5 s |
| 1/16 of a tick more or less is invisible; 0.85, 12 and 30 look and sound right; N as ten to fifteen times the longest way | A person looks at Floe and listens to it with 40, 120 and 200 ms put on the line, and 2% loss |
| A browser still sends what a page hands over in `pagehide` | 11.7, a page, (b), in Chrome and Edge |
| Reading a packet costs a few microseconds | `rooms time` reads 256 of the largest rows |
| 100,000 random matches take ten minutes, and the planted bugs of all parts together, more than 300, less than the 30 that a check may take | `accept.main` writes how long each check took. If the bugs take too long, `WORKERS` in `tools/accept/bugs.blood` is the number to raise |
| No match asks without end (6.4), and with patience that doubles (4.6) none stands still although enough are there | 20,000 matches of 11.3: none ends with "asks without end", "goes on too late" or "did not come together". With the proven code 4 of 100 did the first (breaker, `s-why`) |
| Players 400 to 600 ms away can play | `rooms still`, its rows from 350 to 617 ms: it writes how many matches go on and after how long |
| `STALL`, `REPEAT`, `TOLD`, `OUT`, `PARTING`, `STEADY`, `KEEP_SEAT`, `HOST_GONE`, `GIVE_UP`, `TURN`, `TOGETHER`, `STRANGERS` | They are matters of taste or of rare cases. The random matches show that they do no harm; Floe's ten-minute matches show whether they annoy |
| `blood build` takes what `blood check` takes | Not always: what may go to another thread is asked only by `blood test` and `blood build` (issue 552; seen again while the sockets and the ground were built). So whoever writes a layer or a task builds one test of it at once |

# 12. Where everything comes from

M is `F/room-moves/rollback`; a number after a file is a line in it.

## 12.1 The files of `net`

| File | What is in it | Comes from |
|---|---|---|
| `room.blood` | Everything an author sees except the derives: part 1 | The names and the idea of one loop: `F/steam-judge/ws/net/room.blood`, `inside.blood` |
| `ways.blood`, `why.blood` | The service `Net`, the reasons. The layers beside them belong to `ways.md` | `F/steam-judge/ws/net/ways.blood` |
| `core.blood` | One machine: its state, one step, running, going back, taking words and worlds | M `client.blood`, and of `server.blood` what closes ticks and writes words |
| `agree.blood` | All of 6.2 to 6.6 except the choice: numbers, yes, begin, settle, given words, a new match | M `peer.blood`; 6.4, 6.6 and 6.8 are new |
| `desk.blood` | The door: knocks, chairs, coming back, bans, orders, `STRANGER`, pieces of the list, quick match (part 5) | New |
| `pick.blood` | Who is named | New; the old choice is M `peer.blood` 157 |
| `term.blood` | Rules, lives, numbers, terms, `Term.over` | M `term.blood` 9 to 48; `Rule.of`, `possible` and `over` are new. A life has 7 bits instead of 8, there are 9 places instead of 8, and a number has 32 bits instead of 24 |
| `packet.blood` | Head, `Knock`, `Said`, `Word`, `Piece`, `Order`, `Want` | M `term.blood` 52 to 110, `server.blood` 19, `parcel.blood` 6; the fields `hears`, `heir`, `speaks`, `fit`, `listed`, `order`, `list` are new |
| `bits.blood` | Writing and reading bit by bit | M `wire.blood` 5 to 44 |
| `pad.blood` | `@derive(net.Pad)`: changes only | M `wire.blood` 46 to 83, `derive.blood` 38 |
| `parcel.blood` | A whole world as bytes | M `parcel.blood` 13; the sum in front is new |
| `list.blood` | Chairs, lives, bans, the sum | New |
| `world.blood` | `@derive(net.World)`: write, read, sum, differ, between two ticks, the marks and what is refused | The rule of the marks: `F/steam-judge/ws/net/world.blood`. All else is new |
| `cue.blood`, `picture.blood` | Sounds that come once, pictures between ticks | New |
| `busy.blood` | Fetching, errands, the stand-in, the last words of `play` | New |
| `numbers.blood` | Every waiting time and limit | M: `RING`, `KEEP`, `LEASE`, `PATIENCE`, `AWAY`, 24, 30, 8, 2 to 5, 16; the reasons are in 4.9 |
| `lab/lab.blood`, `lab/scene.blood`, `lab/toy.blood` | Machines on a made-up network, one real machine among puppets, a small game | The idea: M `lab.blood` 31, 64, 195, 211 |
| `lab/known.blood` | The known match | `F/spike-rollback/rollback/sim.blood` and `main.blood` 46, computed in the same order |
| `lab/storm.blood` | One random match | M `lab.blood` 255 to 417; `F/room-breaker/rollback/storm.blood` 27, 137, 151; the kinds that 11.3 has beyond them are new |
| `lab/referee.blood` | Watches a random match | M `lab.blood` 84 (`right`), 94 (`follow`), 118 (`check`), for the first four sentences of 11.3; the others are new |
| `lab/main.blood` | What `rooms.exe` does: `match`, `cut`, `tale`, `still`, `known`, `time` | M `main.blood` 23 (`hunt`), 36 (`story`), `measure.blood` 63 (`still`) |

Beside `net`: `tools/rooms` (package `rooms`: `rooms.main`, the program around `lab/main.blood`, and `rooms.page`, `known` for browsers), `tools/refused` (11.7), `agree` (11.5), and in `tools/accept` the files `room.blood`, `known.blood` and `refused.blood`.

`net` contains no code of other people, so it needs no notice in `THIRD_PARTY.md`. `verify` is a package of Blood itself and is fetched like `http`.

## 12.2 From the proven code into the core

What is moved keeps its order of lines: the model and 38,000 matches speak for that order. A reviewer compares line by line; everything that is not in this table and differs needs a reason from this text.

| Proven | Goes to | What changes |
|---|---|---|
| `Client` 5, `new` 48 | `Core`, `Core.new` | `now` is `tick`, `snaps` is `ring`, `used` is `rows` with 512 rows of `Seat<P>`. What it counted for the lab goes away; the lab looks at the core |
| `Client.step` 63, `pace` 77 | the last two lines of `Core.step` | A tick has a length now: 1/16 longer or shorter (4.4). Only a jump of 3 and more is made at once, at most 6 |
| `guess` 86 | `guess` | The last known word for each seat, `Away` and `Empty` too |
| `run` 97, `roll_back` 105 | `Core.run` (there), `back` | At most 127 ticks for one word, because it has no more rows; 127 ticks of 1,000 things are 7 ms (reckoned) |
| `oldest` 117, `world_at` 162 | `oldest`, `Core.before` (there) | - |
| `receive` 122 | `take_word` | `Word.read` has read it all already. Rows of the same tick are compared seat by seat, `Empty` and `Away` too. The sum is that of the bytes. When it is wrong: 5.6 |
| `collect` 167, `adopt` 193 | `take_piece`, `adopt` | `below` and `have` instead of a list of `bool`; the world is taken only when `unpack` accepts it |
| `Server` 40, `new` 61, `of` 69 | - | Nothing. The room has no world, no rows and no sums of its own (4.3). What is left of it: `settled`, `began`, the packs, and for each place what `Seat` 22 has |
| `Server.step` 86 | `close` | 4.3 and the lease of 4.5. `inbox` holds `Option<P>`: a press that is missing in the middle is missing, not the last one |
| `did` 105, `holders` 108, `counts` 139 | `holders`, `counts` | `holders` adds `speaks` (6.6, point 5) |
| `take` 115 | `take_said` | The same order of questions, but without `said.first > now + RING`: a tick too far ahead in another history counts up to `cut`, and `want` is always looked at. Only pads 128 or more ticks ahead are ignored. New: 24 packets in a row that look late make the last one count (3.5); the same in `hear_said` |
| `far` 142, `report` 150, `pieces` 171 | `far`, `word_for`, `pieces_for` | As many rows as fit into 1,100 bytes instead of 32. At most two packs |
| `Other` 19, `Peer` 21, `new` 51, `late` 65 | fields of `Core` (6.2) | A place is given by the list, not by the way |
| `leave` 77 | `leave` | 6.6. It does not wait for the others any more |
| `waits` 80, `newest` 84, `adrift` 87 | the same | `gone` comes from `tries` (4.6) |
| `step` 90 | `Core.turn` | The order of 4.2: reading comes before deciding |
| `speak` 105, `words` 121, `serve` 133 | `speak`, `words`, `serve` | The table in 4.2. The word for its own player goes away |
| `decide` 157 | `decide` | The choice is `pick`; when to ask again is 6.4; moving house is new |
| `wanted` 195 | `wanted` | 6.4 |
| `name` 205 | `name` | 2,097,000 numbers instead of 8,000 |
| `promise` 212 | `promise` | Nothing: rule 2 |
| `begin` 228 | `begin` | Rule 5: `yes` and `had` with the words that were given away |
| `hear` 271, `accept` 305 | `hear`, `accept` | Rule 4 word for word. `who` and `life` come from the list, by the `start` that `Net.who` gave |
| `hear_player` 311 | `hear_said` | Rule 3, and whoever has the word of the old holder |
| `enum Bug` 12 | - | Bugs are planted from outside (11.4) |
