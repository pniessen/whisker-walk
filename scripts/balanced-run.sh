#!/bin/zsh
# Run a heavy command on whichever of the two Macs has room, so both stay fully used (CLAUDE.md, "Use both Macs").
#   scripts/balanced-run.sh npx vitest run          a test run: goes to the Mac that is less busy per core
#   scripts/balanced-run.sh npm run build           a build: always here (its output, dist or a Board pack, must land here)
# This Mac (the laptop, 12 cores) and the build box (the Mac mini, 10 cores) each take 2 runs at once: 5 vitest workers
# here, 4 on the box through scripts/remote-run.sh. A test run goes where load per core is lower; when that Mac's two
# slots are full it takes the other. If the box refuses (exit 3: a soak, or this branch's folder busy) it runs here.
# Locks are mkdir folders under $TMPDIR; stale ones clear after 45 min. Exit status is the command's. docs/build-box.md.
L=${TMPDIR:-/tmp}/ww-balanced-run; mkdir -p $L
REPO=$(git rev-parse --show-toplevel 2>/dev/null || pwd)
BOX=${WW_BUILD_BOX:-pniessen@Peters-Mac-mini.local}
run_here() { if [[ "$1 $2 $3" == "npx vitest run" && "$*" != *maxWorkers* ]]; then "$@" --maxWorkers=5; else "$@"; fi; }
box_load() { ssh -o ConnectTimeout=5 "$BOX" "sysctl -n vm.loadavg" 2>/dev/null | awk '{print $2}' || echo 99; }
here_load() { sysctl -n vm.loadavg | awk '{print $2}'; }
testy=0; [[ ( "$*" == *vitest* || "$*" == *test:quick* ) && "$*" != *build* ]] && testy=1
try_here() { for s in 1 2; do if mkdir $L/here$s 2>/dev/null; then trap "rmdir $L/here$s 2>/dev/null" EXIT INT TERM; echo "== this Mac, slot $s: $*" >&2; run_here "$@"; exit $?; fi; done; }
try_box() {
  for s in 1 2; do
    if mkdir $L/box$s 2>/dev/null; then
      trap "rmdir $L/box$s 2>/dev/null" EXIT INT TERM
      echo "== build box, slot $s: $*" >&2
      "$REPO/scripts/remote-run.sh" -- env VITEST_MAX_WORKERS=4 "$@"; rc=$?
      [ $rc -ne 3 ] && exit $rc
      rmdir $L/box$s 2>/dev/null; trap - EXIT INT TERM; return 1
    fi
  done
}
while true; do
  if [ $testy = 1 ]; then
    bl=$(box_load); hl=$(here_load)
    if awk -v b="$bl" -v h="$hl" 'BEGIN{exit !(b/10 < h/12 && b < 12)}'; then try_box "$@"; try_here "$@"
    else try_here "$@"; awk -v b="$bl" 'BEGIN{exit !(b < 12)}' && try_box "$@"; fi
  else
    try_here "$@"
  fi
  find $L -maxdepth 1 \( -name 'here*' -o -name 'box*' \) -mmin +45 -exec rmdir {} \; 2>/dev/null
  sleep 20
done
