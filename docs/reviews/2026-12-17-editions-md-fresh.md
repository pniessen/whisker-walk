# Review: is docs/editions.md in step with features/editions.json?

Review only: no code changed. Read at `origin/main` `0843f0e09` (2026-12-17).

## How it was checked

- Ran `npm run editions -- --md` (the generator named on line 1 of the file). `git diff` afterwards: **empty**. The file
  was **not stale** (0 lines differ); it is byte for byte the generator's output for 120 entries.
- Both files were last changed by the same commit (`58b6ed8ba`, 2026-12-17), so the date gap in the brief was only the
  day of the earlier commit (`ac5e998f5`, 2026-12-16), which had regenerated it already.
- The one hand-written-looking line, `Status: on | off | flag | na | differs | missing`, comes from `scripts/editionslib.mjs:105`
  (the generator), and matches `STATUSES` at `scripts/editionslib.mjs:16`. Nothing in the file is edited by hand.

## Result

Nothing to regenerate. No code change needed.
