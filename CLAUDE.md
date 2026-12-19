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
`docs/security-audit.md`, `docs/htmlsink-check.md` (security), `docs/RECOVERY.md`, `docs/save-format.md` (the save format number), `docs/RELEASING.md`,
`docs/security-settings.md` (operations), `docs/pin-tests.md` (tests that read source as text), `docs/new-world.md` (adding a world).
A new world starts with `node scripts/newworld.mjs` (`docs/new-world.md`).

## Before you push: the gates

These run on every pull request (`.github/workflows/ci.yml`) and again after a push to `main`, where a red one **blocks the deploy** (the tests are skipped there only on proof that the exact tree already passed, `scripts/deploy-proof.mjs`).
Run them yourself first:

| Command | What fails it | The fix |
|---|---|---|
| `npm run typecheck` | a file has more type errors than `scripts/typecheck-baseline.json` | Fix the types, in place, with one-line JSDoc (`/** @type {X} */`). Lower the baseline with `node scripts/typecheck.mjs --write` only after errors went **down**. Never raise it. |
| `npm run typecheck:nia` | a file has more noImplicitAny errors than `scripts/typecheck-nia-baseline.json` | Add one-line JSDoc types (`/** @type {X} */`). Re-record with `npm run typecheck:nia -- --write` only after errors went **down**. Never raise it. |
| `npm run anycheck` | more `any` annotations than `scripts/any-baseline.json` | Use a real type (`typeof CONST`, an interface in `src/types/`). Re-record only when the count fell. |
| `npm run filesize` | a file in `scripts/filesize-baseline.json` grew, or a new file is over 800 lines | Make the edit line-neutral, or move code into a new module. `docs/file-splitting.md` has the seams. |
| `npm run cycles` | a file joined an import cycle that `scripts/importcycles-baseline.json` does not list (static imports only) | Move the shared helper down into a module both sides import. Re-record with `node scripts/importcycles.mjs --write` only after cycles went **down**. |
| `npm run fnlength` | a function over 300 lines (outside `src/world/`, or in a `src/world/` file with `live`, `life`, `living` or `sound` in its name) that `scripts/fnlength-baseline.json` does not list, or a listed one that grew | Lift a block into a named helper or module (`docs/file-splitting.md`). Re-record with `node scripts/fnlength.mjs --write` only after lengths went **down**. |
| `npm run lint` | `eslint src` (real-bug rules: undefined names, dangerous HTML sinks, `eval`), or a file has more lines over 200 characters than `scripts/linelength-baseline.json` allows | Fix the code; do not disable the rule. Break long lines; never raise the line-length baseline. Lower it with `npm run linelength:lower` only after the count went **down**. |
| `npm run test:quick` | any test (the full suite is `npx vitest run`) | Fix the cause. Never skip, disable or weaken a test to get green (the one exception: a test-diet PR, `docs/test-diet.md`, owner's decision 2026-12-08). |
| `node scripts/testdiet.mjs --check` (diet PRs only) | line or branch coverage over `src/` fell more than 0.5 points below `test/fixtures/test-diet-baseline.json` | Put back the test that guarded it, or show it redundant (`docs/test-diet.md`). |
| `npm run build`, then `npm run headroom` | a size budget (`scripts/buildjson.mjs`, per-area ceilings) or the recorded start-up size (`test/fixtures/startup-kb.json` plus 0.5 kB) | Move code to a lazy stage. Only if the growth is real and intended: `node scripts/recordstartup.mjs`, and say why in the commit. The 720 kB start-up ceiling is not for raising. |

Heavy tests (the Reef, Fair, Gorge ones) can time out when the machine is busy: run them alone before calling them broken.

**Use both Macs, fully** (the owner, 2026-12-06): maximize usage across both M2 machines, the laptop (12 cores) and the Mac mini
build box (10 cores), balancing the load between them, with the goal of 100% use of both wherever possible. Neither should sit idle
while the other is overloaded. Check both with `node scripts/macs.mjs --once` before adding work, and put new work on the idler one.
- Heavy runs: `scripts/balanced-run.sh npx vitest run` sends a test run to whichever Mac is less busy per core (2 runs at a time on
  each); builds stay on the laptop, because their output (dist, a Board pack, a re-recorded start-up figure) must land there.
- `scripts/remote-run.sh -- npx vitest run` runs this checkout, uncommitted edits included, on the box directly (`docs/build-box.md`).
- A whole piece of work can go to the box: `scripts/mini-agent.sh start NAME brief.md` runs a helper agent there in its own branch
  and returns its report, like a subagent's (at most 5 builders at a time on the box, 6 on the laptop; owner 2026-12-08).
- Cap test workers so many runs fit (`VITEST_MAX_WORKERS`), and stop any dev server you start, by its own process id, before you finish.

## Rules that are easy to break

- **New beauty passes add rows to the area's `*.contract.test.js`, not a new test file.**
- **Player text never reaches HTML unescaped.** Build HTML with `escapeHtml` (`src/escapehtml.js`). `test/htmlsink.scan.test.js`
  fails on a new unreviewed interpolation; its allowlist (`test/htmlsink.allow.json`) is for constants only, with a written reason.
- **Content-Security-Policy** (`docs/csp.md`): no inline `on...=` attributes, no `eval`, no new inline script. Inline *styles* are allowed.
- **Tests that read source as text** must use `readSource` from `test/helpers/readsrc.js`. It strips **one-line** `/** @tag ... */`
  annotations, so in files those tests read, annotate on one line, never with a multi-line block.
- **Do not reformat whole files** (`npm run format` is opt-in and for files you touch; most of the repo does not match Prettier).
- **A new feature, place, setting or `?switch` needs its line in `features/editions.json`** (status per edition; `test/editions.test.js` fails without it).
- **Never write the children's ages, grades or names into the repo** (it is public): say "two children" or "a young reader". `test/noages.scan.test.js` fails on them.
- **Never commit**: backups or dumps, `.env.local`, database passwords, a `service_role` key, pictures under `tools/verify/`
  (that folder's pictures are gitignored). The Supabase URL and the *anon* key are public by design.
- **Never rewrite `main`'s history or force-push it.**

## Supabase is live production

Project `whisker-walk` (Pro plan, daily backups, no point-in-time recovery). Read-only queries are fine. **Do not run DDL
or change data on the live project without the owner's explicit go-ahead in that conversation.** A schema change is a new file in
`supabase/migrations/`, plus an update to `test/supabase-schema.test.js`, and the owner applies it. Never log or print a secret.

## Pull requests and merging (the owner's decision, 2026-11-29, simplified the same day)

The owner does not want to review or merge pull requests by hand, and does not want a long list of things to approve. An AI
session **may merge** a pull request when **all** of these hold:

1. The session opened it for the owner, or it is a Dependabot update (any size).
2. Every required check is green **on the latest commit**: `static`, `test (1)` to `test (8)`, `build`, and CodeQL. None skipped, none still running.
3. It has no conflicts, and it is merged with **Create a merge commit** (not squash).

Afterwards the session tells the owner, in two or three lines: what merged, that `main` is now deploying (about 12 minutes),
and how to undo it. It **watches the deploy**. If the deploy or `scripts/smoke.mjs` fails, or the site is broken because of the merge,
it reverts the merge at once (a revert pull request, merged on green; see `docs/RELEASING.md`) and tells the owner.

**Ask the owner first, before merging, for these three things only** (all rare, all hard to undo):

1. Anything that changes the **live Supabase project** (DDL or data) or the **saved-game format** (a migration, or a changed save or sanitizer shape).
   A save-format change the owner has already **approved in principle** is the exception (the owner's decision, 2026-12-07): the session
   merges it after its own review (the new format's save-keys entry is the previous one byte-for-byte plus the new keys, the full suite is green,
   the owner has the pictures) and tells him after. A save change he has not approved still waits for him.
2. Anything that puts a **secret, key, backup or private data** somewhere new, or changes the repository's security settings or secrets.
3. **Privacy or legal wording** (`docs/PRIVACY.md`, `.github/SECURITY.md`): it is the owner promising things to families.

An update of `three` is **not** on this list (the owner's decision, 2026-11-30): fix what it breaks and merge it on green like
any other. No test can see a change in how the game looks, so after merging, say so in the report ("the look is unchecked").

**When a Dependabot update fails a check**, fix the cause; do not leave it open for the owner. You cannot push to Dependabot's
branch, so check it out into your own branch, merge `origin/main`, fix, and open a pull request that carries the update (Dependabot closes
its own when the version lands). Usual causes, and the fix:

- The recorded start-up size (`test/fixtures/startup-kb.json`) is exceeded because the library grew: if the start-up size is still under the
  720 kB ceiling, `node scripts/recordstartup.mjs` and say in the commit which update grew it and by how much. Over the ceiling: move code to a lazy stage instead.
- A test hardcodes a version (an action, a library, `Node`): make the test compare against the source of truth (`package.json`, `deploy.yml`) instead.
  Tests never name a dependency version.
- A new major version hangs or breaks the suite and the cause is not ours to fix (vitest 5 hangs on the full run): leave it unmerged, cancel the stuck run,
  tell the owner in one line, and tell Dependabot to ignore that major (`ignore` in `.github/dependabot.yml`).

**Never**, whatever the owner has said: merge on a red, skipped or still-running required check; skip, disable or weaken a test; merge a pull
request from someone else (a fork or an outside contributor) without the owner's explicit say-so; or force-push or rewrite `main`.
Raising a baseline is allowed only with the reason in the commit message.

## The iOS app

`npm run ios:refresh` installs onto the family's devices and only runs from a clean `main`; do not change `ios/refresh*.mjs`
behavior casually, and never install a branch build onto devices that are not the owner's own test device (build from Xcode instead;
see `ios/README.md`).
