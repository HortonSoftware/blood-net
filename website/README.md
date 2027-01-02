# The website of Blood Net

One page, written in Blood 0.0.30. Everything on it that moves runs the real library from this repository: the rooms are real, and only the network between them is made up.

This folder is a workspace of its own. The library stays on the version of Blood that the repository pins; `net`, `screen` and `floe` come in here by a commit of this repository, and compile unchanged. `stars` is a copy of `games/stars/stars.blood`; the build stops if the two are not the same.

## The parts

| Folder | |
|---|---|
| `press` | prints pictures in square dots of a few inks: letters, noise, PNG files. Knows nothing of the library |
| `cable` | a made-up network between programs in one page: delay, lost packets, crashes. A layer of `net.Net` |
| `table` | several programs of one game on that network, each with its own room: start, crash, come back, play on, and compare every world |
| `twine`, `stage`, `sign` | the top of the page: the net as a world of the library, the eight players that hold it, and the painter |
| `site` | the top of the page, and the files that go out as they are: style sheet, fonts, the framework's scripts, licences |
| `arena`, `pair`, `trial` | the three exhibits: Floe with a host to crash, Stars beside its code, and random matches whose worlds are compared |
| `stars` | the small game of the guide, word for word |
| `wasm` | the two files of WebAssembly: `top` for the head of the page, `shows` for the exhibits |
| `start` | the words, the style sheet's numbers, the still pictures, and the program that builds all of it into `out/` |
| `bench` | for whoever works on it: plays the top of the page without a browser and prints pictures and times |

## Build

It needs Blood 0.0.30, `clang` and `wasm-ld` on the path. From this folder:

```
blood check
blood run start.main              # all of out/
blood run start.main -- --dev     # faster, and the wasm is larger
```

Then any web server on `out/`, for example `bunx serve out`. Never build the wasm without `BLOOD_CPU=-mno-simd128` in the environment: Blood computes some loops wrongly with the vector commands of WebAssembly ([blood#4424](https://github.com/anomalyco/blood/issues/4424)). `start.main` sets it by itself.

It empties `out/` first. The three exhibits are one file of WebAssembly: an error in one of them that ends its program ends all three.

The build ends with an error when `page.css` or the page names a file that is not there, and when blood-web's own check finds something wrong with the page.

After a change of `deps`, `caps` or the members of the workspace: `blood pkg lock`. Every `Dep` that leads to `net` names its `caps`.

## Publish

The page is at <https://hortonsoftware.github.io/blood-net/>. GitHub Pages serves the root of the branch `gh-pages`, which has nothing but the built files:

```
blood run start.main              # the small form, out of a commit
blood run start.branch.main       # puts out/ on the local branch gh-pages. It refuses while something here is not committed, and when out/ is from another commit
git push origin gh-pages
```

The results below "Try to make two worlds differ" are those of one run of `accept.main`, and they name its day. After a new run, change all of them together (`record` in `start/page.blood`).

## How it looks

- Near-black paper (`--ground`), white words for what counts, grey ones for the rest, black on blood red for stamps and buttons. Red words are links and things to press. No other colours, except in the pictures of a real game.
- Pictures are square dots of the inks in `press/print.blood`, on whole pixels, never blurred.
- No boxes with round corners, no shadows, no cards, no icons from a set.
- Motion only where something happens. With reduced motion nothing moves by itself. What moves for longer than five seconds has a "pause", and nothing runs while it is out of sight.
- Every control works with the keyboard, with a finger and with a mouse, and is at least 24 by 24 pixels.

## How it speaks

- For somebody who skims. Each section can be read alone.
- Sentences begin small. Names keep their capital letters. One name for one thing: the *host* is the player whose program holds the room; a *program* is what crashes and starts again; a *press* is what a player holds down; a *tick* is one sixtieth of a second, and only the code speaks of it: a figure on the page is in ms; *ping* is the time there and back.
- What a sentence says is so in the code beside it. A number comes from the program that runs there, or from `docs/` and the acceptance run, never from memory.
- No people who do not exist, no praise, no comparison with other libraries.
- What nobody has tried yet is said where it matters, not only at the end.
- Code on the page is read from the files of this repository while it is built, never typed in.

## Licence

MIT, as the rest of the repository. What others have made is named in `site/files/licences.txt`.
