#!/usr/bin/env bash
# The watchdog, run every 5 minutes by a systemd timer (Dell) or a launchd agent (Mac): if soak-out/heartbeat.json
# says the night is running but is older than 10 minutes, restart the night. soak-night resumes its queue.
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$ROOT" || exit 0
for d in "$HOME"/soak/node-*/bin; do [ -d "$d" ] && PATH="$d:$PATH"; done
export PATH
node scripts/soak/ops/heartbeat-check.mjs "$ROOT/soak-out/heartbeat.json"
rc=$?
[ "$rc" -eq 10 ] || exit 0
echo "soak-watch: restarting the night"
if [ "$(uname)" = "Darwin" ]; then
  launchctl kickstart -k "gui/$(id -u)/org.whiskerwalk.soak"
else
  systemctl --user restart whiskersoak.service
fi
