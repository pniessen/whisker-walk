#!/usr/bin/env bash
# ExecStart of whiskersoak.service: the night itself (Node lives in ~/soak/node-*/bin on the spare boxes).
ROOT="$(cd "$(dirname "$0")/../../../.." && pwd)"
cd "$ROOT" || exit 1
for d in "$HOME"/soak/node-*/bin; do [ -d "$d" ] && PATH="$d:$PATH"; done
export PATH
exec node scripts/soak-night.mjs --hours 10 --out "$ROOT/soak-out"
