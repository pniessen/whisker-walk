# Formatting

Prettier (`.prettierrc.json`, `.prettierignore`) is enforced only on files a change touches, so the existing code stays as it is.

- `npm run format:check` (`node scripts/format-changed.mjs`) lists changed `.js/.mjs/.json/.css/.md/.yml` files that Prettier would change and exits 1 if any.
- `npm run format` (`node scripts/format-changed.mjs --write`) rewrites them.
- `.prettierignore` also skips `docs/`, `test/fixtures/`, `supabase/`, `public/`, `dist*/`, `ios/web/` and every `.json` except `.prettierrc.json`,
  `package.json` and `jsconfig.json`, so in practice the gate covers `.js/.mjs/.css/.yml` and the `.md` files outside `docs/`.
- Changed means `git diff --diff-filter=ACMR` against the merge-base with `origin/main` (override with `--base <ref>` or `--base=<ref>`; a missing ref
  falls back to `HEAD~1` with a message on stderr), plus untracked files.
- Options match the repo's style as closely as Prettier allows: single quotes, semicolons, 2 spaces, printWidth 160, trailing commas.
  The repo's compact one-line `try { ... } catch { ... }` and short `function f() { ... }` bodies cannot be kept; Prettier expands them.
  Only about one file in five already conforms, which is why the gate is per changed file.
- No workflow runs it today: `.github/workflows/` has no `format`, `format:check` or `format-changed` step, so Prettier is a check you run
  yourself before you push (it is not among the gates in `CLAUDE.md`). If a workflow is added, it needs full history (`fetch-depth: 0`) and,
  on a PR, `--base origin/${{ github.base_ref }}` (the default `origin/main` is the same thing for PRs into main).
