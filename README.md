# 🐈 Whisker Walk

A cozy cat-walking game for your browser. You are the cat: prowl, pounce,
climb and swim through a little world of neighbourhoods and wild territories.
Every bird spotted, yarn ball found and purr earned pays whisker points you can
spend on new cats, outfits and places to walk.

Play it at **https://pniessen.github.io/whisker-walk/**, or run it locally
(Node 26 or newer; `mise.toml` pins it):

    npm ci
    npm run dev

Then open the printed localhost URL.

## On iPhone and iPad

**Whisker Walk 2** is also a home-screen app for the family's iPhones and
iPads: tap the cat icon and you're in the game, full screen, offline. It's in
`ios/`, signed with a free Apple ID, so each install lasts 7 days; a nightly
job on the Mac (`npm run ios:schedule`) renews them automatically, and
`npm run ios:refresh` does it by hand. `ios/README.md` covers setting up a
device, bringing a cat across from Safari, and the refresh.

## One edition, two word sets

The game is one edition with one world map. Its words come in two sets: the
family's own words (opened with the family code) and everyday words (the
default for everyone else). You pick a crew and walk its territory, camp and
borders. Legacy Edition, the older plain game that hid all of that, was retired
on 2026-11-28; a save from it moves over with everything it had
(`docs/GLOSSARY.md`, "Canon / Clan Edition"; the editions design is
`docs/superpowers/specs/2026-10-31-editions-and-territories-design.md`).

## Where you can walk

- **Town places:** the Neighbourhood (Twolegplace), the Park, the Seaside,
  the Docks, Appletree Farm and the Fairground, plus your den at home base.
- **The five clan territories**, each home to its own clan:

  | Territory | Clan |
  |---|---|
  | The Woods | StormClan |
  | The Moor | GaleClan |
  | The River and Marshes | BrookClan |
  | The Pines and Swamp | DuskClan |
  | The Gorge | CliffClan |

  The Pines also has a truce island.

The world map on the home screen shows them all. Border posts let you cross
from one territory into the next without going home first.

## What you do on a walk

- **Goals.** Every walk deals 3 goals; clear them all for a jackpot. You also
  earn rank titles and can try to beat your best-walk score.
- **Making friends.** Befriend the cats you meet by name, over several walks.
- **Exploring.** Find hidden spots, buried treasure, caves and dens. You can
  climb perches, rooftops and the Gorge's cliff ledges, and you can swim.
- **Collecting.** Spot critters, take photos for your album, and race through
  hoops.
- **Weather and time of day.** Walks can be sunny, rainy or at dusk, with stars,
  a moon and glowing windows.

## Clan life (Clan Edition)

- **Your clan's camp.** It has a leader, deputy, warriors, elders and kits,
  each with a name. You can patrol, mark your borders, and feed the colony.
- **Intruders.** Now and then a warrior from a neighbouring clan wanders
  across your land. Get close and you can choose **Fight!** or **Back off**.
- **Border patrols.** In another clan's territory you are the visitor. If its
  border patrol catches you inside its border, you can choose **Fight!** or
  **Run**:
  - **Win:** the patrol warrior lets you pass for the rest of that walk.
  - **Lose or run:** you're chased back over the border.
- **How fights work.** A fight is best of three, and it's about reading the
  other cat, not speed. Each round it shows an honest clue: it crouches low,
  raises a paw, or backs up. You answer with the counter:
  - **Dodge** a pounce.
  - **Pounce** on a swipe.
  - **Swipe** at a charge.
- **After a fight.** Wins can unlock new moves, and a beaten warrior wears your
  scar back to its camp. **Losing never takes anything away.** The worst that
  happens is a scratch on your cat that fades after a few walks.

## Your cats

- **The cat builder** lets you design a cat's coat, markings, eyes and shape.
- **The dressing room** has hats, capes, collars, wings, backpacks and more.
  You can try things on with your cat standing or sitting.
- **More cats** can be bought with whisker points, including a few family cats
  and Hagrid the hen.

## Controls

**Keyboard and mouse:**

| Key | Action |
|---|---|
| Click | grab the mouse |
| Arrow keys | move |
| Shift | stalk |
| Space | pounce or climb |
| E | interact or sniff |
| V | meow |
| T | yarn ball |
| C | camera |
| + / − | zoom |
| M | mute |
| Esc | menu |

The mouse orbits the camera. In a fight, the buttons on screen (or E and Q at
the challenge) do the work.

**Phones and tablets:**

- Move with the left-thumb joystick; tilt it gently to stalk.
- Drag the right side of the screen to look around.
- Tap the buttons to pounce, meow, throw yarn, use the camera and zoom.
- Tap a prompt to interact.
- ⏸ pauses.

**Settings ⚙️** (on the home screen) apply straight away and are stored only on
the device:

- volume and mute;
- invert look;
- left-handed touch controls;
- reduced motion;
- hide chat bubbles;
- graphics quality: Auto picks a level that keeps the frame rate smooth.

## Walk together 🐾🐾

Up to 4 players can share a live walk. Everyone sees the same seeded world,
with each player's cat rendered in real time. You can touch noses, meow in a
duet, rally a yarn ball, nap in a pile and patrol together.

**Starting a walk together:**

1. Name your pet on the home screen.
2. Choose **Host a walk** to get a 4-character room code, or **Join** with a
   code a friend sent you.
3. Anyone in the room can press **Explore together**. The walk starts
   for everyone, in the area of whoever pressed it.

Partners who share a colony get a **Walk with …** button instead, so there's no
code to type. Fights are only ever against computer-run cats, never another
player.

**Chat.** During a co-walk, the 💬 button opens a tray of preset phrases and
emotes. There is no free text, so chat is always safe to share. Each phrase
shows as a speech bubble over the sender's cat. Solo walks have no chat.

**Setting up multiplayer.** It runs on [Supabase](https://supabase.com)
Realtime, so there's no server of our own. To enable it locally, create a free
Supabase project and put its Project URL and anon public key in a `.env.local`
file (gitignored):

    VITE_SUPABASE_URL=https://your-project.supabase.co
    VITE_SUPABASE_ANON_KEY=your-anon-public-key

Without them, "Walk together" shows a "multiplayer not configured" message, and
solo play is unaffected. The deploy workflow reads the same two variables from
the repo's GitHub Actions secrets.

## Develop

    npm ci                       # install exactly what package-lock.json says
    npm run dev                  # dev server
    npm test                     # every unit test (Vitest); takes minutes
    npm run test:quick           # leaves out the slowest files (test/heavy.js), for a check while working
    npx vitest run test/x.test.js   # one file
    npm run build                # production build in dist/
    npm run preview   # serve the production build

No counts in docs: the number of test files and tests changes every week, so
leave it out.

**Before you push.** These gates run on every pull request and again on `main`,
where a red one blocks the deploy. Run them first:

    npm run typecheck && npm run anycheck && npm run filesize && npm run lint
    npm run test:quick
    npm run build && npm run headroom

`CONTRIBUTING.md` explains each one and how to fix a failure; `CLAUDE.md` is the
same material for AI sessions, plus the merge policy.

**Built with:** Three.js, Vite and Vitest (versions are in `package.json`), as
plain JavaScript checked by TypeScript (`checkJs`, see `docs/typing-plan.md`).
There is no server of our own: the optional online parts (cloud save, friends,
the shared colony and walking together) use a Supabase database and its
realtime channel (`supabase/`).

**Deploying.** A pull request runs the checks (`.github/workflows/ci.yml`).
Every push to `main` runs them again and deploys to GitHub Pages
(`.github/workflows/deploy.yml`), about 12 minutes, then a smoke check of the
live site. `main` only accepts changes through a pull request whose required
checks are green (a branch ruleset). Dependabot sends dependency updates
weekly (`.github/dependabot.yml`). Releases and how to undo a bad deploy are in
`docs/RELEASING.md`; backups and recovery are in `docs/RECOVERY.md`.

**Security.** The game runs under a Content-Security-Policy (`docs/csp.md`), and
player text is always escaped before it reaches HTML
(`docs/htmlsink-check.md`). See `docs/security-audit.md` and
`.github/SECURITY.md` to report a problem.

**Performance readout.** Add `?perf` to the URL to show frame time, draw calls
and triangles on screen.

**Determinism.** A walk is driven by seeded randomness, so the same seed always
builds the same world. `test/fixtures/flat-trace.json` pins a recorded walk.
If a change moves it, find out why before you re-record it.

**Design docs** live in `docs/superpowers/specs/` and build plans in
`docs/superpowers/plans/`. Good starting points:

- `2026-07-31-whisker-walk-design.md`: the original game.
- `2026-08-01-whisker-walk-v5-multiplayer.md`: walking together.
- `2026-10-31-editions-and-territories-design.md`: editions and the five
  territories.
- `2026-10-31-clan-life-design.md`: camps, intruders and fights, including
  the 2026-11-04 border patrol amendment.
- `2026-10-31-cat-builder-design.md`: the cat builder.

To decode the task and decision ids that `src/` comments cite (CF-7, Task 6.2,
Polish 3, R18, K6 ...), see `docs/GLOSSARY.md`. `docs/SESSION-HANDOFF.md` is a
one-page map of where things live.

## Credits and licence

[CREDITS.md](CREDITS.md) lists the third-party libraries the game is built
with (Three.js and the Supabase client, both MIT) and where every picture and
sound comes from: the game draws its art and makes its sounds in code. The
project's own licence is in [LICENSE](LICENSE): all rights reserved.

## Privacy

[docs/PRIVACY.md](docs/PRIVACY.md) is a draft privacy policy, checked against
the code but not yet reviewed by a lawyer. It says what stays on the device,
what the game sends online and when, and how to delete it.

## Contact

Questions or feedback: **hello@whiskerwalk.org**. For anything about your
data, see [docs/PRIVACY.md](docs/PRIVACY.md) and write to
**privacy@whiskerwalk.org**.
