# Review: does docs/build-box.md still match remote-run, mini-agent and balanced-run?

Checked 2026-12-17/18 at `f465bd9d0` (main). Read only: no script was run, nothing went over SSH. Compared `docs/build-box.md`
(84 lines before this PR; line numbers below are before it) with `scripts/remote-run.sh` (RR), `scripts/mini-agent.sh` (MA),
`scripts/balanced-run.sh` (BR), `scripts/macs.mjs` (MX) and `CLAUDE.md` (CL). The earlier review is
`docs/reviews/2026-12-10-build-box-doc.md`. `git log` shows no commit to these four scripts since that review other than the
ones already in it, so nothing in the scripts moved; the new thing is the cap sentence in `CL:46`.

| Doc line | What it says now | Proof | Verdict |
|---|---|---|---|
| 8-10 | three example commands (`-- npx vitest run`, a test file, `'npm run build && npm run headroom'`) | RR:4-5, 15 | matches |
| 13-14 | prefer `balanced-run.sh`; a build run on the box leaves `dist` there | BR:4 | matches |
| 16-17 | several words run as given, one string by `bash -c`; exit status is the command's; output streams | RR:15, 79-81, 86-87 | matches |
| 21 | refuses with exit 3 during a soak (`WW_BUILD_FORCE=1` overrides) or when another run holds the branch folder | RR:10, 33-40 | matches. **Incomplete:** exit 3 also when no `node-v*-darwin-arm64` is in `~/soak` (RR:63). Fixed in the doc. |
| 23-24 | commit pushed to the private mirror `~/builds/ww.git`, seeded once from GitHub, nothing to GitHub | RR:41, 46 | matches |
| 25 | edits and new non-ignored files as a tar, plus deleted files | RR:49-54 | matches |
| 26-27 | `~/builds/<branch>`; `npm ci` only when `package-lock.json` changed; Node from `~/soak` | RR:62, 72-75 | matches. "Node 26" is in no script (RR takes the last `node-v*-darwin-arm64`): not checked. |
| 29-30 | per-branch folders; two full suites at once; about 6 minutes | RR:20, 40; BR:16-19 | folders and two-slot rule match. The 6 minutes is in no script: not checked. |
| 36-37 | privacy scan stops on the box | none | not in the scripts: not checked |
| 38-39 | box never sleeps (`pmset sleep 0`) | RR:79 only wraps in `caffeinate -i` | not checked |
| 40-41 | `WW_BUILD_BOX=user@host`; Node in `~/soak/node-v*-darwin-arm64`, git | RR:12, 62; BR:11; MA:13, 15 | matches |
| 52-56 | `start NAME brief --from main`, `list`, `follow`, `log`, `rm` | MA:5-9, 101-116 | matches |
| 47-49 | own worktree and branch on the box, Sonnet by default, report back | MA:2-4, 105, 57, 69 | matches (default model `sonnet`) |
| 59 | NAME is the branch, cut from `origin/<--from>`, must not exist on GitHub | MA:10, 50-51, 57 | matches |
| 60-61 | commits and pushes with the box's login; PR only if the brief says; never merges | MA:64-65 (preamble) | matches |
| 62-63 | detached; `follow` picks it up; `start` returns when the agent ends | MA:69, 73-77, 111-112 | matches |
| 64 | `MINI_AGENT_MAX` default 4; more refused with exit 3 | MA:12, 16, 46-47 | matches the script; **disagrees with CL:46** (finding 1) |
| 64-65 | report ends with the session id, for `claude --resume` on the box | MA:35 | matches |
| 66-68 | brief is the first message; preamble says where it is, not to use `remote-run.sh`, what not to touch, to end with a report | MA:59-67, 69 | matches |
| 69 | agents share the owner's one Claude plan | none | not in the scripts: not checked |
| 70 | `rm` refuses while running or with uncommitted changes; keeps a local branch with unpushed commits | MA:89-93 | matches |
| 74-76 | test runs (`vitest`, `test:quick`, no build) go to the lower load per core (laptop /12, box /10) | BR:15, 30-31 | matches |
| 76 | two runs at a time on each | BR:5, 16, 18 | matches |
| 76 | 5 vitest workers on the laptop, 4 on the box, unless the command sets its own | BR:12, 22 | matches for the laptop (only the exact `npx vitest run`, and not if `maxWorkers` appears). On the box the script always sets `VITEST_MAX_WORKERS=4` through `env`; a command's own flag still beats it. Finding 2. |
| 76-77 | when one Mac's slots are full it takes the other; when all four are busy it waits, rechecking every 20 s | BR:31-32, 37 | matches |
| 77 | builds always on the laptop | BR:15, 34 | matches (anything that is not a test run goes here, not only builds) |
| 77-78 | box exit 3 falls back to the laptop | BR:22-24, 31 | matches |
| 83-84 | `macs.mjs` shows both Macs side by side, every few seconds, CPU, GPU, RAM, waiting work, builders, tests and servers, `--once`, read only | MX:1-4, 120-133, 158-163 | matches (5 s refresh, MX:163) |

## Findings (not decided here)

1. **Builder cap mismatch (owner's call).** `CL:46` says at most 5 builders at a time on the box, 6 on the laptop.
   `MA:16` defaults `MINI_AGENT_MAX` to 4, so a fifth agent is refused by the script (`MA:47`) though CLAUDE.md allows it.
   Nothing in any script enforces 6 on the laptop; `balanced-run.sh` limits test runs (2 per Mac, BR:16-18), which is a
   different count. `docs/build-box.md:64` follows the script (4). Either the default becomes 5 or CLAUDE.md changes; the
   doc is left as the script has it. CLAUDE.md is not edited.
2. **Box test workers.** `BR:22` hard-codes `VITEST_MAX_WORKERS=4`; the job rules for agents on the box say 3 (the box runs
   three jobs at once). Only matters if a box agent uses `balanced-run.sh`.
3. **Load gate.** `BR:31-32` never sends work to a box at load 12 or more, so a long-busy box means runs go to the laptop
   or wait. Looks intended.
4. Not verifiable from the repository: "about 6 minutes", `pmset sleep 0`, "Node 26", the privacy-scan line, the shared plan.

## Edit to docs/build-box.md

One plain-wording addition at line 21: exit 3 also when the box has no Node in `~/soak`. Nothing else was stale.
