#!/usr/bin/env bash
# ExecStartPre of whiskersoak.service: look at what the Dell can do tonight and write soak-out/preflight.json.
# It never fails: soak-night reads the file and adapts the lanes (no Wayland session -> software lane only and
# says so in the report; a missing render node -> its jobs move to the other hardware lane; a locked or blank
# screen -> display-asleep, software lane only).
ROOT="$(cd "$(dirname "$0")/../../../.." && pwd)"
mkdir -p "$ROOT/soak-out"
RT="${XDG_RUNTIME_DIR:-/run/user/1000}"
WL="${WAYLAND_DISPLAY:-wayland-0}"
yes_no() { if "$@"; then echo true; else echo false; fi; }
w="$(yes_no test -S "$RT/$WL")"
a="$(yes_no test -r /dev/dri/renderD128)"
b="$(yes_no test -r /dev/dri/renderD129)"
# Is the screen asleep? A locked or idle-blanked GNOME/Wayland session stops frame callbacks, so headed Chrome
# cannot draw and the night's hardware lanes would all fail. READ ONLY: this never unlocks or types anything.
sid="${XDG_SESSION_ID:-$(loginctl show-user "$(id -u)" -p Display --value 2>/dev/null)}"
display="ok"
if command -v loginctl >/dev/null 2>&1 && [ -n "$sid" ]; then
  ls="$(loginctl show-session "$sid" -p LockedHint -p IdleHint 2>/dev/null)"
  case "$ls" in *LockedHint=yes*|*IdleHint=yes*) display="display-asleep" ;; esac
elif ! command -v loginctl >/dev/null 2>&1; then
  display="unknown"
fi
if command -v gdbus >/dev/null 2>&1; then
  gs="$(gdbus call --session --dest org.gnome.ScreenSaver --object-path /org/gnome/ScreenSaver --method org.gnome.ScreenSaver.GetActive 2>/dev/null)"
  case "$gs" in *true*) display="display-asleep" ;; esac
fi
# No monitor at all (every display connector reads disconnected): headed Chrome on Wayland never finishes starting.
conn="$(cat /sys/class/drm/card*-*/status 2>/dev/null)"
if [ -n "$conn" ] && ! printf '%s\n' "$conn" | grep -qx connected; then display="display-asleep"; echo "soak-precheck: no monitor is connected"; fi
printf '{"wayland":%s,"renderD128":%s,"renderD129":%s,"display":"%s","at":"%s"}\n' "$w" "$a" "$b" "$display" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" > "$ROOT/soak-out/preflight.json"
echo "soak-precheck: wayland=$w renderD128=$a renderD129=$b display=$display"
if [ "$display" = "display-asleep" ]; then echo "soak-precheck: RED: the screen is locked or blank; hardware lanes will move to software"; fi
exit 0
