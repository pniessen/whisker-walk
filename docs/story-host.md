# The place story host: how to plug a story in

The shared foundation for the new place stories (thirteen places, Venice among them, and the Long Dry's five territories have a row in `src/placestory/list.js`: 18 rows). Code: `src/placestory/`.
A working example that nothing ships: `test/helpers/teststory.js`, run through a real walk by `test/placestory.test.js`.
(Mochi Grows Up, `src/placestory/mochi/`, on by default and `?mochi=0` turns it off, and the role quests, `src/rolequest/`, only with `?rolequests=1`, ride beside a place's story as lazy chunks of their own, joined in `hook.js`.)

## What you add

| Where | What |
|---|---|
| `src/placestory/<place>/index.js` (and files beside it) | `export const story = { start(host) { return { ... }; } }`. A lazy chunk of its own, 30 kB gzipped at most with the host (`STORY_GZIP_CEILING_KB`, `scripts/buildjson.mjs`). |
| `src/placestory/list.js` | One row: `module`, `load: () => import('./<place>/index.js')`, and `quiet`, `wear`, `journal` (with an optional `book`: the journal's book page), `record` and `scenes` (the place's cut scenes, below) as needed. Start-up code: keep it to data. |
| `src/placestory/cards.js` | The start card: `title`, `preview`, `soFar(rec)`, `done`. |
| `src/cat/foundneck.js` etc. | The look of each `wear` item (as the Acorn Locket is done). The row alone makes the catalogue entry and the ownership. |
| `cue()` in the live object (optional) | With the cue marks (on by default; `?cues=0` turns them off): what the open step wants of her, for the shared marks and help ladder (`src/placestory/cuestory.js`, its header has the shape). A story kept in a world area instead of `list.js` uses `areacues.js`. |

Place ids (`STORY_PLACE_IDS`, `src/placestory/save.js`): `neighborhood park seaside docks farm market greenhouse house fair lighthouse roofs longdry mochi snowville` (14), plus the 22 reserved ids of `src/reservedplaces.js` (`hollow bonebrook lakefen lake fen venice canal ...`; 36 in all). Venice has a row in `list.js` although its id is still a reserved one. A new id is a save-format step (`docs/save-format.md`, `docs/new-world.md`).

Four rows run only behind a switch (`storyRow` in `hook.js`): the Seaside's Driftwood Raft `?raft=1` (`src/raftflag.js`), the
Greenhouse's Moonflower `?teasel=1`, the Farm's round-up `?roundup=1`, Snowville's Pocket `?pocket=1`. Each is off unless the address says `=1`. Their cards are in
`cards.js` `cardsNow()`, not `STORY_CARDS`, so that with the switch off nothing reads it.

Rows may share one record: a row's `record` names it (the Long Dry's five territory rows share `longdry`, `src/placestory/longdry/`;
they run unless `?longdry=0`, `src/longdryflag.js`). Such a card gives `lines(rec, state)` itself.

## Cut scenes (`?scenes=1`, off by default)

A row's `scenes: () => import('./<place>/scenes.js')` is data only (`export const SCENES`, the shape `Scene` in `src/types/placestory.d.ts`). `hook.js`
fetches it only with `?scenes=1` (`src/scenesflag.js`); `host.js` then builds the player (`src/scenes/run.js`), which writes the camera through
`afterCamera` and records a watched scene as the record's optional `seen` bit (`docs/save-format.md`, format 15). A record holding only `seen` is not a begun story
(`storyBegun`). The journal page's "Watch again" button (`journalpage.js`) is drawn only with the flag. Design: `docs/superpowers/specs/2026-12-12-cutscenes-design.md`.

## What `start(host)` gives back (all optional)

`update(dt, t, catPos)`, `prompt(catPos)` (the interact line, `'E — ...'`, or null), `interact()`, `meow(catPos)`,
`jump()` (return true only when you used the button), `noClimb()` (true where it would take the button and nothing is
climbed: no jump tip or paw badge), `paw()` (`'up'` while `jump()` would climb by your thing, for the paw's badge),
`busy()` (true while a part is being played: see the Long Dry below), `softPaws()` (true while a cat who crept onto the yard dog's lawn may stop there unnoticed), `dispose()`,
`paused()` (each frame instead of `update` while a
second cat is on this screen), `settled()` (once, when the walk has settled its first view: a thing that is drawn with its
level is redrawn here, for the Ready and "Welcome back!" cards run no `update`), `afterCamera(dt)` (each frame after the follow
camera is placed: a cut sequence writes the camera here and holds the cat still through `session.glimpseHold`; the Long Dry's
apprentice ceremony does, `src/placestory/longdry/promotion.js`).

Your prompt wins over whatever else was offered, so give one only right beside your own thing.

## What the host does for you

- **Saving:** `step()`, `advance(n)`, `finish(label)` (done; pays 25 paws once ever, as a neighbour's quest), `part(bit, label, change)`
  (one part of a story told in parts: sets the bit and pays once ever, NOT done: a Long Dry chapter), `setFlags(bits)`, `hasFlags(bits)`, `keep(bit)`,
  `best(i, score)`, `time(i, ms)`, `slot(i)`, `setSlot(i, v)`, `record()`, `rank(n)` (a deed that raises the rank of the cat she walks: 1 apprentice, 2 warrior, never lowers). Every write saves at once.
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

`state.placeStories[place] = { step, done, flags, keeps, best: [4], time: [4], slot: [8], seen?: 30 bits }`

| Field | Holds | Rule | Two devices |
|---|---|---|---|
| `step` | 0..99, how far | only forward | larger |
| `done` | 0 or 1 | only forward | either |
| `flags` | 30 bits: solved, opened, hung, learned | only turn on | both sides' |
| `keeps` | 30 bits: keepsakes | only turn on | both sides' |
| `best` | 4 scores, larger is better | only up | higher |
| `time` | 4 times in ms, smaller is better, 0 none | only down | faster |
| `seen` | 30 bits: cut scenes watched; written only when non-zero | only turn on | both sides' |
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
