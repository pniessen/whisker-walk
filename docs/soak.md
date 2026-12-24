# Overnight soak

Plays the **built** game in a real browser with a seeded bot, on spare machines, to catch the crashes the
owner and the children see on iPads and iPhones: the "Home again! Oops..." card (`WALK_ENDED_LINE`,
`src/game/recovery.js`, shown only when frames keep throwing), mostly in the Reef and on the Moon near the rover
Dot. Needs only Node 26+ and a browser. No packages beyond the repo's own. Design: `.claude/plans/soak-plan-v2.md`
and `soak-plan-v2-gpu-rev2.md` (local-only files).

**It never runs on the owner's M2 Mac** (where the children play). `soak-night.mjs` refuses to start unless the
hostname is on the allow-list in `scripts/soak/boxes.json`. It refuses the owner's Macs by name (`NEVER_HOSTS` in
`scripts/soak/box.mjs`: `MacBook-M2-Max`, `Peters-MacBook-Pro`), and it refuses any Apple-silicon CPU unless that box's
entry says `"appleSilicon": true` and names this exact `"cpu"`. Only the M2 Pro Mac mini (`Peters-Mac-mini`, `"Apple M2 Pro"`)
does; the owner's M2 Max would be refused even under that name.

## The pieces

| File | What it does |
|---|---|
| `scripts/soak.mjs` | One run: one browser, one place, one cat, for `--minutes`. Writes `run.json`, `crash.json` or `harness.json`, `samples.ndjson`, screenshots. Exit 0 clean, 3 fatal crash, 4 harness (wrong or software GL), 1 the soak itself failed |
| `scripts/soak-night.mjs` | The night: checks, self-test, queue of runs, clean-up, report |
| `scripts/soak/queue.mjs` | The night's jobs (pure): lane shares, classes, repeat and skip rules, resume |
| `scripts/soak/boxes.json` | The allow-list: hostname to lanes and shares. The Intel MacBook is `Peters-MacBook-Pro-754` (full `.local` form or short) |
| `scripts/soak/box.mjs` | Host check and how lanes adapt to the machine's state |
| `scripts/soak/selftest.mjs` | The planted-fault self-test that opens every night |
| `scripts/soak/hygiene.mjs` | Disk and log limits, old Chrome profiles, heartbeat, night key |
| `scripts/soak/report.mjs` | Morning report, `--compare`, `--merge`, baselines |
| `scripts/soak/ops/` | Update script, Linux systemd units, Mac launchd agents |
| `scripts/soak/classify.mjs`, `leak.mjs`, `sampler.mjs`, `bot/*.js`, `pagebot.js` | Detection, leak fit, sampling, the in-page bot (see the comments at the top of each) |

## Lanes and shares of a night

Each box splits its night (about 600 minutes, one browser at a time) over lanes. A lane is a GPU path plus a
browser. The shares are in `boxes.json`:

| Box | Lane | Share | GPU path | Work |
|---|---|---|---|---|
| Dell P3630 | **A** | 55% | AMD WX 4100 (renderD129), headed Wayland | Stress: the 3 h marathon (M), a 60 min leak cycle (X), `ipad7` at rung 7 with throttle 6, F3 and F10, Reef and Moon L runs |
| | **I** | 25% | Intel UHD P630 (renderD128); the intel lane accepts any real Intel GPU string (UHD, HD Graphics, Iris) | Fault matrix F1-F12, resume, all-places S runs, half the memory runs |
| | **C** | 15% | SwiftShader, headless | Control: mirrors the Reef and Moon S seeds of A and I |
| | **V** | 5% | AMD over Vulkan (RADV) | Reef and Moon S runs |
| Intel MacBook | **R** | 50% | Chrome on the Mac's GPU | Frame-time baselines |
| | **W** | 50% | Safari | WebKit (H1). Folds into R when Safari is not available |
| M2 Pro Mac mini | **R** | 50% | Chrome on the Apple-silicon GPU (M2 Pro, 16-core) | Frame-time baselines on the chip family the family's iPhones and iPads use |
| | **W** | 50% | Safari 27 | WebKit: the newest engine, the one iOS ships |
| `pniessen-gigabyte` (2-core Linux, no lane A) | **I** | 60% | Intel GPU | The I work, under that box's `limits` |
| | **C** | 40% | SwiftShader, headless | Control |
| `Macs-Mac-mini` (old Intel Mac mini) | **R** | 50% | Chrome on the Mac's GPU | Frame-time baselines, under that box's `limits` |
| | **W** | 50% | Safari | WebKit; folds into R without Safari |

**Per-box limits.** A box in `boxes.json` may carry `"limits"` for a machine too weak for the defaults:
`maxThrottle` (the queue never gives a job a CPU throttle above it, also for jobs resumed from an older queue),
`evalTimeoutS` (how long a page answer may take before it counts as a hang), `bootEvalTimeoutS` (the same while the page
boots or loads) and `areaLoadWaitS` (a place being loaded waits at least this long for an answer). They go to `soak.mjs` as
`--throttle`, `--eval-timeout`, `--boot-eval-timeout`, `--area-load-wait`; `--eval-timeout` on the night's own command line wins.
Set today: `pniessen-gigabyte` maxThrottle 1, eval 45 s, boot 240 s, area-load 60 s; the old Intel Mac mini (`Macs-Mac-mini`) maxThrottle 2, eval 35 s; the M2 Pro Mac mini has none.
The game's own 15 s area-load timer is in `src/game/areaload.js` and is not changed; `areaLoadWaitS` only stretches the harness's
wait.

**`box-overloaded`.** A `hang` (or an `AreaLoadError ... timeout` that ends the walk) while long tasks took more than 12% of the
time in the page's last frame window (`longtaskMs / window`, whole-run share if no window yet) is recorded as the harness kind
`box-overloaded`: not a crash, never in the crash count or a verdict, not retried. Not applied while a fault is being injected
(or under `--plant hang`), where the hang is the thing under test. Any other hang stays `hang`.

Run classes: **S** 4 min, **L** 45 min, **X** 60 min (leak cycle, a return home about every 240 s, no faults),
**M** 180 min (faults on a timer). A job lists places (L: 3; X: reef, moon, house; M: every place), but only the
first reaches the run, as its start: `soak.mjs` has no `--places`. After that the bot changes to a random place, every
4 to 8 minutes (X: every 3 to 5). Reef and Moon weigh x3 when a job's places are drawn. A job carries `{class, lane, gpu, angle, browser, build,
profile, rung, faults[], places[], seed, minutes}`; builds are `web` (`dist`), `ios` (`dist-ios`) and `stub`
(`dist-stub`, used only for the F8 cloud fault).

The list is a pure function of (box, night key), so a restart builds the same night. Lanes are interleaved so
every prefix of the night is close to the shares. `node scripts/soak-night.mjs --plan --box P3630 --hours 10`
prints the jobs and the minutes per lane without starting anything (it works on any machine; `--box` is only for `--plan`,
a real night takes its box from the hostname). The night's other flags: `--out`, `--places a,b` (the pool the whole night
draws its places from, instead of every place), `--minutes-per-run`, `--fresh`, `--chrome`, `--size`, `--quality`,
`--eval-timeout` and `--no-safari`.

When the machine is not healthy the lanes adapt, and the report says so:
- no Wayland session: lane C only;
- locked or blanked screen (`display-asleep`): lane C only, with a RED note in the report. A locked or idle-blanked
  GNOME/Wayland session stops the frame callbacks, so a headed Chrome never draws and `requestAnimationFrame`
  stops. `linux/precheck.sh` records `"display":"display-asleep"` in `preflight.json` when `loginctl show-session`
  says `LockedHint=yes` or `IdleHint=yes`, or `gdbus ... org.gnome.ScreenSaver GetActive` says true, or no monitor is
  connected; `soak-night.mjs` looks again at start (`scripts/soak/display.mjs`). The harness only reads: it never unlocks the
  screen or types anything. The fix is by hand: unlock the desktop (`power-off.sh` turns lock and blanking off
  for the night);
- renderD128 or renderD129 unreadable: that lane's minutes go to the other hardware lane;
- no Safari: all minutes go to Chrome.

## What a night does

1. **Checks.** Host allow-list (exit 2 if refused). Stop if less than 5 GB is free. Delete `soak-chrome-*`
   folders older than 24 h in the temp dir (only those, only ours). Rotate `soak-night.log`.
2. **Self-test.** One run per planted fault (`--plant`): `throw`, `frame-throw`, `egress`, `crash`, `hang`,
   `leak`, `lose` (it must *not* be fatal), `stuck`, then `fallback` on a hardware lane and `wronggpu` on the AMD
   one. If any plant is missed the night stops with exit 2 and a red **detector blind** report. Takes roughly
   6 to 20 minutes (the run lengths are set in `selftest.mjs`). The `leak` plant needs 10 home samples, so it
   runs with `--cycle 3` and the bot goes home and straight back to the same place (a change of place loads a
   whole area, about a minute under software GL, and only one or two home samples would fit). A missed `leak` is run once more before it counts. `stuck` is **experimental**: if missed, a WARN line is logged and `night.json` `selfTest.experimentalMissed` lists it, but the night carries on (it once aborted a whole night on a real box). The `stuck` plant waits up to 90 s after its two losses for the notice and recovery. Self-test runs live in
   `soak-out/<night>/selftest/` and never join the crash groups. It runs once per night; a restart skips it.
3. **The queue** (`soak-out/queue.json`, resumable). Only one child runs; it is the only process the night ever
   stops. Repeat and skip rules:
   - a crashed job (exit 3) is repeated once with the same seed (`repro 1/2`, then `2/2`); the report says whether
     it came back;
   - a GL problem (exit 4: `gl-fallback`, `gl-wrong-gpu`, `gl-renderer-changed`, `gl-renderer-unreadable`) is retried
     once; if it happens twice, the lane's remaining jobs move to lane C and the report shows it in red (a box with
     no lane C skips them). These four are the *known transients* (`TRANSIENT_HARNESS_KINDS` in `classify.mjs`: a
     driver glitch or a GPU reset can pass on a second try). Any other harness kind (an exit 4 whose `run.json` names
     a kind not in that list) is not about the game and is **not retried with the same seed**: the job is done, listed
     under skipped as "not retried", and the night goes on to the next job (`skip-harness` in `queue.mjs`). An exit 4
     with no readable kind keeps the old retry;
   - **GL identity and injected context losses** (fixed 2026-11-28 after the first AMD marathon, A01, stopped at 55
     min with `gl-wrong-gpu: ... got unknown`). After an injected F3 (WEBGL context loss) the page cannot read the
     unmasked renderer; the bot's read says `unknown` and is marked `readable:false`. That is never judged as a GPU:
     nothing is judged while a loss is in progress or within 10 s after its restore, an unreadable read is an **info
     note** (`gl-identity-unreadable` in `run.json` info) and is read again by the page every 3 s and by the driver
     after the grace; the run's identity is the last readable read (the cached boot value counts). Only a string
     that stays unreadable 60 s after the last restore (or, with no fault injected, 60 s after the first unreadable
     read) with no new loss in between is `gl-renderer-unreadable`. A readable read is judged at once as before
     (SwiftShader on a hardware lane: `gl-fallback` within 30 s; the other GPU: `gl-wrong-gpu`; a changed string
     with no fault injected: `gl-renderer-changed`; unreadable reads never count as a change). Logic:
     `createGlWatch` in `classify.mjs`, replayed in `test/soakglwatch.test.js`;
   - a run that ends on a harness kind keeps its data: `run.json` (samples file, faults, leak fit, minutes, last
     readable GL identity) and `harness.json` are written as for a crash. The report counts every minute played in
     "min played", and in the lane row too, except for kinds that say the lane's GPU was not in use (`gl-fallback`,
     `gl-wrong-gpu`, `gl-renderer-changed`, `display-asleep`); the harness list shows the minutes per entry;
   - `display-asleep` (exit 4): a headed run whose heartbeat shows 2 frames or fewer after 60 s, with the page alive
     and no walk seen, is stopped within 90 s with "no frames: the screen is probably locked or blank". It is a
     harness problem (like `gl-fallback`, never a build verdict), is not retried, and when it happens 3 times in a
     row on a hardware lane, that lane's remaining jobs move to lane C for the rest of the night (RED in the
     report; any other result on the lane resets the count);
   - a job that fails twice with a harness error (exit 1) is skipped and listed.
4. **After each job.** Cap `soak-out` at 4 GB (oldest clean-run folders go first, never a folder with
   `crash.json`), drop `end.png` from clean runs older than 3 nights, rotate the log at 50 MB (keeping 3). A run's
   `samples.ndjson` is thinned to every second light sample after 20 MB by `sampler.mjs`.
5. **Morning report** `soak-out/<night>/report.md` and `summary.json`.

Every minute the night rewrites `soak-out/heartbeat.json` (`state` running, finished, aborted or stopped, job, counts,
`endAt`). The watchdog restarts a running night whose heartbeat is older than 10 minutes. `soak-out/<night>/night.json`
holds everything the report needs (lanes, self-test, results, skipped, notes, build).

**Process hygiene.** Chrome is spawned detached in its own process group (`chrome.mjs`) and stopped by that group's
id: SIGTERM, then SIGKILL (`scripts/browserclose.mjs`). Nothing ever finds processes by name. `soak.mjs` handles SIGTERM and SIGINT by killing its own Chrome group before exiting, and the night escalates to SIGKILL on its child after 20 s, so a stop cannot orphan Chrome (only a SIGKILL of `soak.mjs` itself can).

## Rolling the latest main onto a box: `scripts/soak/ops/soak-update.sh`

Run before each night (systemd `ExecStartPre` on the Dell, `wrapper.sh` on the Mac), once per night. Steps:
`git checkout -- test/fixtures/startup-kb.json`; refuse a dirty tree or a present `.env.local`; `git fetch`,
`git checkout main`, `git pull --ff-only`; `npm ci`; move `dist` to `dist-prev`; `npm run build`;
`npm run build:ios -- --outDir dist-ios`; the stub-cloud build into `dist-stub`
(`VITE_SUPABASE_URL=http://127.0.0.1:8799/stub`, no real Supabase address anywhere); `soak-out/build.txt` gets the
commit. The script never fails the night: on any problem it writes `soak-out/update-failed` (reason, then
`fallback=dist-prev`), restores the old `build.txt`, and the night plays the old build with a **red** banner in the
report. No `git stash`. The stub server (`scripts/soak/stubcloud.mjs`) is not started for the whole night: an F8 job
gets `--stub-port` and `soak.mjs` starts it for that run. That port is not the 8799 that `dist-stub` is built to call
(see `docs/reviews/2026-12-10-soak-doc.md`).

When the repo goes private the HTTPS clone breaks: set up a bare repo per box
(`git push pniessen@<box>:soak/cat-game.git main`) and point `origin` at it.

## Installing the schedulers (the foreman does this, by hand, once per box)

HQ decides when the spare boxes soak (the owner's rule). This section is how a box is set to start a night on a
timer, not a promise that one runs every night.

**Dell** (Ubuntu, user `pniessen`, repo `~/soak/cat-game`, Node in `~/soak/node-*/bin`):

```
mkdir -p ~/.config/systemd/user
cp ~/soak/cat-game/scripts/soak/ops/linux/*.service ~/soak/cat-game/scripts/soak/ops/linux/*.timer ~/.config/systemd/user/
systemctl --user daemon-reload
systemctl --user enable --now whiskersoak.timer whiskersoak-watch.timer whiskersoak-power-off.timer whiskersoak-power-restore.timer
```

- `whiskersoak.service`: `Nice=15`, `MemoryMax=11G`, `RuntimeMaxSec=11h`, `Restart=on-failure`, `RestartSec=60`,
  both Wayland variables, `RestartPreventExitStatus=2` (a night that stopped on purpose is not restarted).
  `ExecStartPre` runs `linux/precheck.sh` (Wayland socket, renderD128 and renderD129 readable; writes
  `soak-out/preflight.json`, including `display`: `ok`, `display-asleep` or `unknown`; never fails) and `soak-update.sh`.
- `whiskersoak.timer` 21:30; `whiskersoak-watch.timer` every 5 minutes.
- Screen settings: `whiskersoak-power-off.timer` (21:25) runs `linux/power-off.sh`, which saves the original
  gsettings values to `~/soak/power-orig.txt` (space-separated lines `schema key value...`, the rest of the line is the value passed to `gsettings set`, e.g. `org.gnome.desktop.session idle-delay uint32 300`; only saved if no originals are there
  yet) and switches blanking, lock and suspend off. `whiskersoak-power-restore.timer` (08:00) restores them and
  appends a confirmation line to `~/soak/power-restored.txt`, which the morning report quotes (or says it could not
  confirm). A file with no parsable lines makes the restore say so instead of guessing.
- The logged-in Wayland session keeps the user manager alive. Lingering would need an admin, so it is not used.

**Intel MacBook** (user `pniessen`, repo `~/soak/cat-game`):

```
cp ~/soak/cat-game/scripts/soak/ops/mac/*.plist ~/Library/LaunchAgents/
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/org.whiskerwalk.soak.plist
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/org.whiskerwalk.soak.watch.plist
```

`org.whiskerwalk.soak.plist` starts `caffeinate -dims scripts/soak/ops/mac/wrapper.sh` at 21:30 (update, then the
night), `ExitTimeOut` 60; `org.whiskerwalk.soak.watch.plist` runs `scripts/soak/ops/watch.sh` every 5 minutes. This
replaces renewing `caffeinate` by hand. Before the first night, for
Safari do the one-time owner step (Safari > Develop > Allow Remote Automation, then `sudo safaridriver --enable`).

## Morning report

```
node scripts/soak/report.mjs [--out soak-out] [--night YYYY-MM-DD] [--compare older/summary.json]
```

Writes `soak-out/<night>/report.md` and `summary.json`:
`{build, box, lanes (renderer, minutes, runs, fallbacks, crashes, crashes seen only in this lane), browserMix, minutes,
runs, selfTest, fatal[], warn[], leaks[], perf[], harness[], skipped[], verdict, reasons[], replays[], baselines}`.
`--compare` adds new, fixed and still-present groups (fatal, warning, leak), perf deltas, and "baseline reset" when a
lane's renderer string changed. The foreman copies both boxes' `summary.json` into the git-ignored
`soak-reports/<date>/` and merges: `node scripts/soak/report.mjs --merge dell/summary.json mac/summary.json --dir soak-reports/<date>`.
The report is also written at the night's end; run it again in the morning to add the power-restore line.

**Verdict.** Green only if all of these hold:
- zero fatal groups (`expected-stuck` does not count); no leak flag; the self-test caught every plant;
- each required lane ran at least 120 minutes. Required: A and I on a Linux box, R and W on a Mac, but only those the box
  was given for the night (`pniessen-gigabyte` has no A; a Mac without Safari has no W). A lane lost to a fault (display
  asleep, no Wayland session, missing render node: `lostLanes` in `night.json`) is still required, and a night with none
  of these lanes is incomplete. Lanes C and V are never required. An old `night.json` with no `lanes` is asked for all;
- no `gl-fallback`, `gl-wrong-gpu`, `gl-renderer-*` or `display-asleep` left after the retry (harness problems never count as crashes);
- perf on the hardware lanes (A, I, V, R): the night's p95 per place and rung stays within 1.25x of the median of
  the last 3 green nights **and** within 4 ms of it, in at least 2 of 3 runs; the software lane only at 1.5x;
- the update did not fail (a failed update is shown in red and the build is not the latest main).

New console-error groups only make it "green with warnings". Other states: **red** (a failure above or a blind
detector), **incomplete** (not enough lane minutes, a GL problem left over, aborted for disk, or the boxes played
different builds). Perf baselines live in `soak-out/baselines.json`, key `box|lane|gl.renderer|place|rung|throttle|profile`,
updated after green nights only; a changed renderer string starts a new baseline instead of judging against an old
GPU.

## The place list and never-soaked worlds

`scripts/soak/places.mjs` builds `ALL_PLACES` from the game's own region tables (`src/regions.js`, read with the
browser's flag defaults), so a world that is on for everyone is in the soak without anyone adding it. Left out, with
the reason in `NOT_WALKABLE`: `skyreach` (dev switch `?skyreach=1`); a world whose flag is off (the Scottish Highlands)
drops out by itself and returns when it is on. `NEW_WORLDS` is every place that is not in `SOAKED_BEFORE` (the first 28).
`test/soakplaces.test.js` pins the list against the region tables.

The night plan puts `NEW_WORLDS` first, one S run (about 4 minutes) each, dealt over the non-mirror lanes, so a box
with one lane does them all in one night. `--no-new-first` turns that off; `--places a,b` is unchanged.

Proof that the seeded save opens each place: `node scripts/soak/placecheck.mjs [--places a,b] [--jobs 4] [--minutes 2] [--seed 11] [--chrome PATH]`
runs a short run per place and prints a table (stands in the place, moves, no error, no crash). Software GL boots in
about 33 s, so use 2 minutes and at most 5 jobs at once.

## One run by hand

```
node scripts/soak.mjs --seed 7 --place reef --cat tabby --minutes 5 --gpu software
```

macOS defaults to `--gpu mac`, Linux to `software`. See the usage line printed by a bad argument for the flags
(`--profile`, `--rung`, `--audio`, `--plant`, `--cycle`, `--angle vulkan`, `--touch`, `--hidden-tab`, `--couch`,
`--throttle`, `--size`, `--quality`, `--eval-timeout`, `--self-test`). `--dist DIR` (the build to play; default `dist`, or
`ios/web` with `--build ios`) is parsed in `scripts/soak/args.mjs` but is not in that usage line. A crash's `replay` line repeats it
with the same seed; what the game does with the inputs still depends on timing, so a crash may need a few tries.
Night jobs pass `--dist dist|dist-ios|dist-stub`, `--browser` and `--faults`. The night reads `soak.mjs`'s usage text
and leaves out a flag it does not list, which today is `--places`.

## Limits

- No positions are exposed except through the `?soak=1` seam; the bot hill-climbs on the objective distance and can circle.
- Hidden-tab is simulated in the page; it is not a real OS background. SwiftShader frame times say nothing about
  an iPad; only ratios against the lane's own baseline are judged.
- The WX 4100 has 4 GB of its own video memory, an iPad shares one pool: lane I keeps half the memory-growth runs for that reason.
- `soak.mjs` has no `--places`, so a job's place list is not followed (the night's own `--places` only narrows the pool the jobs are drawn from). Faults need Chrome: a Safari run takes none.

## Emulated memory kill (`--rss-limit`, `--mem-cap`)

- `--rss-limit MB` (default 1200 for `--profile ipad7`, off elsewhere; 0 = off) measures the **page's renderer
  process only**: the largest `--type=renderer` process of Chrome's group (extension renderers ignored; on macOS that
  is "Google Chrome Helper (Renderer)"). That is what iOS judges: the web-content process. 1200 MB is a stand-in for
  the iPad 7th gen (A10, 3 GB) limit. A whole-group sum was wrong: a headed desktop Chrome uses about 2 GB across
  browser, GPU and utility processes before the game starts (found 2026-11-28 on the Dell, where it killed every
  iPad-profile page at 20 s).
- The GPU process RSS is reported as its own figure and never compared with the limit. `run.json` has
  `rssPeakMB` (renderer peak), `gpuRssPeakMB`, `rssLimitMB` and `rssMeasures`.
- Over the limit the watcher kills that renderer by PID, opens a new tab on the same profile, closes the dead tab
  and checks the walk is picked up ("Welcome back"). This is an injected fault, not a game crash: `oom-emulated`
  is an **info** event in `run.json` (`info[]`: "emulated memory kill at X MB, the walk was resumed: yes/no"). It
  never makes a run warn or fail. If the walk is not picked up the run fails with the fatal `resume-failed`.
- `--mem-cap` (Linux, systemd-run `MemoryMax`) caps the whole browser, not the page. It is opt-in (no default); on
  `--profile ipad7` a value below 3.5G is raised to 3.5G so the browser is not killed at launch.

## Self-test plants that need a GL lane

- `--plant fallback` (needs `--gpu intel|amd`): Chrome is launched **headless** with the SwiftShader flags (no Wayland, no
  render node) while the lane stays intel/amd, so the GL identity check reports `gl-fallback` within 30 s. It used to
  launch headed Chrome on Wayland with SwiftShader, which never presents a frame, so the run ended as
  `display-asleep` and the plant counted as missed ("detector blind").
- `--plant wronggpu` (needs `--gpu amd`): stays headed on Wayland with the Intel render node, so the lane check reports
  `gl-wrong-gpu`.

## Stuck notice, minimum loss gap, frozen frames (fix 4)

- F3 never injects two context losses within 90 s (`MIN_LOSS_GAP_MS`; the schedule swaps a too-close F3 for another fault, and the runner skips it too). The game's designed stuck notice (a second loss inside 60 s) therefore only comes from `--plant stuck`, which is in the self-test.
- If the notice does show, the driver ends that fault episode like a player: it clicks "Start again", and if the walk is not drawing again within 45 s it opens a fresh tab (same seed and place). The run goes on and records an info event `expected-stuck-recovered`; if neither works the run ends as `harness` (`frames-frozen`).
- Frames that do not advance for 120 s outside a planned fault, recovery or reload end the run as `harness` / `frames-frozen`, so a dead page no longer idles for hours.
- Code: `scripts/soak/stuck.mjs`, tests `test/soakstuck.test.js`.
