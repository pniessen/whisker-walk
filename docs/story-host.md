# The place story host: how to plug a story in

The shared foundation for the new place stories (Old House, Market, Fairground first; up to nine). Code: `src/placestory/`.
A working example that nothing ships: `test/helpers/teststory.js`, run through a real walk by `test/placestory.test.js`.
(`src/stories/` is the Long Leap stories' folder, a separate thing.)

## What you add

| Where | What |
|---|---|
| `src/placestory/<place>/index.js` (and files beside it) | `export const story = { start(host) { return { ... }; } }`. A lazy chunk of its own, 30 kB gzipped at most with the host. |
| `src/placestory/list.js` | One row: `module`, `load: () => import('./<place>/index.js')`, and `quiet`, `wear`, `journal` as needed. Start-up code: keep it to data. |
| `src/placestory/cards.js` | The start card: `title`, `preview`, `soFar(rec)`, `done`. |
| `src/cat/foundneck.js` etc. | The look of each `wear` item (as the Acorn Locket is done). The row alone makes the catalogue entry and the ownership. |

Place ids: `neighborhood park seaside docks farm market greenhouse house fair lighthouse roofs`. A new id needs a change to `save.js`.

The Seaside's row (`src/placestory/seaside/`, the Driftwood Raft) runs only with `?raft=1` (`src/raftflag.js`); its card is in
`cards.js` `cardsNow()`, not `STORY_CARDS`, so that with the switch off nothing reads it.

Rows may share one record: a row's `record` names it (the Long Dry's five territory rows share `longdry`, `src/placestory/longdry/`;
they run only with `?longdry=1`, `src/longdryflag.js`). Such a card gives `lines(rec, state)` itself.

## What `start(host)` gives back (all optional)

`update(dt, t, catPos)`, `prompt(catPos)` (the interact line, `'E — ...'`, or null), `interact()`, `meow(catPos)`,
`jump()` (return true only when you used the button), `noClimb()` (true where it would take the button and nothing is
climbed: no jump tip or paw badge), `paw()` (`'up'` while `jump()` would climb by your thing, for the paw's badge),
`softPaws()` (true while a cat who crept onto the yard dog's lawn may stop there unnoticed), `dispose()`,
`paused()` (each frame instead of `update` while a
second cat is on this screen), `settled()` (once, when the walk has settled its first view: a thing that is drawn with its
level is redrawn here, for the Ready and "Welcome back!" cards run no `update`), `afterCamera(dt)` (each frame after the follow
camera is placed: a cut sequence writes the camera here and holds the cat still through `session.glimpseHold`; the Long Dry's
apprentice ceremony does, `src/placestory/longdry/promotion.js`).

Your prompt wins over whatever else was offered, so give one only right beside your own thing.

## What the host does for you

- **Saving:** `step()`, `advance(n)`, `finish(label)` (done; pays 25 paws once ever, as a neighbour's quest), `part(bit, label, change)`
  (one part of a story told in parts: sets the bit and pays once ever, NOT done: a Long Dry chapter), `setFlags(bits)`, `hasFlags(bits)`, `keep(bit)`,
  `best(i, score)`, `time(i, ms)`, `slot(i)`, `setSlot(i, v)`, `record()`. Every write saves at once.
- **The world:** `add(object)`, `addPerch(p)`, `addCollider(c)`. All removed at walk end. `scene`, `areaData`, `ground`, `cat`.
- **Her mouth:** `addItem({ id, kind, label, mesh, x, z })`, `holding()`, `hold(id)`, `removeItem(id)`. A story item never
  slips in rain, has no put-down prompt and never becomes a den keepsake.
- **Else:** `say(text)`, `rng()` (yours; never the walk's), `jobBusy()`, `resumed`, `reducedMotion`, `walk` (player, hud,
  audio, camera, critters, log, people), `session`.

A hook that throws ends the story for that walk and is noted. The walk goes on.

## A skill trial in a story

A story whose way through is a trial skill (Lighthouse Point's Pebble) sets `session.trialStory = { holdOffer(), failed() }`
and clears it in `dispose()`: the course's own offer waits while `holdOffer()` is true (the marker still offers), and
`failed()` is told of each failed attempt (src/trials/hookup.js).

## The saved record

`state.placeStories[place] = { step, done, flags, keeps, best: [4], time: [4], slot: [8] }`

| Field | Holds | Rule | Two devices |
|---|---|---|---|
| `step` | 0..99, how far | only forward | larger |
| `done` | 0 or 1 | only forward | either |
| `flags` | 30 bits: solved, opened, hung, learned | only turn on | both sides' |
| `keeps` | 30 bits: keepsakes | only turn on | both sides' |
| `best` | 4 scores, larger is better | only up | higher |
| `time` | 4 times in ms, smaller is better, 0 none | only down | faster |
| `slot` | 8 numbers 0..255: your place-marker | free | the side further along (done, step, count of flags); level: the side that changed it, else the later save |

No text is saved. Anything that must be able to turn **off** goes in `slot`. Nothing else new is saved: keepsake things to
wear join the list of things she owns, and pay is counted with the neighbour's quests. A new award type or journal id would
be a further change to the saved game, for the owner to approve.

**Repair in `start()`.** After a merge, `flags` is both devices' but `slot` is one device's: the slot may name an item the
flags say is already swapped. Check and correct it; never trust the pair to agree.

**A walk picked up again** needs nothing from the walk's note: read the record, put the world back, and `hold()` what the
slot says is in her mouth. Anything only in memory (a contest half way) starts again.

**A reward that changes play** (a passage, a high road, a leg-up) is a flag. `start()` runs on every walk in the place, also
after `done`, and puts the reward back from the flag.

## The rules you inherit

- **Walks alone only.** No story, and nothing a story opened, in a room or with a second cat on screen (a cat joining
  mid-walk pauses it). Never during an unfinished guided lesson.
- **Jobs stay open.** `quiet: ['market-cheese']` hides just that job until `done`, on walks alone. The six older stories'
  "story first" rule (`STORY_DONE_STEP`) is unchanged. A passage or similar that should stay shut during a job checks `jobBusy()`.
  The Long Dry is the exception (`storyHolds`): on a walk where one of its parts is due, there is no place job and no errand,
  and while the part is played (`busy()`) no pick-up or tip is offered, the goals chip is put away and new-skill cards wait. All of
  it comes back afterwards. Mid-part the story card shows the running part's own `soFar()` (`longdry/sofar.js`).
- **Words:** plain, the same in both word sets, nothing from the series (the test reads every card, journal line and wear
  name with the everyday set's banned list). A text may be a function if it must be a `phrase()`.
- **No spoilers:** `preview` is the hook only; `soFar` says only what she has done. A place with no usual card needs `done`.
- **Journal:** `journal.line(rec)` returns the page's one line, or null for no page. No journal id is saved.

## Not done for you

- Hiding or changing the area's own things (today's ginger stray, an errand's keeper): do it from the story, through
  `session`, and put it back in `dispose()`.
- Triangle and draw budgets: the area tests do not see what a story adds. Measure, and say the number.
- Co-walk sync: there is none.
