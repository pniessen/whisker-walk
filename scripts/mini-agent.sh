#!/bin/bash
# A helper agent that runs on the build box (the M2 Pro Mac mini) instead of this Mac: its own worktree and branch
# there, Claude Code unattended (Sonnet by default) on a brief, and its final report back here. It pushes and opens
# pull requests with the box's own GitHub login, so its branch must not exist yet. docs/build-box.md.
#   scripts/mini-agent.sh start NAME BRIEF.md [--from BRANCH] [--model M]   start detached, then follow until it ends
#   scripts/mini-agent.sh follow NAME     wait for a running agent and print its report (safe to re-run)
#   scripts/mini-agent.sh list            agents on the box: running, done, failed
#   scripts/mini-agent.sh log NAME        the report so far (or the raw output of a failed run)
#   scripts/mini-agent.sh rm NAME         remove its worktree and records (refuses while it runs or with unsaved work)
# NAME is [a-z0-9-] and is also the branch name. --from is a branch on GitHub (default main): push a local one first.
# The agent keeps running if this Mac sleeps or the SSH connection drops; `follow` picks it up again. At most
# MINI_AGENT_MAX (default 4) agents run at once. Exit status: 0 the agent finished, 1 it failed, 3 refused.
# Env: WW_BUILD_BOX (default pniessen@Peters-Mac-mini.local).
set -euo pipefail
BOX=${WW_BUILD_BOX:-pniessen@Peters-Mac-mini.local}
MAX=${MINI_AGENT_MAX:-4}
SSH=(ssh -o BatchMode=yes -o ConnectTimeout=10 -o ServerAliveInterval=30)
usage() { sed -n '2,13p' "$0" | sed 's/^# \{0,1\}//' >&2; exit 2; }
okname() { [[ "$1" =~ ^[a-z0-9][a-z0-9-]{0,47}$ ]] || { echo "bad NAME '$1': use [a-z0-9-], up to 48 characters" >&2; exit 2; }; }

# Everything on the box happens in one script; each subcommand passes its name.
IFS= read -r -d '' REMOTE <<'BOXSCRIPT' || true
set -euo pipefail
cmd=$1; shift
A=$HOME/agents; R=$HOME/CLAUDE-CODE/projects/cat-game
mkdir -p "$A"
running() { [ -f "$A/$1/pid" ] && kill -0 "$(cat "$A/$1/pid")" 2>/dev/null; }
state() { if running "$1"; then echo running; elif [ -f "$A/$1/exit" ]; then [ "$(cat "$A/$1/exit")" = 0 ] && echo done || echo failed; else echo unknown; fi; }
report() {
  local d=$A/$1
  if [ -s "$d/result.json" ] && node -e 'JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"))' "$d/result.json" 2>/dev/null; then
    node -e '
      const r = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
      console.log(r.result ?? "(no report text)");
      console.log(`\n== ${r.is_error ? "ERROR" : "ok"} · ${r.num_turns ?? "?"} turns · ${Math.round((r.duration_ms ?? 0) / 60000)} min · session ${r.session_id ?? "?"} (resume on the box: cd ${process.argv[2]} && claude --resume ${r.session_id})`);
    ' "$d/result.json" "$(cat "$d/worktree")"
  else
    echo "(no report yet; raw output:)"; tail -n 40 "$d/out.log" 2>/dev/null || true
  fi
}
case "$cmd" in
  start)
    name=$1; from=$2; model=$3; max=$4; brief=$A/$name.brief
    d=$A/$name; w=$R/.worktrees/$name
    [ -e "$d" ] && { echo "refusing: an agent named $name already exists on the box (scripts/mini-agent.sh rm $name)" >&2; exit 3; }
    n=0; for p in "$A"/*/pid; do [ -f "$p" ] && kill -0 "$(cat "$p")" 2>/dev/null && n=$((n+1)); done
    [ "$n" -lt "$max" ] || { echo "refusing: $n agents already running on the box (MINI_AGENT_MAX=$max)" >&2; exit 3; }
    cd "$R"
    git fetch -q origin
    git rev-parse -q --verify "refs/remotes/origin/$from" >/dev/null || { echo "refusing: origin/$from is not on GitHub (push it first)" >&2; exit 3; }
    git ls-remote --exit-code --heads origin "$name" >/dev/null 2>&1 && { echo "refusing: branch $name already exists on GitHub" >&2; exit 3; }
    if git rev-parse -q --verify "refs/heads/$name" >/dev/null; then
      [ -z "$(git rev-list "$name" --not --remotes | head -1)" ] || { echo "refusing: the box has a local branch $name with unpushed commits" >&2; exit 3; }
      git branch -q -D "$name"
    fi
    mkdir -p "$d"; mv "$brief" "$d/brief.md"; echo "$w" > "$d/worktree"; echo "$from" > "$d/from"; echo "$model" > "$d/model"
    git worktree add -q -b "$name" "$w" "origin/$from"
    (cd "$w" && npm ci --no-audit --no-fund --loglevel=error >"$d/npm.log" 2>&1) || { echo "npm ci failed in $w (see ~/agents/$name/npm.log)" >&2; echo 1 > "$d/exit"; exit 1; }
    cat > "$d/preamble.md" <<EOF
You are a helper agent running unattended on the build box (the owner's M2 Pro Mac mini), not on the owner's Mac.
Your worktree is $w on branch \`$name\`, cut from \`origin/$from\`. Nobody can answer questions while you run: make
sensible choices, note them in your report, and stop rather than guess on anything the repository's CLAUDE.md says
needs the owner. Run builds and tests here directly (do not use scripts/remote-run.sh: you are already on the box).
Commit to \`$name\` and push it; open a pull request only if the brief says so. Never merge, never push to main, never
touch the live Supabase project. End with a short report: what you did, branch, PR link if any, test results, and
anything unfinished or uncertain.
EOF
    cd "$w"
    nohup bash -c 'claude -p "$(cat "$1/brief.md")" --model "$2" --dangerously-skip-permissions --output-format json --append-system-prompt "$(cat "$1/preamble.md")" > "$1/result.json" 2> "$1/out.log" < /dev/null; echo $? > "$1/exit"' _ "$d" "$model" >/dev/null 2>&1 &
    echo $! > "$d/pid"
    echo "== started $name on $(hostname -s): branch $name from origin/$from, model $model, worktree $w"
    ;;
  follow)
    name=$1; d=$A/$name
    [ -d "$d" ] || { echo "no agent named $name on the box" >&2; exit 3; }
    while running "$name"; do sleep 15; done
    report "$name"; [ "$(state "$name")" = done ]
    ;;
  list)
    for d in "$A"/*/; do [ -d "$d" ] || continue; n=$(basename "$d"); printf '%-28s %-8s from %-20s %s\n' "$n" "$(state "$n")" "$(cat "$d/from" 2>/dev/null)" "$(cat "$d/model" 2>/dev/null)"; done
    ;;
  log)
    name=$1; [ -d "$A/$name" ] || { echo "no agent named $name on the box" >&2; exit 3; }
    echo "== $name: $(state "$name")"; report "$name"
    ;;
  rm)
    name=$1; d=$A/$name
    [ -d "$d" ] || { echo "no agent named $name on the box" >&2; exit 3; }
    running "$name" && { echo "refusing: $name is still running" >&2; exit 3; }
    w=$(cat "$d/worktree"); cd "$R"
    if [ -d "$w" ] && [ -n "$(git -C "$w" status --porcelain)" ]; then echo "refusing: $w has uncommitted changes" >&2; exit 3; fi
    [ -d "$w" ] && git worktree remove --force "$w"
    if [ -n "$(git rev-list "$name" --not --remotes 2>/dev/null | head -1)" ]; then kept=" (kept its local branch: it has unpushed commits)"; else git branch -q -D "$name" 2>/dev/null || true; kept=""; fi
    rm -rf "$d"; echo "removed $name$kept; a pushed branch stays on GitHub"
    ;;
esac
BOXSCRIPT
onbox() { "${SSH[@]}" "$BOX" ". ~/.zshenv 2>/dev/null; bash -s -- $(printf '%q ' "$@")" <<<"$REMOTE"; }

cmd=${1:-}; [ -n "$cmd" ] || usage; shift
case "$cmd" in
  start)
    [ $# -ge 2 ] || usage
    NAME=$1; BRIEF=$2; shift 2; okname "$NAME"
    FROM=main; MODEL=sonnet
    while [ $# -gt 0 ]; do case "$1" in --from) FROM=$2; shift 2 ;; --model) MODEL=$2; shift 2 ;; *) usage ;; esac; done
    re_from='^[A-Za-z0-9._/-]+$'; re_model='^[][A-Za-z0-9._-]+$'
    [[ "$FROM" =~ $re_from && "$MODEL" =~ $re_model ]] || { echo "bad --from or --model" >&2; exit 2; }
    [ -s "$BRIEF" ] || { echo "brief file '$BRIEF' is missing or empty" >&2; exit 2; }
    "${SSH[@]}" "$BOX" "mkdir -p agents && cat > agents/$NAME.brief" < "$BRIEF"
    onbox start "$NAME" "$FROM" "$MODEL" "$MAX"
    onbox follow "$NAME"
    ;;
  follow|log|rm) [ $# -eq 1 ] || usage; okname "$1"; onbox "$cmd" "$1" ;;
  list) onbox list ;;
  *) usage ;;
esac
