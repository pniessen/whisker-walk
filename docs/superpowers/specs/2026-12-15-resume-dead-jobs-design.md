# Resume a dead job instead of restarting it

Status: design, not built. Docs only.
Date: 2026-12-15

## 1. Goal and non-goals

**Goal.** When a helper job dies part-way (killed by a signal, the Mac restarts, or a bug in our own scripts), keep the model's work and continue the same session, instead of throwing the worktree away and starting again from `main`. Today about 30 jobs were lost in 8 hours; each cost cents (Haiku) to a few dollars (Sonnet) and 20 to 40 minutes.

**Non-goals.**
- Never resume a job that HQ or the owner stopped on purpose.
- Never resume when the worktree is in an unknown state (see section 6).
- Never touch another job's folder, worktree or transcript.
- Not a retry for jobs that failed on their own. `escalate.sh` already handles those.

## 2. Detecting a resumable death

A job is a candidate when all of these hold:

1. Its recorded `pid` is not running (checked with `ps -p PID -o lstart=` so a reused pid can be told apart, see section 6).
2. There is no `exit` file, or the `exit` file says 137 or 143 (SIGKILL, SIGTERM). Exit 130 (Ctrl-C) is not resumed.
3. `result.json` is empty, so there is no session id from the run.
4. A transcript exists: the newest `.jsonl` in `~/.claude/projects/<worktree path with slashes as dashes>/`.
5. The worktree `.worktrees/NAME` still exists.

**Killed from outside versus finished badly.** A job that finished badly writes an `exit` file with a normal code (1, 2, and so on) and usually a `result.json` with an error. A job killed from outside leaves no exit file, or exit 137/143, and an empty result. Only the second kind is resumed. Any job with a stop marker from HQ or the owner (a `stopped` file, or a stop recorded in the queue) is skipped, whatever its exit code.

## 3. The resume step

1. Take the session id from the newest `.jsonl` in the project folder. Check it is a UUID and that the file name matches it.
2. Do not commit anything. Leave the worktree exactly as it is.
3. Start the job again with the same model, flags and preamble as the first run, and the session id:

   ```
   claude -p --resume SESSION \
     "Continue where you stopped; the machine killed you mid-task. Check git status and your last commands first." \
     --model M --dangerously-skip-permissions --output-format json
   ```

   The brief is not sent again; the session already has it. The preamble is re-sent as it was.
4. Write output to a new result file (for example `result.attempt2.json` and `out.attempt2.log`). The first attempt's files are never overwritten.
5. Record in the agent folder that this is attempt 2: a line in a `resumes` file with the time, the old pid, the session id and the reason. The `model` and `worktree` files are unchanged.

## 4. Limits

- One resume per job. If the resumed run also dies, fall back to today's park-and-restart (`park-partial.sh`, `requeue-dead.sh`).
- Skip the resume when the transcript is over 3 MB (too long to reload well) or its last write is more than 3 hours old (the work has probably gone stale).
- Credit lane: resume only while the run is under the credit limit. Otherwise leave the job queued as it is today.

## 5. Where it lives

- A small script, `resume-dead.sh`, called by `runner2.sh` just before `requeue-dead.sh`. If it finds a resumable job, it starts the resume. If not, the runner goes on as before.
- Log line, one per decision, in the runner log:
  `2026-12-15T10:02:11 resume NAME attempt=2 session=<uuid> old_pid=<pid> reason=signal-143`
  or `... restart NAME reason=<why it was skipped>`.
- **Dry run first** (section 7): the same line is written with `mode=dry`, and nothing is started.
- Pulse strip: the "jobs lost today" figure splits into **resumed** (a resume started) and **restarted** (fell back to park-and-restart). The split is read from the log lines above, so no new store is needed.

## 6. Safety

- **Reused pids.** macOS reuses pids, and we have seen one. A pid counts as "alive" only if its start time matches the start time recorded in the agent folder. A different start time means the job is dead.
- **Two resumes at once.** Take a lock with `mkdir ~/agents/NAME/resume.lock` (atomic). A second runner that finds the lock does nothing. The lock is removed when the resumed run ends. A lock older than the job's time limit is treated as stale and reported, not silently removed.
- **Worktree changed by hand.** Before resuming, record `git status --porcelain` and `git rev-parse HEAD`. If the owner or another session has changed the worktree since the death (new commits on the branch, or files edited outside the job's transcript), do not resume. Report it and fall back to park-and-restart, which keeps the old work in `wip-NAME`.
- **Other jobs.** The script only reads and writes `~/agents/NAME` for the one job it is handling.

## 7. Rollout

1. Day one: dry run only. `resume-dead.sh` logs what it would do (`mode=dry`) and does nothing else. The owner reads the log against what really happened.
2. Day two, if the dry-run decisions were right: resume for real on the laptop only (Haiku jobs first), then on the mini.
3. Keep `park-partial.sh` and `requeue-dead.sh` unchanged throughout. They are the fallback.

## 8. Review fixes

**Issue 1: Deliberate stops.**
Today the hub stops jobs with a plain kill of the process id and writes no marker. Exit 143 (SIGTERM) or no exit file also means "stopped on purpose" only if a marker exists. Fix: every stop path (hub, owner scripts, pause script) must write a `stopped` marker in the agent folder **before** it kills the process. Resume must skip any job with that marker, whatever the exit code. Create one small stop helper so all paths use it.

**Issue 2: Wrong session.**
Section 3 says "take the session id from the newest `.jsonl` in the project folder." This can pick the wrong transcript after a restart or if another job wrote there. Fix: at job start, `box.sh` records the session id (or the transcript file name), the process start time and the git HEAD in the agent folder (a file like `session.txt`, `start-time`, `HEAD`). Resume reads only those recorded values, not the newest file.

**Issue 3: Worktree changed by hand.**
Section 6 describes recording `git status` and `HEAD`, but does not say when or what happens if they differ at resume time. Fix: `box.sh` records those values when the job starts (write time = death time is the check: if the job was running, its start files are not newer than death). If the worktree differs at resume time, skip resume and fall back to park-and-restart.

**Issue 4: Same wrapper for resumed jobs.**
Resumed jobs must go through the same wrapper as new jobs so the credit-limit check (`escalate.sh`) and sandbox (if added) apply. The resume flow must not bypass `box.sh`.

**Issue 5: Exit codes and stopped marker.**
Section 2 lists exit codes (137, 143 as resumable; 130 as not). But what if the process was killed from outside (exit 137/143, no marker)? Clarify: the `stopped` marker decides; if present, never resume. Without it, exit 137 or 143 may be resumed once. Exit 130 (Ctrl-C) is never resumed.

**Issue 6: Missing test cases.**
Add two tests to the rollout:
- Stop a job the way the hub does (kill by pid, no `stopped` marker). Confirm it is NOT resumed, and falls back to park-and-restart.
- Simulate a reboot kill (exit 137, no marker from the job's own `box.sh`; the wrapper will have created one). Confirm it IS resumed.

## 9. Open questions for the owner

1. Is a resume of a Sonnet build worth it when the transcript is near 3 MB, or should the size cap be lower for Sonnet?
2. Should the 3-hour age limit count from the last transcript write or from the time of death?
3. Should a resumed job that dies again be parked for HQ to look at, rather than restarted fresh?
