# Notes of a stranger

SHA-256, with `\n` at the end of every line (both files had that already):

- `README.md`: `d691c75641e75e168c0ed9667622659207430880b6c98bd7b01912ee13536894`
- `docs/first-game.md`: `c90802cae5934afa9d07cd820762f165f9d8c4be99457aca66bf6df19786d12a`

I never got stuck: the first check, the first run of the tests and the first build of my files all went through. What follows is where I guessed, looked elsewhere, or did something in another way.

## Guessed

1. **A list written out as a `Vec`.** `table` in my tests is `[.Here(one), .Here(two)]` with the return type `Vec<net.Seat<Pad>>`. The guide only builds it with `Vec.filled` and then sets the places. It worked.
2. **Lists in a `const`.** `const DISCS: [u32; 2] = [..]` and `[str; 2]` at the top of the file. The guide has such a list only inside of a function, and only numbers and a text as `const`. It worked.
3. **"Is not".** The guide shows `if x is .Empty` and never the opposite. I wrote `!(seats[0] is .Empty)`. It worked.
4. **How to use the hint about two players.** Part 2 says to keep a `bool` that says how it was in the tick before, and shows no code. I took "is there" as "is not `.Empty`", so somebody whose line comes back does not begin the match anew.
5. **What a round does while one of two is `.Away`.** The guide says for board games that the match waits. I took that over for a game with a clock: the whole tick returns. The rule has a test, a line that really goes down has not been tried.

## Looked elsewhere

6. **`games\stars_more`**, which part 7 names: for `..Pad.default()` in the tests, for fields on lines of their own without commas, and to see that `room.me()` is a `u64` that can be the number in a list.
7. **`screen\picture.blood`**, which part 7 names: that `bar` takes the top left corner, and that a `ring` of radius 8 is 17 dots across.
8. **`screen\stage.blood`**, which part 7 names: that a button in `Hands` stays held until the next `Hands` comes. The comment above `does` in the guide says it too; I wanted to be sure.
9. I did not need anything from `.tools`, and opened nothing there.

## Done in another way

10. **The test for two players: "moved".** The guide's test takes any change of the picture as a sign that the second player moved. My picture has a clock, which changes it every second anyhow, so that check would have passed without any press. Mine counts the dots in the colour of the second player's tiles on the first player's screen, once for walking and once for the button. The guide says "take something that your game knows", but does not warn that a clock or anything else that moves by itself makes `sum(one) != before` worthless.
11. **`x: 127` became `x: -127`.** My second player starts near the right edge and would have met the wall.
12. **`SEATS` is 2, and `table` has no `.Away`.** So the two tests of the guide never see `.Away` in my game. A test of my own does.
13. **`keep`** stands in the tests for good, with the names `stranger-one` and `stranger-two`. I looked at both pictures.
14. **Part 4 is left out**, because nobody sits at this PC: `out\stranger.exe` is built and has never been started. So keys, window and clipboard are not tried in my game.
15. **The folder has no short path.** The guide asks for one such as `C:\games\blood-net`; this one was given to me and is much longer. Nothing came of it.
16. I made the files with a script in Git Bash and typed the commands of the guide in PowerShell.

## Where the text and the PC differ a little

17. The last line of the tests is `ok listed=0 picked=7 executed=7 passed=7 failed=0 skipped=0 refused=0`. The guide says `passed=3 failed=0`; seven is right for my seven tests.
18. With `--seeds 0:300` it skipped six tests, not "the other two": all that take no seed.
