# Review: docs/telemetry.md after the 2026-12-12 extras

2026-12-17. Read from files only (`src/telemetry.js`, `src/perflogcore.js`, `supabase/migrations/0008`, `0011`, `0012`): nothing
was queried or changed on Supabase. Checked: the "Telemetry extras" and "Perf numbers on every walk row" commits against the
rows-by-field tables and the Limits.

## Findings

| # | Doc says | Code says | Severity | Fix |
|---|---|---|---|---|
| 1 | `draws`, `triangles`, `draws_med/max`, `tris_med/max` are medians and highest "per frame" | They are one sample a second (taken with the rung check, src/telemetry.js:390-402) and go through `createGapTally`, which has 101 bins (src/perflogcore.js:14, :27-37): the answer is the value plus 0.5, and anything of 100 or more reads 101. Triangles (thousands) therefore always read 101, and busy scenes' draw calls too. The numbers cannot be used as they stand | **Medium** (the 12-12 columns look real but are not) | Doc corrected, with the cap stated. **Code fix, not made here:** use a plain sorted-sample median and max for these two |
| 2 | `hitches_pm`: frames over 100 ms | A gap over 1 s is a paused page and is not counted (src/telemetry.js:388) | Low | Doc corrected |
| 3 | `fps_min` always present | `null` (key left out) until a full second of frames has passed (:143) | Low | Doc corrected |
| 4 | `rung`, `tier` at the walk's end | For a `cut` walk, read when the page was hidden (`hidden()`, :419) | Low | Doc corrected |

## Checked, nothing found

- Every `walk` `detail` key the code emits (`end`, `secs`, `load_ms`, `fps_min`, `fps_med`, `fps_low`, `p99_ms`, `hitches_pm`,
  `frames`, `errors`, `rung_from`, `rung_changes`, `rung_min`, `rung_max`, `rung_secs_0`..`7` when above 0, `since_boot_s`,
  `geo`, `tex`, `progs`, `heap_mb`, `draws_*`, `tris_*`, `px_w`, `px_h`, `scale`) is in the doc, and no documented key is gone.
- `session` keys, `warn` keys (`note:`, `save-retry`, `sound-missing`, `sound-failed`, `picture-failed`, `load-fail`), `use`
  prefixes (callers are `place:`, `sheet:`, `btn:`, `gate:`, `ride:`, `card:`) and the six step kinds with `STEP_FIELDS` match.
- Columns built by `reportRow` match the doc table, including `draws` and `triangles`.
- Limits: 40 keys, 1 kB (`pg_column_size <= 1024`), keys 40 characters, values a number, `true`/`false` or an id of 40, all in
  migration 0011; the web build's 560-character cap is `DETAIL_MAX_TEXT`; 80 rows (1/24/40/8/8) are `LIMITS`; server 200 an
  hour / 1,000 a day and the 180-day clean-up match 0011 and 0012. The Swift rules match the column checks in 0008.
- `load_ms` text (Start tap or gate to the first frame; `load-fail` over 15 s) matches `startWalk`.

No code, baseline or test changed.
