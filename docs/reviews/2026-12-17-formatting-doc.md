# Review: docs/formatting.md against the format script and CI (2026-12-17)

Checked against `scripts/format-changed.mjs` (FC), `.prettierrc.json` (RC), `.prettierignore` (PI), `package.json` (PJ) and
`.github/workflows/` (WF). Doc line numbers are from before the edit.

| Doc line | Statement | Verdict | Settled by |
|---|---|---|---|
| 3 | Prettier enforced only on touched files | matches | FC:1-2, 62-79 |
| 5 | `format:check` lists changed `.js/.mjs/.json/.css/.md/.yml` files and exits 1 | matches (but see the ignore finding) | FC:9, 100-104; PJ:39 |
| 6 | `format` rewrites them | matches | FC:95-98; PJ:38 |
| 7-8 | `git diff --diff-filter=ACMR` against the merge-base with `origin/main`, plus untracked files | matches | FC:25, 54-55, 57-59 |
| 7-8 | override with `--base <ref>` | matches; `--base=<ref>` also works (now stated) | FC:29-30 |
| 7-8 | a missing ref falls back to `HEAD~1` | matches (it also prints a message) | FC:44-47 |
| 9-12 | single quotes, semicolons, 2 spaces, printWidth 160, trailing commas | **matches RC** (`singleQuote`, `semi`, `tabWidth` 2, `printWidth` 160, `trailingComma: all`); RC also sets arrowParens always, bracketSpacing, LF | RC |
| 10-11 | Prettier expands one-line try/catch and short functions; about one file in five conforms | not in the scripts; not checked | n/a |
| 13-14 | CI needs `fetch-depth: 0`, uses `--base origin/${{ github.base_ref }}` / `github.event.before` | **wrong**: no workflow runs the format script at all | WF (grep for `format` finds nothing) |

## Edits to docs/formatting.md

- CI bullet: says plainly that no workflow runs `format:check`, so it is a manual pre-push check, not one of the CLAUDE.md gates. The
  `fetch-depth` and `--base` advice stays as conditional advice for a future workflow; the push-to-main `event.before` advice is dropped.
- Added the script names behind the two npm commands, and `--base=<ref>`.
- Added the ignore list (PI): `docs/` and nearly all `.json` are ignored, so the gate really covers `.js/.mjs/.css/.yml` and `.md` outside `docs/`.
- Noted the stderr message on fallback.

## Findings (not edited)

1. The format check is not a CI gate; whether it should be is the owner's call.
2. `.prettierignore` ignores `docs/`, so this doc and this review are never checked by the script.
3. Unverifiable from the repo: "about one file in five already conforms".
