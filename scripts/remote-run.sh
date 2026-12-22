#!/bin/bash
# Run a command on the build box (the M2 Pro Mac mini) against THIS checkout: its commit plus any uncommitted
# edits, so full suites and builds do not load the owner's Mac (where the kids play). docs/build-box.md.
#   scripts/remote-run.sh -- npx vitest run                    (several words: run as given)
#   scripts/remote-run.sh -- 'npm run build && npm run headroom' (one string: run by bash, so && and | work)
# The commit goes by git push to a private mirror on the box (~/builds/ww.git, never GitHub); edits and new
# files go as a tar on top; each branch gets its own folder (~/builds/<branch>) whose node_modules are kept and
# reinstalled only when package-lock.json changes. Exit status is the command's. 3 = refused (a soak is
# running, or another run holds this branch's folder). The box may also be a Linux machine with Node (WW_BUILD_BOX=host).
# Env: WW_BUILD_BOX (default pniessen@Peters-Mac-mini.local), WW_BUILD_FORCE=1 runs even during a soak.
set -euo pipefail
BOX=${WW_BUILD_BOX:-pniessen@Peters-Mac-mini.local}
[ "${1:-}" = "--" ] && shift
[ $# -gt 0 ] || { echo "usage: scripts/remote-run.sh -- <command> [args...]" >&2; exit 2; }
if [ $# -eq 1 ]; then CMD=$1; else CMD=$(printf '%q ' "$@"); fi

ROOT=$(git rev-parse --show-toplevel); cd "$ROOT"
BRANCH=$(git rev-parse --abbrev-ref HEAD)
[ "$BRANCH" = HEAD ] && BRANCH="detached-$(basename "$ROOT")"
SLUG=$(printf '%s' "$BRANCH" | tr -c 'A-Za-z0-9._-' '-' | cut -c1-80)

TMP=$(mktemp -d)
SSH=(ssh -o BatchMode=yes -o ConnectTimeout=10 -o ControlMaster=auto -o "ControlPath=$TMP/cm" -o ControlPersist=120)
LOCKED=0
cleanup() {
  [ "$LOCKED" = 1 ] && "${SSH[@]}" "$BOX" "rm -rf builds/$SLUG.lock builds/$SLUG.overlay.tar builds/$SLUG.deleted builds/$SLUG.run.sh" 2>/dev/null || true
  "${SSH[@]}" -O exit "$BOX" 2>/dev/null || true
  rm -rf "$TMP"
}
trap cleanup EXIT

# 1. Refuse during a soak night or a parallel run of this branch; seed the mirror from GitHub once.
"${SSH[@]}" "$BOX" bash -s -- "$SLUG" "${WW_BUILD_FORCE:-0}" <<'PREP'
set -euo pipefail
slug=$1; force=$2
mkdir -p ~/builds
if [ "$force" != 1 ] && pgrep -f 'soak-night\.mjs|scripts/soak\.mjs' >/dev/null; then
  echo "refusing: a soak is running on the build box (WW_BUILD_FORCE=1 runs anyway)" >&2; exit 3
fi
mkdir ~/builds/"$slug".lock 2>/dev/null || { echo "refusing: another run holds ~/builds/$slug (if it is stale: ssh in and rm -r ~/builds/$slug.lock)" >&2; exit 3; }
[ -d ~/builds/ww.git ] || git clone -q --bare https://github.com/pniessen/whisker-walk.git ~/builds/ww.git
PREP
LOCKED=1

# 2. The commit, by push to the box's own mirror (the hooks are skipped: this is not GitHub).
GIT_SSH_COMMAND="ssh -o BatchMode=yes -o ControlPath=$TMP/cm" git push -q --no-verify "$BOX:builds/ww.git" "+HEAD:refs/heads/rr/$SLUG"

# 3. Uncommitted edits and new files (not ignored ones), and deleted files.
{ git diff -z --name-only --no-renames HEAD; git ls-files -z -o --exclude-standard; } | while IFS= read -r -d '' f; do { [ -e "$f" ] || [ -L "$f" ]; } && printf '%s\0' "$f"; done > "$TMP/files"
git diff -z --name-only --no-renames --diff-filter=D HEAD > "$TMP/deleted"
tar -cf "$TMP/overlay.tar" --null -T "$TMP/files"
EDITS=$(tr -cd '\0' < "$TMP/files" | wc -c | tr -d ' ')
"${SSH[@]}" "$BOX" "cat > builds/$SLUG.overlay.tar" < "$TMP/overlay.tar"
"${SSH[@]}" "$BOX" "cat > builds/$SLUG.deleted" < "$TMP/deleted"

# 4. Check out, lay the edits on top, install if the lockfile changed, run (the runner goes up as a file so the
#    command's stdin is not the script).
cat > "$TMP/run.sh" <<'RUN'
set -euo pipefail
slug=$1; cmd=$(printf '%s' "$2" | base64 --decode); edits=$3
B=$HOME/builds; D=$B/$slug
NODE_BIN=$(ls -d "$HOME"/soak/node-v*-darwin-arm64/bin /opt/node/bin 2>/dev/null | tail -1 || true)
[ -n "$NODE_BIN" ] || { echo "no Node in ~/soak or /opt/node on the build box" >&2; exit 3; }
AWAKE=(); command -v caffeinate >/dev/null && AWAKE=(caffeinate -i)
export PATH="$NODE_BIN:$PATH"
[ -d "$D/.git" ] || git clone -q --shared "$B/ww.git" "$D"
cd "$D"
git fetch -q origin "+refs/heads/rr/$slug:refs/remotes/rr/$slug"
git checkout -q --force --detach "refs/remotes/rr/$slug"
git clean -fdq   # new files from an earlier run; ignored ones (node_modules, dist) stay
tar -xf "$D.overlay.tar"
while IFS= read -r -d '' f; do rm -f -- "$f"; done < "$D.deleted"
lock=$(shasum package-lock.json | cut -d' ' -f1)
if [ ! -d node_modules ] || [ "$(cat "$D.lockhash" 2>/dev/null)" != "$lock" ]; then
  echo "== npm ci (package-lock.json changed)"; npm ci --no-audit --no-fund --loglevel=error; echo "$lock" > "$D.lockhash"
fi
echo "== $(hostname -s) ~/builds/$slug: $(git log --oneline -1 | cut -c1-70) + $edits uncommitted file(s)"
echo "== \$ $cmd"
start=$SECONDS; set +e
${AWAKE[@]+"${AWAKE[@]}"} bash -c "$cmd"; st=$?
echo "== exit $st after $((SECONDS - start)) s on the build box"
exit $st
RUN
"${SSH[@]}" "$BOX" "cat > builds/$SLUG.run.sh" < "$TMP/run.sh"
CMD64=$(printf '%s' "$CMD" | base64 | tr -d '\n')
set +e
"${SSH[@]}" "$BOX" bash builds/$SLUG.run.sh "$SLUG" "$CMD64" "$EDITS" </dev/null
exit $?
