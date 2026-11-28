#!/bin/bash
# Reproduce full-suite CPU starvation: N busy loops (default 3 per core), then run the given test files
# 5 times each. Kills only the loops it started. See docs/flaky-tests.md.
N=${LOAD:-$(( $(sysctl -n hw.ncpu 2>/dev/null || nproc) * 3 ))}
PIDS=()
trap 'kill "${PIDS[@]}" 2>/dev/null' EXIT
for ((i=0;i<N;i++)); do node -e 'for(;;){}' & PIDS+=($!); done
for f in "$@"; do for i in 1 2 3 4 5; do
  echo -n "$f #$i: "; npx vitest run "test/$f.test.js" 2>&1 | grep -E "^ +Tests|FAIL|timed out" | tr '\n' ' '; echo
done; done
