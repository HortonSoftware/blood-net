# What Blood 0.0.30 refuses, and what to write instead

For whoever changes this library or writes a game in Blood. It has only what Blood does not say itself, or what costs hours before one understands what it says. How the language looks at all: [Blood in short](first-game.md#blood-in-short). The mistakes in the rules of a game, with the words that Blood has for them: [When Blood says no](first-game.md#6-when-blood-says-no).

*(measured)*: tried out with Blood 0.0.30 on Windows. Another version may do otherwise.

**Blood's own texts** lie in `.tools/blood-0.0.30/share/blood`: `skill/SKILL.md` is the language on a few pages, `skill/references/traps.md` its surprises, `skill/std.sig` and `skill/pkg.sig` every function of the library and of its packages, `guide/` one text for each topic. Most messages name the cure, so read them to the end. `.\b check` first tells of one line that it cannot read, then of all names that do not exist, then of all wrong types. So there can be new ones after a mend.

## What passes without a word and is wrong

- **A change to a copy.** `let foe = w.foes[i]; foe.hp -= 1` changes a copy, and nobody says so. Write `w.foes[i].hp -= 1`, or `for foe in mut w.foes { foe.hp -= 1 }`. In the world of a game every struct carries `mark: net.Mark`; with it Blood refuses the copy.
- **A number that does not fit is cut off** by `.to_u8()`, `.to_u64()` and their like: -4 becomes 18446744073709551612. Bring it into its bounds first, `std.num.clamp(n, 0, 255).to_u8()`.
- **What differs from machine to machine, inside of rules:** `std.perf.now_ns()` and what else `std.perf` reads, `std.cpu.*`, `std.os.target_os()`, the bits of a NaN (`0.0 / 0.0`, the root of a negative number), the order of a `Map` that was filled in another order. NaN has other bits in a program than in Blood's own machine *(measured: 18444492273895866368 and 9221120237041090560)*. `.\b test --engine vm --tag rules` refuses the first two and does not see the others. For Floe `accept.refused.main` looks for the words `target_os` and `to_bits`.
- **`??` also takes the place of a failure:** `f() ?? v` is `v` when `f` fails. Whoever wants to know why it failed uses `catch`.
- **Browser builds without `BLOOD_CPU=-mno-simd128`** compute some loops over small whole numbers wrongly (issue 4424 of Blood). Always build pages through `.\b`, which sets it.

## What `check` lets pass, and `test` or `build` refuses

So a change is done when one of its tests ran, not when `.\b check` says ok.

- **A C function that the package does not name** in `ffi: Ffi { symbols: [..] }`.

## What ends the program

A whole number that overflows or goes below zero, an index out of range, a slice past the end, a division by zero, a cut through the middle of a letter. In a game all machines run the same tick, so it ends for everybody at once.

- `a - b` on unsigned numbers needs `a >= b`; else `a.saturating_sub(b)`.
- Every byte that comes from outside is checked before it is used, sums over lengths too.

## Layers and services

| You want | Blood 0.0.30 | Write |
|---|---|---|
| a step in a layer: `let desk = std.sync.Mutex.new(Desk { .. })` | wants a written type, and a finished value or one direct call with such values | `let desk: Mutex<Desk> = open_desk(app)`. Whatever is longer goes into that function. `let desk: Desk = Desk { n: 2 }` is fine |
| a step that changes an earlier one | refused | one function makes both and gives them back in a struct |
| to change what a layer keeps | it is read-only | a `std.sync.Mutex<T>`, and `desk.with { mut d => .. }` |
| one of several things behind one name | there is no `dyn`, and no trait method and no function in a struct can have `needs`. Without, `f: fn(u32) -> u32` holds one that takes nothing from around it | a service with a layer for each |
| another layer for an `extern service` in a test | refused | a small service of your own above it, and a stand-in for that: `steam.Client` |
| `provide { std.sys.Host }` in a function | only the body of a `main` or of a `test` may | name what it uses behind `needs` |
| to `provide` something that calls C, or an `extern service` | the same | every way to start such a program stands in its `main` |
| `net.play` inside the block of `house.hold` | refused: "a layer state argument that is not a place" | a function of its own, see `floe/house/main.blood` |
| a thread that a layer starts | it holds nothing from around it, and reaches only a `shareable service` whose layer has neither state nor a parameter | `spawn` hands over what it needs, and its function has a `provide` of its own: `web/wires/ask.blood` does so for its look-ups |
| a function handed to C that asks a service | it cannot reach one | it writes down what it hears, and somebody else reads it |
| two threads with `fork` | it reaches no `extern service` that is not marked `shareable`, so not `std.sys.Env` and not the package `browser`. A layer with state is fine. It cannot take over a value that must be used up, such as a server | that one runs in front and the rest in the fork, or they are two programs |

## Values that must be used up

A `linear` value (a server, a child process, a `Mutex`, a `Shared`, `net.Room`) has to be handed on or ended on every way out.

- No `?` between making it and ending it, unless its end stands right behind its beginning: `defer (move b).end()`. Else a failure in between is dropped with `let _ = try f()`, or caught.
- An `assert` in between is allowed. But what a test leaves open when it fails, such as a child process, stays open: look first, end it, and `assert` afterwards, or use `defer`.
- A `Mutex`: `let _ = std.sync.Mutex.into_inner(move m)`. A `Shared` with one in it: `Shared.release_mutex(move s)`. A second owner is `s.share()`, not `.clone()`.
- A child, `std.sys.IoChild`: `abort` or `wait`. Start it with `own_group: true` in `std.sys.SpawnOptions`, or it outlives its parent. Once it was asked how it ended, Windows forgets its number.

## Failures

- `try f()` makes a `Result` only if `f` can fail in one way. With several: `let x: Option<T> = try f()`, or `catch` with an arm for each: `try { f()? } catch { Trouble { what } => .., std.sys.IoError { path, kind } => .. }`. The same before a `match`: with several kinds of failure first the `let` with its type.
- Around a `provide` it needs braces: `try { provide { L } { f()? } }`.
- What stands right of `??` is the plain value, not another `Option`: `a() ?? b() ?? "nothing"`.
- A failure of our own is a `pub struct Trouble { pub what: str }` with `impl std.Show`. When one ends a test, Blood names only its type. So write `assert why(try visit()) == ""`, with a helper `why` that gives the text: `assert` shows both sides.

## Lists, texts and numbers

| Not there | Write |
|---|---|
| `list.last()` | `list[list.len() - 1]` after a look at its length |
| `list.enumerate()` | `for i in 0..list.len()` |
| `list.join(", ")` | `std.text.join(list, ", ")` |
| `contains` of an array; an array whose length is a parameter | a `Vec` |
| `match n { 0..3 => .. }` | `n if n < 3 => ..`. A constant may stand there: `steam.valve.LobbyEnter.NUMBER => ..` |
| `println` | `std.sys.Stdio.write_out("text\n")?`, which can fail and adds no line end; `eprintln` cannot and does |
| a closure in a `let` that uses something around it | write it right into the call that takes it. One that uses nothing: `let f: fn(u32) -> u32 = { n => n + 1 }` |
| two statements in one line | a `;` between them, also inside of `{ }` |
| `assert x, "why"`; a `\` at the end of a line inside a text | nothing: there is no such thing |

- `for x in list`, `for_each` and `[x.n for x in list]` are refused when `x` cannot be copied, as with everything that carries a mark. Loop over the numbers, or over `mut list`. `any`, `all`, `retain` and `sort_by_key` take such a list.
- A list out of parts of a text needs its copies: `let lines = [l.clone() for l in text.lines()]`. The same for a slice that is walked through: `let rest = line[at..].clone()`.
- A list of numbers wants a type at its first one: `[30u64, 90]`.
- One letter is `'('`. It is compared with the elements of `std.bytes.of_str(s)`.
- In an `if`, a form with fields needs its own parentheses: `if x == (.Code { code: 0 })`.
- `test` is a keyword, also as the name of a field.
- `priv` means this file only. Without it a function is seen in its whole package; `pub` is for others.

## Tests

- `.\b test --exact -k "NAME"` runs one. A test with `(seed: u64)` runs with the seeds 0 to 7. That finds little: `--release --seeds 0:300` runs 300 from 0 on; the second number is how many, not the last one. Look at what random inputs really reach before you trust them.
- The last line counts: `passed=1 failed=0 skipped=0 refused=0`. `refused` means that it did not compile, or that `--engine vm` does not run it.
- A test and a function of the same package may not have the same name: `test "target"` beside `fn target` is a `duplicate_definition` *(measured)*.
- A file called exactly `tests.blood` is a test file, like every one whose name ends in `_tests.blood`, and a build leaves it out of the program *(seen with 0.0.26)*. So a helper that a program needs has another name.
- What a test that passes writes is hidden; `--show-output` shows it, also `dbg`. `--engine native` names the line in which a program was ended.
- `std.sys.Clock.Test` with `std.sys.Clock.TestControl.advance(std.time.nanos(n))` is a clock of your own. Do not provide `std.sys.Host` beside it.
- `--engine vm` runs a test in Blood's own machine, slower and with a limit of steps. It refuses each test that could reach the clock, chance, a file or the network, also in a branch that never runs: "host effects require native execution".

## Packages

- `workspace.blood` lists the members and holds the `grants`, each of them on one line. After a change of what depends on what: `.\b pkg lock`. If that stops with an empty message, `mkdir -p refs/heads refs/tags` in the Git copies in Blood's cache helps *(seen)*.
- A package's own `caps` have to cover each one that it hands to another. Those that only its tests need stand in `test_caps`. `std.tasks.PoolTasks` needs `.Scheduler`.
- A program brings the TLS it speaks, and a function that speaks it has `tls.Tls` among its `needs`: `tls.awslc.Sys, tls.awslc.Live` for real ones, `tls.Unaudited` in tests. `tls.awslc` is C: its `Dep` says `allow_ffi: true`, and so does each one that leads to a package with it in its `deps`. Only `main` and tests can provide it.
- Whoever names `tls` itself writes `Dep { name: "tls", source: .Blood, caps: [.Fs] }`, for `tls.io` `[.Fs, .Net]`. The grants for `http` to these two have to go then.
- `.\b run` wants the full name, `accept.main`.
- **A program is a package of its own.** One that others depend on cannot be a program that provides the whole PC, and an `@export` in it would make every game above it say `allow_ffi: true`. So `tools/rooms` holds only the `main` of what lies in `net/lab`.
- **A program for others names `libvcruntime`**, `ffi: Ffi { windows: Link { libs: ["libvcruntime"] } }`, itself or through a package that it uses, as `window` does. Else it asks for `VCRUNTIME140.dll`, which a bare Windows does not have. `accept.bare.main` looks for that.

## A page

- `--target wasm32-unknown-unknown --emit cdylib`, and always through `.\b`. `--opt=z` makes the module half as large and a call about a fifth slower.
- A page cannot wait. It calls exported functions, and layers are made anew in each call; what lasts lies in a `Shared`. JavaScript queues what arrives meanwhile.
- As soon as something in it reads the clock of `std`, the module asks for `env.__wasi_clock_time_get(kind, exact, at)`, and the build is refused with "undefined symbol". A page takes the time from its browser: `web.page.Browser` is a clock too.
- What browsers do with a page (a tab in the background, private addresses, WebRTC) stands in [ways.md](spec/ways.md#4-browsers).

## Windows

- Waiting with a socket registered in `std.sys.Poll` takes 15 to 31 ms, however short a time one asks for *(measured)*. Sleep without the sockets, and empty them in every tick.
- A UDP socket keeps 64 KB. A burst fills it: of 20,000 packets at one blow 656 were kept *(measured)*. `std.os.set_option` makes it larger.
- Whoever connects over TCP to a port on which nobody listens waits about 2 s *(measured)*.
- A listener outside of 127.0.0.1 and ::1 makes Windows ask its user about the firewall.
- Blood takes memory in pieces of 1 MB for each thread and gives small blocks back late. Whoever measures a program from outside starts it with `BLOOD_RT_NOCACHE=1`.
- Windows Defender has taken freshly built programs for malware, "Wacatac.B!ml", wrongly. If a program is gone or does not start, look there first, and build it again.
