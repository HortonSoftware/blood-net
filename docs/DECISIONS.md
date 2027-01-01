# Decisions

What this library is, and what was decided. The details are in `spec/`; where the two differ, they win.

## What it is for

Fast games for a few friends: arenas, races, brawlers, co-op. Up to 8 people in a match, everybody on their own screen, up to about 1,000 moving things. No secrets from other players and no ranked play: every machine knows the whole world, and a changed game can see all of it.

Games with heavy physics or hidden information need another way, in which the room sends the world. It is not built. Rooms, lines, identities and joining must not take for granted that only presses travel, so that it can be added.

## How a match works

1. **Only what players hold down travels.** Every machine runs the same rules on the same presses and has the same world, to the last bit.
2. **There is always a room, and it never waits.** It closes 60 ticks a second and tells everybody. Whoever is late gets their last presses repeated, for a second; then their seat counts as away.
3. **A player sees their own presses at once.** The machine plays ahead on guesses. When the room says otherwise, it goes back to the last agreed tick and runs again.
4. **The room lives in one player's game or in a program without a player.** Same code. A page in a browser may hold it too.
5. **A player is always in a room.** Playing alone is a room with one player. There is one loop for playing alone, hosting and being a guest.
6. **The lobby is the world that has not begun.** Its settings are part of what players hold down, so that a late packet cannot lose one.
7. **A seat belongs to a person, never to an address.** Whoever comes back gets their seat back.
8. **Every tick carries a sum of the world.** A machine whose world differs fetches the right one. If the same rule goes wrong again, the match says which field it was.
9. **A world travels in pieces, in one way,** for late joiners, for people who were away too long and for machines that went wrong.
10. **When the machine with the room vanishes, the others go on, and there are never two matches.** A goodbye hands the room over, also with two players. After a crash more than half must be left, so it takes three. Else they stand still, are told so, and are back as soon as their line is: whoever is cut off cannot know whether the others play on. "Play on without them" is one player's press for all who are left, and opens another match. No program does so by itself, unless it is certain that nobody can go on with the old one.
11. **A match must not stand still because one game is busy.** While a host drags their window or loads a level, a second thread closes the ticks. A page has none, so a covered one hands the room on.

## Ways to other players

12. **Each way is a layer beside the others.** One match takes them all at once: Steam, a browser's lines, plain UDP, and WebTransport from a page to a program with a public address. What fails in one way is told at its door and stays there. Why a match lets somebody not in, the match says.
13. **Everything goes out on every line that is open.** Each packet repeats what is not confirmed yet. So there is no code for switching lines.
14. **Every two players of a match have a line where it can be had.** On Steam directly. With browsers the meeting server introduces them, and passes sealed packets on where there is no direct line; it takes no part in the match. By address the machine with the room introduces them.
15. **No packet is larger than 1,100 bytes.**
16. **Who somebody is, the way says, and never a packet:** Steam, or a key that stays in the browser or on the PC and signs for each start. What goes over the meeting server or plain UDP is sealed with it.
17. **What goes wrong is told in a sentence that a player understands.**

## Steam

18. **First class means:** lobbies, invites, Join Game with the game running and closed, a friends list when the overlay is missing, Valve's relay so that nobody opens a port, proven identity, kick and ban, public lobbies, quick match, dedicated servers with tickets, achievements.
19. **The same game runs without Steam,** from the same source, and on a PC where Steam is not running.
20. **Tests run our real Steam code.** Only Valve's functions are swapped, one by one, for a stand-in that has the real one's delays, limits and bad manners. What real Steam does differently goes into the stand-in first.
21. **No test can open a real session.** Real Steam is started by a person, in a program made for that.

## Blood

22. **Time, chance and the network come only from services.** So a test plays minutes in made-up time, and every match can be played again from its number.
23. **The compiler guards the rules of a game:** no clock, no files, no network inside a tick, and no change to a silent copy (`net.Mark`). What it lets through, tests look for.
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

## Known, and left as it is

Each of these was weighed. A rule against it would make something else worse, or none was found. But for the last one it helps to press Join, Leave or "Play on without them" once more, or to open the newest link.

- Three friends who press Join on each other within two seconds can end in two matches. When four or more press in the same second, nobody may get to anybody. Then one after the other has to press, each only when the one before is in.
- When both sides of a broken match press "Play on without them", they become one match again by themselves only within ten seconds after that. Later they stay two until somebody joins the other side, and a friend who comes by the old link may land on the side that they did not mean.
- Two who each wait alone, and each keep a seat for somebody who went without a goodbye, do not meet by themselves, also when they are in one lobby.
- Whoever knocks for ten seconds at a match that stands still, or whose host is on the way to another one, reads "Nobody answered." A page asks on by itself.
- A match that stands still opens anew by itself when somebody is back whose game fell over, or who left while their line was down, and if what their game had noted shows that nobody can go on with the old one. Where nobody can know that, somebody has to press, also when the old one is over in truth ([room.md, 6.8](spec/room.md#68-when-too-few-are-left-a-new-match)). A game that is back and reaches no meeting server asks for ten seconds and then no more. So when several fell over at once they have to be back within nine seconds of each other, or somebody presses. By address alone, and over Steam when nobody is left in the match, that does not help either: a game that is back asks once, and finds nobody there. Then somebody opens the door and sends the others the new address or invites them.
- When the game with the room falls over in a match of three, the two who are left need a press if one of them sat down, or was back after more than a second without a line, less than a second before.
- The last word of somebody who leaves is lost when the only one who has heard it crashes, leaves or is sent out in the same moment. If too few are left then, they stand still until one of them presses.
- Whoever goes from a match with others into one in which somebody was banned earlier has a new plain address from then on. A friend with the old one reads that this match is only for people who were invited.
- After a ban only the newest link leads back to a match that everybody has left. At an older one each waits alone, or meets whoever was banned, in a new match that knows nothing of the ban.
- Whoever was banned while their line was down, and comes back while the match stands still, reads why only once it goes on.
- **A changed game.** Somebody in the match can spoil it for all, and whoever has left it or was sent out can do so while it stands still. The answer is to ban them, and a new match. On a server without a player only its program can ban ([going-on.md](going-on.md#a-room-without-a-player)). A ban holds from the moment on in which a machine has the list that says so: when the host's own game is lost within that fraction of a second, whoever was banned has to be banned once more. What stands against everybody else: [who may say what](spec/room.md#31-rules-for-every-packet).
