# Formatting

Prettier (`.prettierrc.json`, `.prettierignore`) is enforced only on files a change touches, so the existing code stays as it is.

- `npm run format:check` lists changed `.js/.mjs/.json/.css/.md/.yml` files that Prettier would change and exits 1 if any.
- `npm run format` rewrites them.
- Changed means `git diff --diff-filter=ACMR` against the merge-base with `origin/main` (override with `--base <ref>`; a missing ref
  falls back to `HEAD~1`), plus untracked files.
- Options match the repo's style as closely as Prettier allows: single quotes, semicolons, 2 spaces, printWidth 160, trailing commas.
  The repo's compact one-line `try { ... } catch { ... }` and short `function f() { ... }` bodies cannot be kept; Prettier expands them.
  Only about one file in five already conforms, which is why the gate is per changed file.
- CI needs full history (`fetch-depth: 0`). On a PR use `--base origin/${{ github.base_ref }}`; on a push to main use
  `--base ${{ github.event.before }}`.
