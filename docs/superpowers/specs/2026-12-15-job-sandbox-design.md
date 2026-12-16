# Job sandbox: run every box job inside a sandbox-exec profile (DESIGN, 2026-12-15)

Docs only. No game code, no test, no baseline changes in this pull request. Written on the Mac mini build box from
`origin/main` at `0a67d2151`. Every result below was measured on this box (macOS 27.2.1) with harmless commands
(`sleep`, `touch`, `ls`, `cat` on fake files in a temp folder, `git`, `node`, `npm --version`, `claude --version`, a tiny vitest file).
No live key, runner, job or agent folder was touched.

## 1. Goal and non-goals

**Goal.** Stop one job from hurting another job or the owner's other work. On 2026-12-14 two things happened: Haiku builders ran
`pkill -f vitest`, which matched every sibling `claude -p` (their briefs are in argv) and killed their jobs; and a bug in the
`box.sh` preamble ran `kill $(pgrep ...)`, which ended every process of the owner's user (about 30 jobs in 8 hours). Jobs also
read every file the owner can, including the credit key file, the HQ scripts and other jobs' folders.

**Non-goals.**
- Not a security boundary against a determined attacker. All jobs run as the owner's own user. A job that wants a secret badly
  enough can still find another route, and the environment-read gap in section 2 cannot be closed this way.
- Not a slowdown. Measured: about 14 ms extra per wrapped process start (5 ms plain, 19 ms wrapped, `/usr/bin/true`).
- No new software. `sandbox-exec` ships with macOS. It is marked deprecated by Apple; we accept that risk (section 6).
- The sandbox covers only the `claude -p` process tree. It does **not** cover the `box.sh` preamble, which runs outside it. The
  preamble bug from 2026-12-14 has to be fixed in `box.sh` itself (no `pgrep`-based kill, ever). The sandbox limits the damage
  of a rogue job; it does not stop the preamble.

## 2. The rules

What was tested, and what it means for the profile:

| Rule | Tested result on this box |
|---|---|
| Signals only to self, own process group, or own children | Works, with one condition: **every job must start in its own process group**. A sibling in the *same* group was killed under the group rule (the test shell's background job). Separate groups: a sandboxed job's kill of a sibling was denied and the sibling lived. A job's own child in its own group was still killable (`target same-sandbox`). Two sandboxed jobs: job C could not signal job B's child. |
| No reads of key files, HQ folder, other agent folders | Works. Reads denied; the job's own agent folder still readable. |
| Writes only in the worktree, shared git dir, agent folder, temp, caches, `~/.claude` | Works. Writes outside denied. **The shared git dir must be allowed**: a commit in a linked worktree fails with `index.lock: Operation not permitted` without it. With it, the commit succeeds. |
| Network | Left open (allow default). Not tested beyond `npm --version` and `claude --version` (no API calls made). |
| Reading another process's environment (`ps -Eww` shows the API key in credit-lane jobs) | **Could not be blocked.** `(deny process-info* (target others))`, `(deny sysctl-read)` and `(deny sysctl*)` all still let Python read another same-user process's environment through `kern.procargs2`. `/bin/ps` is setuid root and cannot run inside any tested profile, which is a separate block. So the rule is **not included**. See open question 1. |

Draft profile (the version tested with `-D` parameters; it ran git, node, npm, claude --version and a tiny vitest run under it):

```scheme
(version 1)
(allow default)

;; A. Signals: only to self, own process group, or own children (same sandbox).
(deny signal)
(allow signal (target self))
(allow signal (target pgrp))
(allow signal (target same-sandbox))

;; B. Reads: no key files, no HQ folder, no other agents' folders. Own agent folder stays readable.
(deny file-read-data (literal (param "KEY_FILE")))
(deny file-read-data (subpath (param "HQ_DIR")))
(deny file-read-data (subpath (param "AGENTS_DIR")))
(allow file-read-data (subpath (param "AGENT")))

;; C. Writes: only the job's worktree, the shared git dir, its agent folder, its temp,
;;    the npm and macOS caches, and Claude's own config. Later allows override the deny.
(deny file-write*)
(allow file-write*
  (subpath (param "WT"))
  (subpath (param "GIT_COMMON"))
  (subpath (param "AGENT"))
  (subpath (param "JOB_TMP"))
  (subpath "/private/var/folders")
  (subpath "/dev")
  (subpath (param "CACHE_NPM"))
  (subpath (param "CACHE_LIB"))
  (subpath (param "CLAUDE_DIR"))
  (literal (param "CLAUDE_JSON")))
```

Two notes. The order matters: Seatbelt uses the last matching rule, so the allows come after the denies. And `/private/var/folders` is
the macOS per-user temp and cache folder; allowing all of it is wider than a per-job temp, and is kept only because tools write there
(open question 2). `~/.npm` and `~/Library/Caches` are the caches `npm` and the test tools use. `~/.claude` and `~/.claude.json` are
what `claude` needs to start; a real `claude -p` run under the profile has **not** been done (it spends API credit), so this list may
need one more entry after the first run.

## 3. How `box.sh` applies it

One wrapper around the job command. The process group is set first, then `sandbox-exec` replaces itself with `claude` (same process id):

```sh
perl -e 'setpgrp(0,0); exec @ARGV' sandbox-exec \
  -D WT="$WT" -D GIT_COMMON="$GIT_COMMON" -D AGENT="$AGENT" -D JOB_TMP="$JOB_TMP" \
  -D KEY_FILE="$KEY_FILE" -D HQ_DIR="$HQ_DIR" -D AGENTS_DIR="$AGENTS_DIR" \
  -D CACHE_NPM="$HOME/.npm" -D CACHE_LIB="$HOME/Library/Caches" \
  -D CLAUDE_DIR="$HOME/.claude" -D CLAUDE_JSON="$HOME/.claude.json" \
  -f "$PROFILE" claude -p "$BRIEF" --dangerously-skip-permissions
```

- `$PROFILE` is `job-sandbox.sb` **beside `box.sh`** (`~/tripq/` on the mini, `~/tripq-laptop/` on the laptop), not in the public repo,
  because it names the owner's private folders.
- `$GIT_COMMON` is the main checkout's `.git` folder (`git rev-parse --git-common-dir`), the same for every worktree.
- `macOS` has no `setsid`; `perl setpgrp` is the group setter (tested).
- **A job that breaks only because of the profile** shows in two places. The job's own output shows `Operation not permitted` on
  the failing step. After the job ends, `box.sh` writes the unified-log denials for the job's time window into its agent folder:
  `log show --start "$START" --style compact --predicate 'eventMessage CONTAINS "Sandbox:" AND eventMessage CONTAINS "deny"' > "$AGENT/sandbox-denials.log"`.
  A real denial logs as, for example, `Sandbox: bash(60103) deny(1) file-write-create <path>` (seen in this test).

## 4. Log-only first: not possible with Seatbelt

Seatbelt has no log-only mode, as far as these tests show:
- `(deny ... (with report))` **still blocks** (the write failed).
- `(allow ... (with report))` lets the write through but writes **nothing** to the unified log.
- `(trace "file")` produced **no trace file** in this test.
- The unified log **does** record enforced denials, which is the useful part. It is a record of what was blocked, not of what would have been blocked.

So a true day of "log what would be denied, block nothing" cannot be done with this tool. The safest alternative, which I recommend:

1. **Enforce first only the rules that almost never block legitimate work:** signals (section A) and the key, HQ and other-agent read denies (section B).
   The tests above show git, node, npm, `claude --version` and a tiny vitest run all work with them in place.
2. **Test the write rule (section C) on a canary before any real job uses it:** a script that runs, under the profile, a commit in a
   linked worktree, `npm ci` of a tiny package, a tiny vitest file, and `claude --version`. Only if all pass does the write rule go on.
3. Then read `sandbox-denials.log` in each job's folder every day. Denials there are the to-do list for the profile.

## 5. Risks and the two-job test

**Risks.**
- The signal rule depends on the process-group setup. A child that calls `setpgid` and is later needed by the job can still be signalled
  (`same-sandbox`), but a job started without its own group is not isolated (see section 2).
- The environment-read gap (section 2): a same-user job can still read the API key from another process's environment. Only a
  separate user, or keeping the key out of the environment, closes it.
- `sandbox-exec` is deprecated by Apple. If a macOS update removes it, the wrapper fails closed (the job does not start), which must
  be checked after every macOS update.
- Reads outside the listed folders are still allowed, including the main checkout and the runner's other files.

**Two-job test: every `box.sh` change must pass it before merging.**
1. Start job A and job B, each under the profile, each in its own process group.
2. From job A, try to signal job B and a process B started. **Expect:** denied, and B and its children still alive.
3. From job A, start a child and kill it. **Expect:** it works.
4. Confirm a normal job still works under the profile: `git` commit in a linked worktree, `npm ci` on a tiny package, vitest on a tiny
   file, and `claude --version`. **Expect:** all succeed.
5. Confirm `sandbox-denials.log` appears in job A's agent folder and names the denied signal or read.

Note: the signal test (step 2) was run here with `sleep` processes (sections 2 and 4), but not yet by `box.sh` itself.

## 6. Rollout

1. **Canary (same day, no real jobs):** run the section 4 canary battery on the mini under the profile.
2. **Mini, one day:** signal and secret-read rules enforced; write rule enforced only if the canary passed; denial logs read at the end of the day.
3. **Laptop, after a clean mini day:** the same profile, with the laptop's paths (`~/tripq-laptop/`, `~/agents-laptop/`).

## 7. Review fixes

**Issue 1: One complete real job end-to-end test.**
Before any rollout, run ONE complete real job under the profile end to end. The job must include: login refresh (`claude -p`), git fetch and push over ssh, `gh pr create`, `npm ci`, `vitest`, and a small `claude` API call (not a dry run, so it spends actual credit). List every denial that occurs. For each, explain how it is allowed by the profile or what must be added. Watch for denials in ssh (`.ssh/known_hosts`, `.ssh/config`), the gh config folder (`~/.config/gh`), and the system keychain.

**Issue 2: Honesty about the credit key in the environment.**
Section 2 notes that a same-user job can read the API key from another process's environment and Seatbelt cannot block it. Be plain: blocking reads of the key FILE helps little unless the key is handed over another way. Name the options: (a) accept the risk for now (easy, leaves a gap if one job is rogue); (b) separate user for jobs (Seatbelt can deny across-user reads); (c) short-lived keys with a spend cap issued per job (need API changes, reduces total damage); (d) pass the key only when the job needs it, not in the environment (need wrapper changes). Do not overstate what the sandbox provides.

**Issue 3: Reads and network are wide open.**
Section 2 leaves network open (by default). Reads are allowed for the owner's main checkout and many of their own files. Add deny rules for sensitive reads: `.ssh/` (private keys), `.config/gh/` (tokens), `~/.aws/` or `~/.gcloud/` (cloud credentials) if they exist. OR, plainly state: "Exfiltration of credentials outside the sandbox is not covered by this design. Jobs can still read the main checkout, the owner's config, and cloud credentials. Mitigation: (a) run jobs on a separate user, (b) keep those files outside the owner's home." Make section 5's checklist match: if exfiltration is not covered, say so in the rollout notes.

**Issue 4: Platform and deprecation fallback.**
The profile covers only macOS and uses `sandbox-exec`, which Apple marked deprecated. If a macOS update removes or breaks `sandbox-exec`, the job wrapper must fail closed (not start the job). This must be checked after every macOS update. Add a one-line note: "If `sandbox-exec` is unavailable, the wrapper falls back to running without it only if a flag file exists (e.g., `~/.claude/sandbox-disabled`, owner-set only)."

## 8. Open questions for the owner

1. **The API key in the environment.** Which of the options in Issue 2 (accept risk, separate user, short-lived keys, hand-pass only) fits your risk model?
2. **Temp and cache folders.** Allow all of `/private/var/folders` (what this design does, because tools need it), or a per-job temp only,
   which needs more testing?
3. **Where the profile lives.** Beside `box.sh` outside the public repo (as proposed), or in the repo with the paths passed in only?
4. **Cloud credentials.** Do you use `~/.aws/`, `~/.gcloud/`, or other cloud credential folders on these Macs? Should they be in the deny list?
