# Review: docs/build-box.md against the scripts (2026-12-10)

Checked against `scripts/remote-run.sh` (RR), `scripts/balanced-run.sh` (BR), `scripts/mini-agent.sh` (MA),
`scripts/macs.mjs` (MX), `CLAUDE.md` and `.github/workflows/ci.yml` (CI). Doc line numbers are from before the edit.

| Doc line | Statement | Verdict | Settled by |
|---|---|---|---|
| 4-5 | remote-run runs any command against this checkout, commit plus uncommitted edits and new files | matches | RR:2-3, 46-51 |
| 8-10 | the three example commands | match | RR:4-5 |
| 13-14 | several words as given, one string by `bash -c`; exit status is the command's; output streams | matches | RR:15, 79-81, 86-87 |
| 18-19 | refuses with exit 3 during a soak (`WW_BUILD_FORCE=1` overrides) or when another run holds the branch folder | matches | RR:37-40 |
| 20-21 | commit pushed to private mirror `~/builds/ww.git`, seeded once from GitHub, nothing to GitHub | matches | RR:41, 46 |
| 22 | edits and new non-ignored files go as a tar, plus the deleted list | matches | RR:49-54 |
| 23-24 | `~/builds/<branch>`; `npm ci` only when `package-lock.json` changed; Node from `~/soak` | matches (the "Node 26" version is not in a script; RR takes the last `node-v*-darwin-arm64`) | RR:62, 72-75 |
| 26-27 | per-branch folders; two full suites at once fine; about 6 min | two-slot rule matches; the 6 minutes is in no script, not checked | BR:16-19 |
| 31-34 | things that need this Mac; privacy scan stops on the box | not in the scripts; not checked | n/a |
| 35-36 | box never sleeps (`pmset sleep 0`) | not in the scripts (RR only wraps the command in `caffeinate -i`); not checked | RR:79 |
| 37-38 | `WW_BUILD_BOX=user@host` for another box; Node in `~/soak/node-v*-darwin-arm64`, git | matches | RR:12, 62; BR:11; MA:13 |
| 42-47 | mini-agent: own worktree and branch, Sonnet by default, report back | matches | MA:2-4, 105 |
| 49-53 | start / list / follow / log / rm usage, `--from` | matches | MA:5-9 |
| 56 | NAME is the branch, cut from `origin/<--from>`, must not exist on GitHub | matches | MA:10, 50-51 |
| 61 | `MINI_AGENT_MAX` default 4, refused with exit 3 | matches the script; **disagrees with CLAUDE.md** (finding 1) | MA:12, 16, 47 |
| 67 | `rm` refuses while running or with uncommitted changes | matches | MA:89-91 |
| 71-76 | lower load per core (12 / 10), two runs per Mac, 5 and 4 workers, builds on the laptop, exit 3 falls back | matches | BR:5-7, 12, 15, 22-24, 31-32 |
| 71-76 | all four slots busy | **missing**: it waits, rechecking every 20 s; stale slot locks clear after 45 min | BR:36-37 |
| 71-76 | a command that sets `--maxWorkers` keeps its own value on the laptop | **missing** (small) | BR:12 |
| 80-81 | macs.mjs shows both Macs, refresh every few seconds, `--once` | matches (5 s) | MX:2-3, 163 |
| (none) | CI runs eight shards | not in the doc; nothing stale | CI:51, 59 |

## Edits to docs/build-box.md

- A pointer after the examples: prefer `balanced-run.sh` for test runs; a build run directly on the box leaves `dist` there.
- Balancing section: the waiting behaviour, and that a command's own worker setting is kept.

No sentence was wrong, so none was removed. The mini-agent pointer was already present.

## Findings (scripts and rules, not edited)

1. **Builder cap mismatch.** CLAUDE.md says at most 5 builders on the box and 6 on the laptop. `MA:16` defaults
   `MINI_AGENT_MAX` to 4, and nothing enforces 6 on the laptop. The doc follows the script (4). Either raise the default
   or change CLAUDE.md; the owner's call.
2. **Box test workers.** BR:22 hard-codes `VITEST_MAX_WORKERS=4` on the box; the job rules say 3 where the box runs three
   jobs at once. Matters only if a box agent uses `balanced-run.sh`.
3. **Load gate.** BR:31-32 never sends work to a Mac whose load is 12 or more, so a long-busy box means every run waits for
   or lands on the laptop. Looks intended.
4. Unverifiable from the repo: the "about 6 minutes" figure, `pmset sleep 0`, "Node 26".
