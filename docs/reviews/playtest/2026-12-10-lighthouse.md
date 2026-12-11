# Play-test: lighthouse, 2026-12-10

Job watched: `lighthouse-glasses`. Player: claude-sonnet-5-5 with only the screen, its words and sound captions. The job was finished (blocked steps were moved on by the judge).

Player actions: 67. Tokens: 108 input, 2422080 cache read, 96099 cache write, 15752 output (about $0.78 at list price).

## Steps

| Step | What it asks | Result | Actions |
|---|---|---|---|
| 1 | Find the trouble: walk up to whoever needs help, so the job starts | **BLOCKED** | 25 |
| 2 | Go to the one who is calling or showing something. Meant: “The cat mews and looks at the pools, and a crab runs by with glasses in its claws! I go to the crab.” | done unaided | 2 |
| 3 | Follow it to where it goes. Meant: “The crab runs sideways with the glasses and waits for me. I follow it, but I do not rush it.” | done unaided | 4 |
| 4 | Get up to it. Meant: “The crab is up on a rock with the glasses! I hop up after it.” | done unaided | 7 |
| 5 | Pick the thing up, or take it where it belongs. Meant: “The glasses are in the sand! I pick them up and follow the cat home to the cottage.” | **BLOCKED** | 25 |

## Barriers

### Barrier 1: step 1, Find the trouble: walk up to whoever needs help, so the job starts
- The player believed: I should point up those stairs.
- The player saw: The next stairs go up on my left.
- Last tries: turn left 20, hold w 2, turn right 90, press v, wait 2, turn left 90, hold w 3, hold w 3.5, turn right 145, turn left 70
- The game was holding another job at the time (one job at a time): lighthouse-kitten
- Picture: ![barrier 1](pictures/2026-12-10-lighthouse-barrier1.jpg)
- In plain words: Nothing the player saw or heard pointed to the glasses. The mewing kitten was the loudest thing, so they followed it, and once the kitten job has started the glasses trouble cannot start at all (one job at a time). It stays silent about why.
- Suggested fix: Let the crab's rattle carry to where the walk starts, and let a job nobody has been told about wait its turn less strictly: either the glasses trouble can still start while the kitten only follows, or the keeper/crab says so when the cat comes near.

### Barrier 2: step 5, Pick the thing up, or take it where it belongs
- The game means the child to think: “The glasses are in the sand! I pick them up and follow the cat home to the cottage.”
- The player believed: That must be the keeper.
- The player saw: At the top! A lady in blue stands by the cottage door on my left.
- Last tries: hold d 0.6, turn right 180, hold s 0.4, hold d 0.5, hold w 3.8, hold w 1.1, turn right 90, hold a 0.5, hold w 4, turn left 30
- The cat was carrying: light-glasses
- Picture: ![barrier 2](pictures/2026-12-10-lighthouse-barrier2.jpg)
- In plain words: The player had the glasses and could not get them up to the cottage: the way to the stairs' first step is easy to miss (the rail, the lamp post and the side of the stairs all stop a cat), and the 25 tries ran out. At the last picture they stood near the door with "E — put the glasses down" showing, which does not say whether this is the right place.
- Suggested fix: Open the side of the stairs (or let the cat hop the rail), and show "E — give the glasses to the keeper" only where it counts; elsewhere say nothing about putting them down.
