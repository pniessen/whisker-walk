# Play and speed reports (central logs for every product)

The owner's decision of 2026-12-06: every product sends its crash, speed and play reports to the one Supabase project, so
Engineering and R&D can compare products and see where children struggle. This page is the contract: what each product
sends, field by field, when, the limits, and the queries to read it. `docs/reports.md` covers the older read-side script.

- **One switch.** Settings, "Send play and speed reports" (`crashUpload` in `src/settings.js`). It covers everything on this
  page: crash reports, speed, walk summaries, counts and R&D steps. **On by default in every build** (three players in
  development). Off: nothing is sent, not even the session row, and `src/telemetry.js` and `src/perfupload.js` do not load
  (`src/crashlog.js` always loads, to keep the crash log on the device). Play and walk events from while it is off are
  dropped, and the stored last-session record (with any unfinished walk) is removed, so turning it on again does not send
  them. It is in the home
  screen's Settings on every product (web, iPhone/iPad app, Board, family build) and also in the Board's own system menu
  (`src/board/menu.js`, "Send play and speed reports: On/Off").
- **Never collected:** names (cat or person), saves, save or cat codes, room codes, friend codes, device or player ids,
  per-install tokens, anything typed, IP addresses (the game sends none; Supabase's own request logs see one, see
  `docs/PRIVACY.md`). Rows carry content ids (place, job, step, sheet, button) and numbers only.
- **Two tables, insert only.** `crash_reports` and `perf_reports`. The public key can add rows and read nothing. Schema:
  `supabase/migrations/0007`, `0008`, `0011_telemetry_v16.sql` and `0012_report_retention_v17.sql`.

## Products

| `product` | Build | Sender | Notes |
| --- | --- | --- | --- |
| `web` | `npm run build` (GitHub Pages), and any other mode | `src/logsend.js` | |
| `ios-app` | `npm run build:ios` (the iPhone/iPad app's web view) | `src/logsend.js` | `app` is true; `device` is the model id (`iPad7,11`) from the app's bridge |
| `board` | `npm run build:board` and `build:board-family` | `src/logsend.js` | The Board's family build counts as `board` (the hardware is what matters for speed) |
| `family` | `npm run build:family` | `src/logsend.js` | Cloud-less build: no cloud client, a **logs-only** `connect-src` (`docs/csp.md`) |
| `swift` | the native Swift app (`../whisker-walk-native`) | its own code | See "For the Swift app" below |

The tag comes from the build mode (`productOf` in `src/logsend.js`). Rows from builds older than this change read `web`.

## How a row leaves the device

`src/logsend.js` `postReport(table, rows)`: one `fetch` POST to `https://<project>/rest/v1/<table>` with the public key
(`apikey` and `Authorization: Bearer`), `Prefer: return=minimal`, `keepalive: true`, `credentials: 'omit'`. A single row
or a batch of up to 20 rows (one JSON array). Only `crash_reports` and `perf_reports`. Offline (`navigator.onLine` false),
no keys, or the switch off: no request. A failed request is dropped: **no retry, ever**.

The report code is lazy: `src/telemetry.js`, `src/logsend.js`, `src/crashlog.js`, `src/perfupload.js` are their own
chunks. Start-up carries only the tap in `src/diagnostics.js` (a 60-entry line of events waiting for the chunk, emptied when the switch is turned off) and the
loader in `src/boot/devicelogs.js`.

## The rows, field by field

### `crash_reports` (src/crashlog.js; unchanged except `product`)

One row per **new** failure (same kind, message, file and line = same `id`), at most 5 per session.
The `id` is the table's primary key and holds no build or product, so a failure with an `id` already in the table is
refused: a row is the first report of it, not every device's.

| Column | What |
| --- | --- |
| `id` | 14 hex: a hash of kind, message, file, line |
| `kind` | `frame`, `error`, `rejection`, `gl`, `save`, `room`, `cloud`, ... (the diagnostics kind) |
| `message` | at most 140 characters; quotes, links, code-like words, emails, ids and long numbers removed on the device |
| `file`, `line` | the script file name (never a path or query) and line |
| `place` | the place id, or `home` |
| `build` | the build stamp with the spaces, the dot separator and `+` taken out (`abc12342026-12-06`; not the form `perf_reports` uses) |
| `tier` | device class / quality tier, e.g. `tablet/high` |
| `couch`, `room` | two-player couch mode on; in an online room (true/false) |
| `crumbs` | up to 8 step names before the failure (`walk:woods`, `card:story`, `load:reef`) |
| `count` | repeats folded into the row |
| `product` | see Products |

### `perf_reports`: shared columns

Every `perf_reports` row has the same columns. A column that does not apply is empty (`''`, `null` or `false`).

| Column | What |
| --- | --- |
| `kind` | `summary`, `rung` (older), `session`, `walk`, `warn`, `use`, `step` |
| `product` | see Products |
| `build` | the build stamp as one word: `abc1234.2026-12-06` (`+` after the sha when built from a changed tree) |
| `device` | the app's model id (`iPad7,11`), empty on the web |
| `memory_gb` | device memory: the app's figure, else the browser's rough `deviceMemory` |
| `app` | true in the iPhone/iPad app |
| `place` | the place id of the walk the row belongs to (empty at home) |
| `rung`, `tier` | graphics rung (0-7) and tier word (`high`, `low`, ...) at the walk's end (at the moment the page was hidden, for a `cut` walk) |
| `median_ms`, `p95_ms`, `slow_share` | frame gap median and 95th percentile (ms), share of frames over 40 ms |
| `thermal`, `low_power` | the app's heat state (`nominal`...`critical`) and Low Power Mode |
| `first_frame_s` | seconds to the first paint (session rows) |
| `detail` | a flat JSON object, per kind below. Keys: lower case, digits, `_ : . -`, at most 40 characters. Values: numbers, true/false, or lower-case ids (no spaces, no capitals), at most 40 characters. At most 40 keys, 1 kB. The table refuses anything else. The web build stops at 560 characters of JSON and leaves out the rest. |
| `time`, `first_walk_s`, `token` | used by the older `summary`/`rung` rows only. `token` is now always empty (no ids) |
| `draws`, `triangles` | median draw calls and triangles; for `walk` rows these are the median of one sample a second over the walk (also in `detail` as `draws_med`, `tris_med`), **read through the frame-gap tally, which stops at 101**: a value is the true figure plus about 0.5, and anything of 100 or more reads 101, so triangles read 101 on any real scene (finding 1 of `docs/reviews/2026-12-17-telemetry-doc.md`; trust draws only below 100). For older `summary` rows from the daily log, see `docs/reports.md` |

### `session`: one per start of the game

Sent when the report chunk loads (just after start-up, or with the first event after the switch is turned on).

| `detail` key | What |
| --- | --- |
| `prev` | how the **previous** session on this device ended: `clean` (the page or app was put away), `crash` (a `frame`, `error` or `gl` failure happened), `cut` (it stopped while open: killed, crashed hard, out of memory), `none` (no record on this device: first start, or the switch was off, which removes it) |
| `startup_ms` | milliseconds to the first contentful paint |
| `ready_ms` | milliseconds until the game's start-up code had run (the home screen can be used) |
| `cores`, `dpr`, `touch` | processor count, device pixel ratio, touch screen (true/false) |
| `vw`, `vh` | viewport size in CSS pixels, rounded to 10 |
| `heap_mb` | script memory in use, where the browser tells (Chrome) |
| `session_secs` | length of the **previous** session in seconds (or null if no history) |
| `sessions_today` | count of sessions started today (1, 2, 3, ...) |

Column `tier` holds the device class (`phone`, `tablet`, `laptop`, `tv`, `desktop`).

### `walk`: one per walk

Sent when the walk ends (with that walk's `use`, `warn` and `step` rows in the same request). A walk the page was closed in
is kept on the device when the page is hidden and sent at the next start with `end: cut`, unless the switch is turned
off first (then it is removed).

| `detail` key | What |
| --- | --- |
| `end` | `home` (ended normally), `other` (the walk went away without the normal end, e.g. a room closed), `cut` (never ended: see above) |
| `secs` | length of the walk in seconds |
| `load_ms` | from the tap on Start (or the gate) to the walk's first frame: the place's loading time |
| `fps_min` | the slowest one-second stretch of the walk, frames per second (left out for a walk shorter than a second of frames) |
| `fps_med`, `fps_low` | 1000 / median frame gap, 1000 / p95 frame gap |
| `p99_ms` | 99th percentile frame gap in ms (tail latency) |
| `hitches_pm` | frames over 100 ms (and under one second: a longer gap is a hidden page, not counted) per minute of walk |
| `frames` | frames measured |
| `errors` | `frame`/`error`/`gl` failures during the walk |
| `rung_from`, `rung_changes` | the graphics rung at the start, and how often it changed |
| `rung_min`, `rung_max` | lowest and highest graphics rung seen during the walk |
| `rung_secs_0` ... `rung_secs_7` | seconds spent at each graphics rung (only included if > 0) |
| `since_boot_s` | first walk of a session only: seconds from start-up to the walk's first frame |
| `geo`, `tex`, `progs`, `heap_mb` | the renderer's geometry, texture and shader counts at the end; script memory where known |
| `draws_med`, `draws_max` | median and highest draw calls, sampled once a second during the walk. Capped: see the `draws` column note (anything of 100 or more reads 101) |
| `tris_med`, `tris_max` | median and highest triangles, sampled once a second during the walk. Capped the same way, so they read 101 on any real scene |
| `px_w`, `px_h` | drawing buffer width and height in pixels at the walk's end |
| `scale` | render scale (pixel ratio) actually used, two decimals |

### `warn`: counted problems that are not crashes

Counts since the last report (sent at each walk's end and when the page is hidden, at most 8 a session).

| `detail` key | Counted when |
| --- | --- |
| `note:<kind>` | any failure noted in the diagnostics record, by kind (`note:save`, `note:area`, `note:cloud`, `note:job`, `note:frame`, ...) |
| `save-retry` | a cloud save found another device had saved first and tried again |
| `sound-missing`, `sound-failed` | a recorded sound file was not there, or could not be fetched or decoded (the synth voice plays instead) |
| `picture-failed` | a place picture failed to load (it is hidden) |
| `load-fail` | a place's loading time exceeded 15 seconds |

### `use`: counted uses

Same timing and limit as `warn`.

| `detail` key | Counted when |
| --- | --- |
| `place:<id>` | a walk starts in that place |
| `sheet:<id>` | a home sheet or menu is opened (`menu`, `places`, `together`, `journal`, `settings`, `grownups`, ...; the same ids as the save's own usage counts, `src/usage.js`) |
| `btn:<name>` | a walk button on the touch screen or its pad equivalent (`btn:pause`, `btn:meow`, `btn:pounce`, ...). Keyboard keys are not counted; `btn:pause` also counts when the game pauses itself |
| `gate:<id>`, `ride:<id>`, `card:<id>` | a gate crossed, a fair ride taken, a story or find card shown |

### `step`: one row per R&D event

Batched (with the walk row, or 10 at a time, or when the page is hidden), at most 40 a session. `place` is the walk's place.
`secs` is given by the game where it measures it, else the time since the previous event of the same `what` and `id`
(or since the walk began).

| `what` | Sent when | Other `detail` keys |
| --- | --- | --- |
| `job-step` | a place job's step ends, however it ends | `id` (job id), `step` (index), `out` (`done` or `left`), `secs` (time on the step), `help` (highest help-ladder rung reached, `src/jobs/ladder.js`: 0 none, 1 and 2 nudges, 3 the player asked), `retries` |
| `job` | a job ends | `id`, `out` (`done`, `left`), `steps` (its length) or `step` (where it was left). Every started job ends as one `job` row, so `job` rows count starts (except a job still open when the page is closed, or past the session limit) |
| `story` | a place story moves on, tells a part, is finished, or the walk ends with it unfinished | `id` (the place), `step`, `part` (a bit), `out` (`step`, `part`, `done`, `left`) |
| `first-walk` | the guided first walk reaches a step, or is skipped | `step` (1 walk, 2 hello, 3 fish, 4 follow, 5 pounce, 6 finish, 7 home, 8 free), `out: skipped` |
| `clan-pick` | the clan moment is shown, a clan is picked from it or from the pill, or "Not yet" is tapped | `at` (`shown`, `card`, `pill`, `not-yet`), `id` (the clan) |
| `trial` | a skill-trial attempt ends | `id` (course), `out` (`pass`, `time`, `ground`, `hazard`), `secs` |

Not yet sent (the hooks come with their features): the pick card's "help choosing" questions and the sniff path (PR #251).
To add one: `track('clan-pick', { at: 'question' })` from `src/diagnostics.js`. A new `what` must be added to
`STEP_KINDS` in `src/telemetry.js`; a new field to `STEP_FIELDS`.

## Limits

| | Game (per session) | Server (per visitor, `ww_report_gate`, the v10 counters) |
| --- | --- | --- |
| `crash_reports` | 5 | 20 an hour, 100 a day (world: 2,000 / 20,000) |
| `perf_reports` | 80 in all: 1 session, 24 walk, 40 step, 8 warn, 8 use; plus the older 1 summary a day and 10 rung | 200 an hour, 1,000 a day (world: 20,000 / 200,000) |

A row over the server limit is dropped silently (the request still succeeds), so the game never turns it into retries. A
visitor the server cannot tell apart (no `cf-connecting-ip`) shares the `unknown` numbers in `ww_limits`. Change a number
with an `update public.ww_limits ...`; no function to re-create.

Rows older than 180 days are deleted by the same gate, on about 1 insert in 200 (`0012_report_retention_v17.sql`).

## Inputs: which team asks what

| Team | Question | Rows | Query |
| --- | --- | --- | --- |
| Engineering | How smooth is each place on each product? | `walk` | Q1 |
| Engineering | How often does a session crash or get cut short, per build? | `session` (`prev`), `crash_reports` | Q2, Q3 |
| Engineering | Which places load slowest, where? | `walk` (`load_ms`) | Q4 |
| Engineering | How long does start-up take per product and device? | `session` | Q5 |
| Engineering | Which non-crash problems are growing? | `warn` | Q6 |
| Engineering | Are phones running hot, and does the rung drop? | `walk` (`thermal`, `rung_changes`) | Q1, Q4 (add the columns) |
| R&D | Which job steps lose children, and how much help do they need? | `step` `job-step`, `job` | Q7 |
| R&D | Where does the first walk stall, or get skipped? | `step` `first-walk` | Q8 |
| R&D | How do children pick a clan (card, pill, not yet)? | `step` `clan-pick` | Q9 |
| R&D | Which places are walked, and for how long? | `walk`, `use` (`place:`) | Q10 |
| R&D | Which menus, sheets and buttons get used? | `use` | Q11 |
| R&D | Are trials too hard? | `step` `trial` | Q12 |
| R&D | Do children finish place stories? | `step` `story` | Q13 |

## Queries

Read-only. Run in the Supabase SQL editor (the service role reads; the public key cannot). Change the interval as needed.

```sql
-- Q1. Frame speed by place and product (last 30 days).
select product, place, count(*) as walks,
       percentile_cont(0.5) within group (order by (detail->>'fps_med')::numeric) as fps_median,
       percentile_cont(0.5) within group (order by (detail->>'fps_low')::numeric) as fps_low_median,
       percentile_cont(0.1) within group (order by (detail->>'fps_min')::numeric) as fps_min_p10,
       round(avg(slow_share)::numeric, 3) as slow_share
  from public.perf_reports
 where kind = 'walk' and created_at > now() - interval '30 days' and detail ? 'fps_med'
 group by product, place
 order by product, fps_median;

-- Q2. Crash-free sessions by product and build. `prev` describes the session BEFORE this row, which usually ran the
--     same build; the first start after an update reports on the old build.
select product, build,
       count(*) filter (where detail->>'prev' in ('clean', 'crash', 'cut')) as sessions_ended,
       round(100.0 * count(*) filter (where detail->>'prev' = 'clean')
             / nullif(count(*) filter (where detail->>'prev' in ('clean', 'crash', 'cut')), 0), 1) as crash_free_pct,
       count(*) filter (where detail->>'prev' = 'crash') as crashed,
       count(*) filter (where detail->>'prev' = 'cut') as cut_short
  from public.perf_reports
 where kind = 'session' and created_at > now() - interval '30 days'
 group by product, build
 order by max(created_at) desc;

-- Q3. Crashes by build and product.
select product, build, count(*) as signatures, sum(count) as failures,
       min(created_at) as first_seen, max(created_at) as last_seen
  from public.crash_reports
 where created_at > now() - interval '30 days'
 group by product, build
 order by last_seen desc;

-- Q4. Slowest place loads.
select product, place, count(*) as walks,
       percentile_cont(0.5) within group (order by (detail->>'load_ms')::numeric) as load_ms_median,
       percentile_cont(0.9) within group (order by (detail->>'load_ms')::numeric) as load_ms_p90,
       max((detail->>'load_ms')::numeric) as load_ms_max
  from public.perf_reports
 where kind = 'walk' and detail ? 'load_ms' and created_at > now() - interval '30 days'
 group by product, place
 order by load_ms_p90 desc
 limit 20;

-- Q5. Start-up time by product and device.
select product, nullif(device, '') as device, tier as device_class, count(*) as sessions,
       percentile_cont(0.5) within group (order by (detail->>'startup_ms')::numeric) as first_paint_ms,
       percentile_cont(0.5) within group (order by (detail->>'ready_ms')::numeric) as ready_ms
  from public.perf_reports
 where kind = 'session' and created_at > now() - interval '30 days'
 group by 1, 2, 3
 order by ready_ms desc;

-- Q6. Problems that are not crashes, by product, per week.
select product, date_trunc('week', created_at) as week, e.key as problem, sum(e.value::int) as times
  from public.perf_reports, jsonb_each_text(detail) as e
 where kind = 'warn' and created_at > now() - interval '60 days'
 group by 1, 2, 3
 order by week desc, times desc;

-- Q7. Job step funnel: finished vs left, time on the step, how far the help ladder went.
select detail->>'id' as job, (detail->>'step')::int as step,
       count(*) filter (where detail->>'out' = 'done') as finished,
       count(*) filter (where detail->>'out' <> 'done') as left_here,
       percentile_cont(0.5) within group (order by (detail->>'secs')::numeric) as median_secs,
       count(*) filter (where (detail->>'help')::int >= 1) as needed_a_nudge,
       count(*) filter (where (detail->>'help')::int = 3) as asked_for_help,
       round(avg((detail->>'retries')::numeric), 2) as avg_retries
  from public.perf_reports
 where kind = 'step' and detail->>'what' = 'job-step'
 group by 1, 2
 order by 1, 2;
--     Jobs started and finished: every started job ends as one 'job' row.
select detail->>'id' as job, count(*) as started,
       count(*) filter (where detail->>'out' = 'done') as finished
  from public.perf_reports where kind = 'step' and detail->>'what' = 'job'
 group by 1 order by started desc;

-- Q8. The first walk: how many reach each step, and the time it took to get there.
select (detail->>'step')::int as step, coalesce(detail->>'out', 'reached') as how, count(*) as children,
       percentile_cont(0.5) within group (order by (detail->>'secs')::numeric) as median_secs
  from public.perf_reports
 where kind = 'step' and detail->>'what' = 'first-walk'
 group by 1, 2
 order by 1, 2;

-- Q9. The clan pick path.
select detail->>'at' as moment, detail->>'id' as clan, count(*) as times,
       percentile_cont(0.5) within group (order by (detail->>'secs')::numeric) as median_secs_since_last
  from public.perf_reports
 where kind = 'step' and detail->>'what' = 'clan-pick'
 group by 1, 2
 order by 1, times desc;

-- Q10. Places walked, and for how long.
select place, product, count(*) as walks,
       percentile_cont(0.5) within group (order by (detail->>'secs')::numeric) as median_secs,
       count(*) filter (where detail->>'end' = 'home') as ended_normally
  from public.perf_reports
 where kind = 'walk' and created_at > now() - interval '30 days'
 group by 1, 2
 order by walks desc;

-- Q11. Menus, sheets and buttons used.
select split_part(e.key, ':', 1) as what, split_part(e.key, ':', 2) as which, sum(e.value::int) as times
  from public.perf_reports, jsonb_each_text(detail) as e
 where kind = 'use' and created_at > now() - interval '30 days'
 group by 1, 2
 order by 1, times desc;

-- Q12. Trials: attempts, passes and why the others failed.
select detail->>'id' as course, count(*) as attempts,
       count(*) filter (where detail->>'out' = 'pass') as passes,
       count(*) filter (where detail->>'out' = 'time') as out_of_time,
       count(*) filter (where detail->>'out' = 'ground') as fell,
       count(*) filter (where detail->>'out' = 'hazard') as hit_hazard,
       percentile_cont(0.5) within group (order by (detail->>'secs')::numeric) as median_secs
  from public.perf_reports
 where kind = 'step' and detail->>'what' = 'trial'
 group by 1;

-- Q13. Place stories: how far children get, and where they leave.
select detail->>'id' as story, detail->>'out' as event, (detail->>'step')::int as step, count(*) as times,
       percentile_cont(0.5) within group (order by (detail->>'secs')::numeric) as median_secs
  from public.perf_reports
 where kind = 'step' and detail->>'what' = 'story'
 group by 1, 2, 3
 order by 1, 3, 2;

-- Q14. Rows per product and kind per day (is every product reporting?).
select date_trunc('day', created_at) as day, product, kind, count(*)
  from public.perf_reports
 where created_at > now() - interval '14 days'
 group by 1, 2, 3
 order by 1 desc, 2, 3;
```

## For the Swift app

The native app (`../whisker-walk-native`) inserts into the same two tables, so its rows land in the same queries. It needs
nothing new on the server.

**Transport.** `POST https://<project>.supabase.co/rest/v1/perf_reports` (or `/crash_reports`), headers
`apikey: <anon key>`, `Authorization: Bearer <anon key>`, `Content-Type: application/json`, `Prefer: return=minimal`.
Body: one JSON object, or an array of up to 20 with **identical keys**. Expect `201`; treat anything else as "dropped"
and never retry. Send nothing while the app's "Send play and speed reports" setting is off (it must exist, default on).

**Every `perf_reports` row**, all keys present:

```json
{
  "kind": "walk",
  "product": "swift",
  "build": "1.0.3.2026-12-20",
  "device": "iPhone17,1",
  "memory_gb": 8,
  "app": true,
  "place": "woods",
  "rung": null,
  "tier": "",
  "median_ms": 16.6,
  "p95_ms": 18.2,
  "slow_share": 0.004,
  "thermal": "nominal",
  "low_power": false,
  "first_frame_s": null,
  "detail": { "end": "home", "secs": 412, "load_ms": 1830, "fps_min": 52.1, "fps_med": 60.2, "fps_low": 54.9, "frames": 24500, "errors": 0 }
}
```

Rules the server enforces (a row that breaks one is refused):

- `kind` one of `session`, `walk`, `warn`, `use`, `step` (leave `summary` and `rung` to the web build).
- `build` at most 40 characters (send `^[A-Za-z0-9._+-]{1,40}$`); `device` `^[A-Za-z0-9,_-]{0,32}$` (the `utsname` machine id);
  `place` at most 24 characters (use the web game's place ids); `tier` at most 16; `rung` 0-7 or null; `median_ms`/`p95_ms` 0-1000;
  `slow_share` 0-1; `thermal` one of `nominal`, `fair`, `serious`, `critical` (`ProcessInfo.thermalState`);
  `memory_gb` 0.1-4095 or null; `first_frame_s` 0-3600 or null.
- `detail`: a flat object, at most 40 keys and 1 kB. Keys `^[a-z0-9_:.-]{1,40}$`. Values: a number, `true`/`false`, or a
  string `^[a-z0-9][a-z0-9._:-]{0,39}$`. No nulls (leave the key out), no arrays, no nested objects, no capitals, no spaces.

Per kind, use the same `detail` keys as the web build (tables above):

- `session` once per launch: `prev` (`clean` when the last launch went to the background normally, `crash`, `cut`,
  `none`), `startup_ms` (process start to first frame), `ready_ms` (to the first interactive screen), `cores`, `dpr`
  (`UIScreen.scale`), `vw`/`vh` (points, rounded to 10), `touch: true`. `tier` = `phone` or `tablet`.
- `walk` once per walk: `end`, `secs`, `load_ms`, `fps_min`, `fps_med`, `fps_low`, `frames`, `errors`, and memory if
  known as `heap_mb` (the app's footprint, `phys_footprint`, in MB).
- `warn` and `use`: counts since the last report, keys as above (`note:<kind>`, `sheet:<id>`, `btn:<name>`, `place:<id>`).
- `step`: `what` plus the keys in the step table (`job-step`, `job`, `story`, `first-walk`, `clan-pick`, `trial`).

**Crash rows** (`crash_reports`): `id` (8-16 lower-case hex: a hash of kind, message, file, line), `kind` (1-16 chars),
`message` (at most 160, with names, quoted text, codes and numbers removed), `file` (at most 60), `line`, `place`, `build`
(at most 24), `tier` (at most 24), `couch`, `room`, `crumbs` (array of at most 8 short step names, 400 bytes),
`count`, `product: "swift"`. The same `id` twice is refused (that is fine: it is already there).

**Limits.** Keep to the web build's numbers: at most 5 crash rows and 80 report rows per launch, and batch counts and
steps with the walk row. The server drops anything over 200 rows an hour per visitor.
