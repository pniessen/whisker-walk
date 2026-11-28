#!/usr/bin/env bash
# ExecStartPre of whiskersoak.service: look at what the Dell can do tonight and write soak-out/preflight.json.
# It never fails: soak-night reads the file and adapts the lanes (no Wayland session -> software lane only and
# says so in the report; a missing render node -> its jobs move to the other hardware lane).
ROOT="$(cd "$(dirname "$0")/../../../.." && pwd)"
mkdir -p "$ROOT/soak-out"
RT="${XDG_RUNTIME_DIR:-/run/user/1000}"
WL="${WAYLAND_DISPLAY:-wayland-0}"
yes_no() { if "$@"; then echo true; else echo false; fi; }
w="$(yes_no test -S "$RT/$WL")"
a="$(yes_no test -r /dev/dri/renderD128)"
b="$(yes_no test -r /dev/dri/renderD129)"
printf '{"wayland":%s,"renderD128":%s,"renderD129":%s,"at":"%s"}\n' "$w" "$a" "$b" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" > "$ROOT/soak-out/preflight.json"
echo "soak-precheck: wayland=$w renderD128=$a renderD129=$b"
exit 0
