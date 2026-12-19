# Review, 2026-12-18: does `docs/RECORDING-PETS.md` match how samples are loaded?

First review of this page. Checked against `src/samples.js`, `src/boot/sound.js`, `src/boot/wiring.js`, `src/catvoice.js`,
`src/audio.js`, `public/sw.js` and `test/samples.test.js`. Line numbers are those of the page before this pull request's fixes.

State of the repository: `public/sounds/` holds only `manifest.json`, still `{"files": []}`. No audio file is committed
(`git ls-files` finds no mp3, m4a, ogg or wav). So no real voice plays today, and every cat uses the synth.

| Doc line | What it says | Proof or break | Verdict |
|---|---|---|---|
| 3-6 | Synth voice by default; a recording replaces it | `src/boot/wiring.js:20-24`: `samples.has(breed)` first, else `callVoice` (synth) | true |
| 5-6 | Characters: Zeetoo, Robbie, Hagrid | `src/catvoice.js` VOICES also has `d2` and `digit`; `src/samples.js:2` names all five | incomplete: **fixed** (D2 and Digit added) |
| 14 | Aim for 1-2 seconds | no length cap anywhere in `src/samples.js`; `audio.playBuffer` (`src/audio.js:158-167`) plays the whole buffer | advice only, kept |
| 15 | Longer is fine, "cut short by the animation" | nothing cuts it: `src.start()` with no stop (`src/audio.js:167`) | **wrong, fixed** |
| 16 | Played completely dry | `playBuffer` goes source, gain, master with no effect (`src/audio.js:161-166`) | true |
| 22-24 | iPhone `.m4a` is fine; formats mp3, m4a, ogg | `NAME_RE` at `src/samples.js:41`; test `test/samples.test.js` drops `x.wav` | true |
| 25-29 | Names zeetoo, robbie, hagrid | the key is the file name minus extension (`:47`), matched to `userData.breed` (`wiring.js:15,20`); d2 and digit are valid too | incomplete: **fixed**, and a note that the name must equal the breed |
| 30-32 | Lowercase letters, digits, hyphens only | `NAME_RE` `^[a-z0-9-]+\.` (`:41`); `UPPER.mp3` dropped in the test | true |
| 36-40 | Put the file in `public/sounds/` | fetch URL is `${baseUrl}sounds/${file}` (`:49`) | true |
| 44-51 | Manifest `{"files": []}`, starts empty | `public/sounds/manifest.json` is exactly that; shape read at `:67` | true |
| 53-67 | Examples with one or several files | `files` array, each entry filtered at `:71` | true |
| 69-71 | Only listed files load; unlisted ignored | only `valid` entries are fetched (`:71-72`) | true |
| 73-79 | Commit and push | nothing in the code objects | true |
| 81-83 | Next deploy serves it at `/whisker-walk/sounds/...` | `vite.config.js:166`: base is `/whisker-walk/` for the web build, `./` for the iOS and family builds | true for the website |
| 90-92 | Typo or missing file falls back silently | `loadOne` returns without a decode on a bad response or exception (`:50-58`), with a `track('warn', ...)` diagnostic only; `has()` stays false | true (no player-visible error) |
| 93-95 | Offline PWA keeps synth until it re-syncs | `public/sw.js:339-350`: network first, cache on failure, so an old cached manifest means no new file | true |
| 96-97 | A recorded Hagrid clucks for real | `wiring.js:16-23`: the sample branch comes before the chicken branch in `callVoice` | true |

## Not on the page, worth knowing

- Other breeds (`tabby`, `siamese`, ...) would also use a recording of that name; the page now says so in one line.
- The page does not mention `d2` or `digit` in the commit example; it does not need to.
- `has(name)` is true only after a successful decode, so a corrupt file is the same as a missing one.

## Changes made

Only `docs/RECORDING-PETS.md`: added D2 and Digit; replaced the false "cut short by the animation" line; stated that the
file name must equal the breed name. No code, no audio, no test change.
