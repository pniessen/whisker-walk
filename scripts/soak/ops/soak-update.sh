#!/usr/bin/env bash
# Rolls the latest main onto a soak box before the night (soak plan section 4). Run by the Dell's systemd unit
# (ExecStartPre) and by the Mac's wrapper.sh. It never fails the night: on any problem it records why in
# soak-out/update-failed (line 1 the reason, line 2 "fallback=<dir>") and exits 0; soak-night then plays the previous
# build and the report shows it in red. Portable: no GNU-only flags (it must run on macOS too). No git stash, ever.
#   scripts/soak/ops/soak-update.sh
set -u
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$ROOT" || exit 0
OUT="$ROOT/soak-out"
mkdir -p "$OUT"
# Node on the spare boxes lives in ~/soak/node-*/bin
for d in "$HOME"/soak/node-*/bin; do [ -d "$d" ] && PATH="$d:$PATH"; done
export PATH

KEY="$(node scripts/soak/ops/nightkey.mjs 2>/dev/null || date +%Y-%m-%d)"
# one update per night: a restart by the watchdog must not change the build under a running night
if [ -f "$OUT/update-night.txt" ] && [ "$(cat "$OUT/update-night.txt")" = "$KEY" ]; then
  echo "soak-update: already done for night $KEY"
  exit 0
fi
PREV_BUILD="$(cat "$OUT/build.txt" 2>/dev/null || echo unknown)"
FALLBACK="dist"   # becomes dist-prev once the old build has been moved aside
rm -f "$OUT/update-failed"

fail() {
  printf '%s\nfallback=%s\n' "$1" "$FALLBACK" > "$OUT/update-failed"
  printf '%s\n' "$PREV_BUILD" > "$OUT/build.txt"
  echo "soak-update: FAILED: $1 (the night will run on $FALLBACK)"
  echo "$KEY" > "$OUT/update-night.txt"
  exit 0
}
step() { # step "name" command...
  local name="$1"; shift
  echo "soak-update: $name"
  "$@" || fail "$name failed"
}

step "restore the recorded fixture" git checkout -- test/fixtures/startup-kb.json
[ -z "$(git status --porcelain)" ] || fail "dirty working tree"
[ ! -e .env.local ] || fail "env present (.env.local must not exist on a soak box)"
step "git fetch" git fetch origin
step "git checkout main" git checkout main
step "git pull --ff-only" git pull --ff-only
step "npm ci" npm ci
rm -rf dist-prev
if [ -d dist ]; then mv dist dist-prev && FALLBACK="dist-prev"; fi
step "npm run build" npm run build
step "npm run build:ios" npm run build:ios -- --outDir dist-ios
# The stub-cloud build: the game talks to scripts/soak/stubcloud.mjs on 127.0.0.1:8799 (the stub server is B5's work).
# TODO(B5): start the stub server for the night in run-night.sh / wrapper.sh once scripts/soak/stubcloud.mjs exists.
echo "soak-update: stub-cloud build"
VITE_SUPABASE_URL=http://127.0.0.1:8799/stub VITE_SUPABASE_ANON_KEY=soak npm run build -- --outDir dist-stub || fail "stub-cloud build failed"
git rev-parse HEAD > "$OUT/build.txt"
echo "$KEY" > "$OUT/update-night.txt"
echo "soak-update: ok, build $(cat "$OUT/build.txt")"
exit 0
