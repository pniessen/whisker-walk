# Play-testing a world with AI players

Can a young reader finish a world's story, jobs and errands with only what the game shows? `scripts/playtest/` has AI players try,
and a judge watch. Checked 2026-12-22 against the code on this branch (the first round of the new worlds: `docs/reviews/playtest/2026-12-22-new-worlds.md`).

```
npm run build                                                   # a build WITHOUT .env.local (the driver refuses one with the live cloud address)
node scripts/playtest/batch.mjs run --world castlehill          # every item of a world, with all three players, three at a time
node scripts/playtest/summary.mjs playtest-out/round-<date>     # the round's table, its unclear steps, runs and minutes
```

It needs `claude` signed in (`claude -p`, Sonnet; `--model`, `--max-usd` per run, 10 by default) and a headless Chrome (`scripts/chromepath.mjs`).
Everything a run makes (pictures, logs, `result.json`) goes to `playtest-out/<round>/<item>/<player>/` (not committed). A report is written by
a person from the summary and the pictures, into `docs/reviews/playtest/`, with at most a dozen small pictures beside it.

## Adding a world

Add its id to `WORLDS` in `scripts/playtest/worlds.mjs`. That is all: its story (`src/placestory/<id>/index.js`), its jobs (the recipe ids in
`src/jobs/places/<id>.js`) and its errands (`src/errands/spots.js`) are read from its own files. Then `node scripts/playtest/inventory.mjs`
rewrites `docs/reviews/playtest/inventory.md`. If its story or a job has a goal up on a wall, a roof or a tower, the control player may need
the way up in `walkthroughs.mjs` (below): play the scripted pilot first, `node scripts/playtest/pilot.mjs <id>-story`, and see.

## The three players

Every item is played three times. The two newcomers are on Sonnet and are told nothing but what the game shows.

| Player | Instructions | What it is for |
|---|---|---|
| careful | `player.md` | a child who reads everything, likes stories, likes to help and to try what the game offers, and keeps at it |
| impatient | `player-impatient.md` | a child who skims (the screen's words reach it cut to their first five), goes for the nearest interesting thing, and gives up (`give_up`, saying why) after about ten tries with nothing new |
| control | `player-control.md` | **not a newcomer.** After each action it is given a GUIDE. Its first line, NEXT MOVE, is one move: turn so many degrees, hold w so many seconds (a winding way is given 6 m at a time). Then the step now (the story's own cue words, the job's own line, the errand's kind) and where its goal is. The way comes from the game's own route-finder (`src/pathfind.js`, as the sniff errand uses it), a world's way up (`APPROACHES`: Castle Hill's winding path) and, for a raised goal, the walkthrough's waypoints. An unnoticed job's goal is where its trouble waits (`troubleAnchor`); a search step's spots, a race's next hoop and a sniff trail's end are walked in turn; a follow step's animal is kept 3.5 m ahead. It alone has a `go` tool, which makes the NEXT MOVE from a fresh reading of where the cat is |

**The control decides what a newcomer's barrier means.** A step the control cannot finish is a harness fault or a broken game: find out which
(the pilot, the CLI, the code), and mend the harness if it is the harness. Only a step the control finished itself and a newcomer did not is an
**unclear step** (`summary.mjs`). Control runs are never mixed into the newcomers' results.

## Rules for the newcomers

Their instructions (`player.md`, `player-impatient.md`) say only who the child is. **Never put a hint, a step, a known bug or anything
from the code into them, or into a tool's description** (`test/playtest.test.js` checks for the obvious words). A hint makes every report worthless.

## The parts

| Part | Files | What it does |
|---|---|---|
| Driver | `game.mjs`, `clock.js`, `cli.mjs` | One headless Chrome on the built game at 960x600, with `?playtest=1` and no other switch. The game's clock stands still between actions and runs 1.3 s after each (0.8 s, then the pictures 0.25 s apart), as a player pauses: so a turn costs 1.3 s of game time and a 2 s walk 3.3 s, which matters against a story's own idle clock (Castle Hill's 90 s). Each turn gives three pictures a moment apart (two small, then now), the words on screen, pop-ups that came and went, and a caption per sound with its side. A click can be on a button's words or on a spot in the picture (x, y) |
| Speed | `clock.js` | The frames inside one advance skip their draws to the screen and to the textures redrawn every frame (shadows); the last frame is drawn in full. A 2 s walk went from 21 s to 1.4 s of real time on the 16-core cloud machine when it was quiet, about 4 s when it was loaded. `__ptClock.fast(false)` turns it off |
| Items | `worlds.mjs`, `items.mjs`, `inventory.mjs` | What can be played: the new worlds' stories, jobs and errands, and the older places' inventory from PR #1222 |
| Judge | `judge.mjs`, `observe.mjs`, `session.mjs`, `src/playtestseam.js` | Reads the step (a job's own counter; a story's own cue key, `src/placestory/cuestory.js`; an errand's state), the cat's spot and the keys. Patience by kind of step: 25 actions on a step at hand, more for a walk to someone, a trail or a hidden find, and one more for every 5 m the goal was away. Out of patience is a **barrier**: a job is moved on (`skip`); a story is first left to run (it may take the step itself) and then the cat is put at the step's goal; a second barrier on one story step ends the run |
| Story's own nudge | `src/playtestseam.js` | A story that takes a step by itself after a long idle wait (Castle Hill's 90 s) has that step marked "the game did it", never the player's |
| Players | `players.mjs`, `mcp.mjs`, `run.mjs`, `batch.mjs` | `claude -p` in an empty temporary folder with every built-in tool off and no settings files: only the game's tools |
| Control's help | `players.mjs`, `walkthroughs.mjs` | The GUIDE line; the waypoints up to a raised goal, from the world's own plan (Castle Hill's wall stairs, nooks, east and west walls; Granite's climb, read from its `CLIMB`); a world's way up from the start (Castle Hill's winding path, read from its `PATHS`) |
| Pilot | `pilot.mjs` | A scripted walker (no AI) on the control's own guide data: a cheap check that every step can be reached and done before players are paid for |
| Results | `results.mjs`, `summary.mjs`, `report.mjs` | One `result.json` a run; the round's table and unclear steps |

By hand: `node scripts/playtest/cli.mjs serve castlehill-story` in one terminal, then `... cli.mjs look`, `hold w 800`, `press e`, `turn left 45`,
`clickat 480 300`, `where` (the judge's short view), `route x z`, `place x z`, `idle 90000`, `stop`.

## The seam

`?playtest=1` loads `src/playtestseam.js`, and only on a page where the harness's own script is already there (`window.__ptClock`), so no
player's page fetches it and start-up is unchanged. It captions sounds, reports the job's step, the running story's cue and state
(`placestory/host.js` `live()`), the errands' states and the awards paid, finds a route for the control's guide, and, when the judge asks, moves a
job on or puts the cat at a spot. `window.__ptOnly` (set by the harness only) keeps a walk to one job or one errand (`src/jobs/index.js`, `src/errands/index.js`).
A job's `mover` getter (`src/jobs/live.js`, `src/jobs/notice.js`) and the story host's `live()` are there for the seam only.

## Limits

- One run is one sample. Run again before believing that a barrier is gone.
- It reads better and more patiently than a young child, even the impatient one: a pass is weak evidence, a barrier is strong enough to look at.
- The players see still pictures (three a moment apart): fast movement between them is missed. Ambient place sounds made directly with Web Audio have no caption.
- The route-finder is flat: it cannot lead up stairs to a raised goal, and its slope test lets it try banks the cat cannot climb. The control's walkthroughs and approaches cover Castle Hill and Granite's climb; a new world with raised goals may need its own lines.
- The game's clock runs 1.3 s per action, even for a turn, which a child makes in no time. A story with an idle clock (Castle Hill takes a step itself after 90 s) is harder for the players than for a child who walks without stopping: a step the game took is "finished with help", and only the control's own steps say whether a step can be done.
- An errand is one of many things in a world; its newcomer runs end when the start is not found within the patience for a find (40 actions plus the far bonus), which a child wandering for a whole walk is not held to.
- A story told over several walks (Granite Valley's four stages can all be played in one walk; Venice's are days) is watched within one walk only.
- The first walk is started from the home screen with the world as today's place; a real child first arrives by the World Tour balloon (Castle Hill) or a road.

## Which account pays

The players run on the signed-in Claude plan. The runner removes any API key, auth token or other endpoint from the player's
environment, so a run never bills API credits. If `claude` is not signed in on that machine, the run fails and says so.
