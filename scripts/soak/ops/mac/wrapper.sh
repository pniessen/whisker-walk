#!/usr/bin/env bash
# What launchd runs at 21:30 (under caffeinate -dims, so the Mac stays awake): update to the latest main, then the night.
ROOT="$(cd "$(dirname "$0")/../../../.." && pwd)"
cd "$ROOT" || exit 1
for d in "$HOME"/soak/node-*/bin; do [ -d "$d" ] && PATH="$d:$PATH"; done
export PATH
"$ROOT/scripts/soak/ops/soak-update.sh"
exec node scripts/soak-night.mjs --hours 10 --out "$ROOT/soak-out"
