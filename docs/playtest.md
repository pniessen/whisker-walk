# Play-testing a place with an AI player

Can someone finish a place's job with only what the game shows them? `scripts/playtest/` has an AI player try, and a judge watch.

```
npm run build                                   # a build WITHOUT .env.local (the driver refuses one with the live cloud address)
node scripts/playtest/run.mjs                   # lighthouse, docks, seaside; or name one
```

It needs `claude` signed in (`claude -p`, Sonnet by default; `--model`, `--max-usd` per place, 6 by default; a pilot run cost about $1 a place
and under 10 minutes) and a headless Chrome (`scripts/chromepath.mjs`). Reports go to `docs/reviews/playtest/<date>-<place>.md` (barrier pictures in `pictures/` beside it); the other pictures
and logs to `playtest-out/<place>/` (not committed). The report leaves "In plain words" and "Suggested fix" for the person reading the run.

## Every story, job and errand

`items.mjs` lists them all (`node scripts/playtest/inventory.mjs` writes `docs/reviews/playtest/inventory.md`), each with how its save is planted and what the judge watches; `observe.mjs` turns a story record, an award, an errand's state or a quest into the judge's steps.

```
node scripts/playtest/run.mjs --item seaside-ball            # one item, with a wish (--no-wish: without)
nohup node scripts/playtest/batch.mjs run --jobs 4 &         # see "Two numbers" below; commits and pushes each
node scripts/playtest/batch.mjs wait                         # (or: stop)
node scripts/playtest/summary.mjs                            # the two numbers, per kind and per item
```

### Two numbers: found, and done

A player with nothing to do goes and does something else, so a run that never reached the item says nothing about whether it can be
done. Every item is therefore measured twice over:

- **Found** (discoverability): a run with **no wish**. Did it come across the item and get it going, only from what the game shows?
- **Done** (doability): if that run did not pass, a run **with a wish** (`wish.mjs`): "Today you want to do: Zoomies race", the
  game's own name for the thing and nothing about where it is or how. Once, and twice more only where stuck again. With a wish the
  player's "errands are only extras" line is taken out. An item that passed with no wish is not run again.

A long errand (a world errand, an errand of the day, a hand-built job) has two steps for the judge, start and finish, and gets 60
actions for the first and 80 for the second (`judge.mjs` `budgetFor`); a job or story step still gets 25. With a wish, every item gets
60 actions to get started, since looking for it may cross the whole place.

Results are `docs/reviews/playtest/items/<id>.json` and `.md`; a run already there is not run again (move the folder away for a fresh round). The first full round: `docs/reviews/playtest/SUMMARY.md`.

## The parts

| Part | Files | What it does |
|---|---|---|
| Driver | `game.mjs`, `clock.js`, `cli.mjs` | One long-lived headless Chrome on the built game. The game's clock stands still between commands and runs about 1.5 s after each, as a player pauses. Gives a 960x600 picture, the words on screen, pop-ups that came and went, and a caption per sound with the side it came from |
| Wish | `wish.mjs` | The game's own name for each item, from its job, errand and story-card words |
| Judge | `judge.mjs`, `session.mjs`, `src/playtestseam.js` | Reads the job's step, the cat's spot and the keys. 25 actions with no step progress (more for a long errand) is a **barrier**: it saves the picture and what the player believed and tried, then moves the job past that step (marked blocked) and puts the cat where that step ends |
| Player | `mcp.mjs`, `player.md`, `run.mjs` | `claude -p` in an empty temporary folder with every built-in tool off and no settings files: it has only `look`, `hold`, `press`, `turn`, `click`, `wait`. Each action asks what it sees, thinks and will try |
| Report | `report.mjs` | Each step (done unaided / after confusion / blocked), each barrier, tokens |

By hand: `node scripts/playtest/cli.mjs serve docks` in one terminal, then `... cli.mjs look`, `hold w 800`, `press e`, `turn left 45`, `state` (the judge's view), `stop`.

## Rules for the player

Its instructions (`player.md`) say only that it is a child who knows what is on screen. A wish (`wish.mjs`) is the one thing added, and only a name the game shows. **Never put a hint, a step, a known bug or anything
from the code into them, or into a tool's description.** A hint makes every report worthless.

## The seam

`?playtest=1` loads `src/playtestseam.js`, and only on a page where the harness's own script is already there, so no player's page fetches it.
It captions sounds, reports the job's step and, when the judge asks, moves a job on.

## Adding a place

Add its job to `places.mjs`. Check the step kinds read well in `report.mjs`.

## Limits

- One run is one sample. Run again before believing that a barrier is gone.
- The player sees three pictures a moment apart, so it can still miss slow or brief movement. It cannot click the picture itself (photo mode). Ambient place sounds made directly with Web Audio have no caption.
- It reads better and more patiently than a young child: a pass is weak evidence, a barrier is strong enough to look at.

## Which account pays

The player runs on the signed-in Claude plan. The runner removes any API key, auth token or other endpoint from the player's
environment, so a run never bills API credits. If `claude` is not signed in on that machine, the run fails and says so.
