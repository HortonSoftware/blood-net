# Plan

## Done means

One command, started in a fresh clone of `main`, prints PASS for every line below and ends with exit 0. A check is never weakened to make it pass.

1. **Room.** 100,000 random matches on a bad made-up network (loss, delay, duplicates, cut lines, late joins, sleeping and crashing machines) with 0 differing worlds, and at least 12 bugs planted on purpose, each found by a test.
2. **Same numbers.** The known match gives the same result in the release build, the dev build, Chrome and Edge.
3. **The host leaves.** From three players on the match goes on: after a crash with a freeze of at most 0.25 s (middle value at 120 ms round trip), after a goodbye with none. There are never two matches.
4. **Steam.** Invite, Join Game with the game running and closed, lobby, identity, kick and ban, public lobbies, quick match, dedicated server tickets, achievements, and Steam closing in mid-match all pass through our real Steam code on a stand-in for Steam. Every Valve record matches Valve's own declarations.
5. **Browsers.** A page in real Chrome and in real Edge joins by link and plays ten minutes over WebRTC and WebSocket together, and over WebSocket alone.
6. **Mixed.** One ten-minute match with players over the Steam stand-in, a browser and plain UDP at once, 0 differing worlds.
7. **Server.** A room without a player runs as a program of its own. Its memory does not grow over 1,000 matches.
8. **WebTransport.** A page in Chrome joins over it, or the smallest failing case is written down with its cause.
9. **Game.** Playable in a window and in a browser with keyboard, gamepad and touch, alone against bots or with friends. The same code runs with and without Steam.
10. **Guide.** An agent that has never seen this repository gets from the README to its own working two-player game, using nothing else.
11. **Clean.** All tests and the linter pass, all licences and notices are there, and a last review by fresh agents leaves no serious finding open.

## Not without Stephen

Opening a real Steam session, creating accounts, accepting terms, spending money, making anything public. What needs them is made ready to start with one command and listed in [NEEDS-STEPHEN.md](NEEDS-STEPHEN.md).

## Order

1. The specification: the room, the ways in, the game.
2. The room on the parts already tried out, and the made-up network under it.
3. Beside it: Steam, the browser way with its meeting server, UDP, the window and the picture.
4. The game on top, and mixed matches.
5. Host change across all ways, the server program, kick and ban, public lobbies, quick match.
6. WebTransport.
7. The guide, the last review, the acceptance run.

## State

31 December 2026. Everything above is built, and `.\b run accept.main` proves it line by line. What only a person can try stands in [NEEDS-STEPHEN.md](NEEDS-STEPHEN.md).
