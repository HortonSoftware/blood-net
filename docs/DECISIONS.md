# Decisions

What this library is, and what was decided before the first line of it. The details are in `spec/`. Where the two differ, the specification is newer and wins.

**While the specification is being written:** `spec/findings-lead.md` holds what the lead measured and found by running the drafts, 28 points. Critics: read it first and do not find it again. Editor: settle each point like every other finding, then delete that file and this paragraph. Where a report says something else, the lead's points are newer.

## What it is for

Fast games for a few friends: arenas, races, brawlers, co-op. Up to 8 people in a match, everybody on their own screen, up to about 1,000 moving things. No secrets from other players and no ranked play: every machine knows the whole world, and a changed game can see all of it.

Games with heavy physics or hidden information need another way, in which the room sends the world. It is not built now. Rooms, lines, identities and joining must not take for granted that only presses travel, so that it can be added.

## How a match works

1. **Only what players hold down travels.** Every machine runs the same rules on the same presses and has the same world, to the last bit.
2. **There is always a room, and it never waits.** It closes 60 ticks a second and tells everybody. Whoever is late gets their last presses repeated.
3. **A player sees their own presses at once.** The machine plays ahead on guesses. When the room says otherwise, it goes back to the last agreed tick and runs again.
4. **The room lives in one player's game or in a program without a player.** Same code. A page in a browser may hold it too.
5. **A player is always in a room.** Playing alone is a room with one player. There is one loop for playing alone, hosting and being a guest.
6. **The lobby is the world that has not begun.** Its settings are part of what players hold down, so that a late packet cannot lose one.
7. **A seat belongs to a person, never to an address.** Whoever comes back gets their seat back.
8. **Every tick carries a sum of the world.** A machine whose world differs fetches the right one. If the same rule goes wrong again, the match says which field it was.
9. **A world travels in pieces, in one way,** for late joiners, for people who were away too long and for machines that went wrong.
10. **When the machine with the room vanishes, the others go on** from three players on, with never two matches. With two, a goodbye hands the room over; after a crash the one who is left may play on alone, and that is a new match. No program opens one by itself as long as others might go on with the old one: whoever is cut off cannot know. They stand still, are told so, and are back in their seat as soon as their line is. Going on without the others is a player's press, one for all who are left.
11. **A match must not stand still because one game is busy.** A host who drags their window or loads a level must not stop everybody.

## Ways to other players

12. **Each way is a layer beside the others.** One match takes them all at once: Steam, a browser's lines, plain UDP, WebTransport. What fails in one way is told at its door and stays there.
13. **Everything goes out on every line that is open.** Each packet repeats what is not confirmed yet. So there is no code for switching lines.
14. **Every two players of a match have a line where it can be had.** On Steam directly. For everybody else the meeting server also passes packets on, so a pair without a direct line still has one.
15. **No packet is larger than 1,100 bytes.**
16. **Who somebody is, the way says, and never a packet:** Steam, or a key that stays in the browser or on the PC.
17. **What goes wrong is told in a sentence that a player understands.**

## Steam

18. **First class means:** lobbies, invites, Join Game with the game running and closed, a friends list when the overlay is missing, Valve's relay so that nobody opens a port, proven identity, kick and ban, public lobbies, quick match, dedicated servers with tickets, achievements.
19. **The same game runs without Steam,** from the same source, and on a PC where Steam is not running.
20. **Tests run our real Steam code.** Only Valve's functions are swapped, one by one, for a stand-in that has the real one's delays, limits and bad manners. What real Steam does differently goes into the stand-in first.
21. **No test can open a real session.** Real Steam is started by a person, in a program made for that.

## Blood

22. **Time, chance and the network come only from services.** So a test plays minutes in made-up time, and every match can be played again from its number.
23. **The compiler guards the rules of a game:** no clock, no files, no network inside a tick, and no change to a silent copy (`net.Mark`).
24. **Browser builds use `BLOOD_CPU=-mno-simd128`.** Without it Blood 0.0.26 computes some whole-number loops wrongly in WebAssembly (Blood issue 4424). The page checks itself and keeps its door shut if the flag is missing.
25. **The version of Blood is pinned.** A new one comes in only after the known match gives the same result.

## The game

26. **One small real game grows with the library** and decides what the library needs. Working title Floe: one to four round animals on an ice floe that breaks away at the edge. Push the others off, last one on the ice takes the round. One stick and one button, so it works on a keyboard, a gamepad and a phone. Bots take the empty seats.
27. **The game paints its own picture, pixel by pixel.** The same picture in a window and in a page, and a test can compare it. In a window it is shown through OpenGL, so that Steam's overlay can lie on top.
28. **A sound plays once,** also when a tick is run again.

## House rules

29. The library holds what a game here uses, and nothing for later.
30. Code of others comes in only with its notice, in `THIRD_PARTY.md`. The design is our own words.
31. No test makes a sound, opens a port to the outside or needs an account.
