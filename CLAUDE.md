# CLAUDE.md: rules for AI sessions working on Whisker Walk

Read this before you change anything. `CONTRIBUTING.md` is the same material for people. If a session's own instructions
disagree with this file (for example "do not open a pull request unless asked"), the session's instructions win.

## What this is

A children's cat-walking game: three.js, plain JavaScript checked with TypeScript (`checkJs`), Vite, Vitest. The website
is on GitHub Pages and **`main` deploys itself**; there is an iOS wrapper app (`ios/`) and a Supabase backend
(`supabase/`). The repository is **public** and the cloud holds children's saves, so privacy and security are not optional.
`main` is also worked on by another session, which lands small content passes ("beauty passes") often: fetch and merge
`origin/main` before you open a pull request, and expect conflicts in `src/world/` files.

Maps: `docs/SESSION-HANDOFF.md` (project), `docs/typing-plan.md` and `docs/strictness-plan.md` (types), `docs/csp.md`,
`docs/security-audit.md`, `docs/htmlsink-check.md` (security), `docs/RECOVERY.md`, `docs/RELEASING.md`,
`docs/security-settings.md` (operations), `docs/pin-tests.md` (tests that read source as text).

## Before you push: the gates

These run on every pull request (`.github/workflows/ci.yml`) and again after a push to `main`, where a red one **blocks the deploy**.
Run them yourself first:

| Command | What fails it | The fix |
|---|---|---|
| `npm run typecheck` | a file has more type errors than `scripts/typecheck-baseline.json` | Fix the types, in place, with one-line JSDoc (`/** @type {X} */`). Lower the baseline with `node scripts/typecheck.mjs --write` only after errors went **down**. Never raise it. |
| `npm run anycheck` | more `any` annotations than `scripts/any-baseline.json` | Use a real type (`typeof CONST`, an interface in `src/types/`). Re-record only when the count fell. |
| `npm run filesize` | a file in `scripts/filesize-baseline.json` grew, or a new file is over 800 lines | Make the edit line-neutral, or move code into a new module. `docs/file-splitting.md` has the seams. |
| `npm run lint` | `eslint src` (real-bug rules: undefined names, dangerous HTML sinks, `eval`) | Fix the code; do not disable the rule. |
| `npm run test:quick` | any test (the full suite is `npx vitest run`) | Fix the cause. Never skip, disable or weaken a test to get green. |
| `npm run build`, then `npm run headroom` | a size budget (`scripts/buildjson.mjs`, per-area ceilings) or the recorded start-up size (`test/fixtures/startup-kb.json` plus 0.5 kB) | Move code to a lazy stage. Only if the growth is real and intended: `node scripts/recordstartup.mjs`, and say why in the commit. The 720 kB start-up ceiling is not for raising. |

Heavy tests (the Reef, Fair, Gorge ones) can time out when the machine is busy: run them alone before calling them broken.

## Rules that are easy to break

- **Player text never reaches HTML unescaped.** Build HTML with `escapeHtml` (`src/escapehtml.js`). `test/htmlsink.scan.test.js`
  fails on a new unreviewed interpolation; its allowlist (`test/htmlsink.allow.json`) is for constants only, with a written reason.
- **Content-Security-Policy** (`docs/csp.md`): no inline `on...=` attributes, no `eval`, no new inline script. Inline *styles* are allowed.
- **Tests that read source as text** must use `readSource` from `test/helpers/readsrc.js`. It strips **one-line** `/** @tag ... */`
  annotations, so in files those tests read, annotate on one line, never with a multi-line block.
- **Do not reformat whole files** (`npm run format` is opt-in and for files you touch; most of the repo does not match Prettier).
- **Never commit**: backups or dumps, `.env.local`, database passwords, a `service_role` key, pictures under `tools/verify/`
  (that folder's pictures are gitignored). The Supabase URL and the *anon* key are public by design.
- **Never rewrite `main`'s history or force-push it.**

## Supabase is live production

Project `whisker-walk` (Pro plan, daily backups, no point-in-time recovery). Read-only queries are fine. **Do not run DDL
or change data on the live project without the owner's explicit go-ahead in that conversation.** A schema change is a new file in
`supabase/migrations/`, plus an update to `test/supabase-schema.test.js`, and the owner applies it. Never log or print a secret.

## Pull requests and merging (the owner's decision, 2026-11-29)

The owner does not want to merge pull requests by hand. An AI session **may merge** a pull request when **all** of these hold:

1. It is a pull request that session opened for the owner, or a Dependabot **patch or minor** update to a development tool.
2. Every required check is green **on the latest commit**: `static`, `test (1)` to `test (4)`, `build`, and CodeQL. None skipped.
3. It has no conflicts, and it is merged with **Create a merge commit** (not squash).
4. It is **not** in the "ask first" list below.
5. Afterwards the session tells the owner what merged, that `main` is now deploying (about 12 minutes), and what to look at.

**Ask the owner first** (do not merge) for: anything in `.github/workflows/`, the CSP or `vite.config.js`'s CSP plugin; Supabase
migrations or anything that changes the saved-game format; a major version bump or any `three`, `vite`, `@supabase/supabase-js`
update; a change to how the game plays, looks or sounds beyond a tiny fix; privacy or security wording (`docs/PRIVACY.md`,
`.github/SECURITY.md`); anything that raises a baseline; any pull request someone else opened; and anything where a check is
red, skipped or still running. When in doubt, ask. **Never merge on red.**

Once `main` deploys, check the run in the Actions tab. To undo a bad deploy, see `docs/RELEASING.md` (revert the merge commit).

## The iOS app

`npm run ios:refresh` installs onto the family's devices and only runs from a clean `main`; do not change `ios/refresh*.mjs`
behavior casually, and never install a branch build onto devices that are not the owner's own test device (build from Xcode instead;
see `ios/README.md`).
