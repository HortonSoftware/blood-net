# Lantern: what the two texts left open
- `README.md`: `e6c8ada9bd568f3beb4e1b3e5f30ebd6882dc7d844871e2928c1f198f0ab8b60`
- `docs/first-game.md`: `f2752036f5d18830b7cf7c2e09203b9a3a9e9aaa754f5c4b6bf5e2ec2c946a01`

Nothing here is marked "stuck": no place needed help from outside the texts and the files that they name. The game has the three files of part 2 and the program of part 3, with other rules, an own picture, two sounds and tests of its own.

## "Both see the same" can pass while somebody still moves

Done in another way. The comparison in the guide's first test is content with any picture that both have shown at some time. When I kept the last pictures with `keep`, as part 5 proposes, the test had passed and the two files differed: one disc stood one dot further left. The guide does not say that this can be, and for a moment it looks like a fault in the rules. I added a second wait: below the light bars, where nothing moves by itself, both have to show the same in twenty looks in a row. That passes, and then the two files are the same.

## What the second player's press brings

Done in another way, as part 5 advises. Here light grows by itself while somebody carries the lantern, so `sum(one) != before` proves nothing. The second player walks to the lantern, and the test counts blue dots in the bar at the top. For that `blue` had to be split into the field and the bar.

## The refusal `untyped_literal`

The one refusal of the whole work: `let (x, y) = if .. { (a, b) } else { (160, 90) }`, where `a` and `b` are `i32`. "Blood in short" says that a number takes the type that is wanted where it stands, so I expected it to take that of the other branch. It does not. The table in part 6 has the message, and `160i32` put it right.

## A disc that one can see through

Looked elsewhere, in `screen/picture.blood`, which part 7 names. `disc` and `ring` take a last number `part`, as `tint` does. The table in part 7 mentions it only for `tint`. The glow of the lantern needs it.

## Somebody away in a match of two

Guessed. The guide says that a board game waits while the one whose turn it is is `.Away`. For a game without turns it leaves the choice open. Here the whole match waits, so that nobody gathers light against an empty chair. Only a test of the rules has tried this, not a line that was really cut.

## Two players who reach something in the same tick

Guessed. The guide's loop goes through the seats in order, so in a tie seat 0 always gets the star. With two players who start equally far from one lantern that is unfair, and the text does not mention it. Here `w.rng.below(SEATS)` says who is asked first.

## A button that is down when a round begins

Guessed. The guide remembers the button with `held` but does not say what it is in a new world. Here it begins as `true`, so whoever still holds the button from the last round does not lunge at once.

## Two kinds of cue, one of them with no example

Guessed. The guide shows an enum with one cue. I wrote `match c { .Taken { who } => (0u64, who), .Won { who } => (1u64, who) }` to choose the sound, and Blood took it. Nobody has listened to the two sounds.

## The name

Guessed. The guide says to write another name wherever `mine` and `Mine` stand. The package and the match are called `stranger`, and only the title of the window is `Lantern`. I took it that the title may differ.

## Part 1 and part 4

Done in another way. I began with `.\b check games/stranger` in place of `.\b check .`; it fetched Blood just the same. The program was built but not started, so nobody has played it in two windows.
