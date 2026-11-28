#!/usr/bin/env bash
# 21:25: switch screen blanking, the lock and suspend off for the night. The original values go to
# ~/soak/power-orig.txt (one "schema key value..." line each, space-separated) unless that file already holds originals,
# so a second night can never save the "off" values as the originals. power-restore.sh puts them back at 08:00.
FILE="$HOME/soak/power-orig.txt"
mkdir -p "$HOME/soak"
SETTINGS="org.gnome.desktop.session	idle-delay	uint32 0
org.gnome.desktop.screensaver	lock-enabled	false
org.gnome.desktop.screensaver	idle-activation-enabled	false
org.gnome.settings-daemon.plugins.power	sleep-inactive-ac-type	'nothing'
org.gnome.settings-daemon.plugins.power	sleep-inactive-ac-timeout	0"
if [ -s "$FILE" ] && awk 'NF >= 3 { ok = 1 } END { exit !ok }' "$FILE"; then
  echo "power-off: keeping the originals already in $FILE"
else
  [ -s "$FILE" ] && cp "$FILE" "$FILE.unparsed" && echo "power-off: $FILE is in an unknown format (copy in $FILE.unparsed); writing a new one"
  : > "$FILE"
  printf '%s\n' "$SETTINGS" | while IFS="$(printf '\t')" read -r schema key _; do
    printf '%s %s %s\n' "$schema" "$key" "$(gsettings get "$schema" "$key")" >> "$FILE"
  done
  echo "power-off: saved the originals to $FILE"
fi
printf '%s\n' "$SETTINGS" | while IFS="$(printf '\t')" read -r schema key value; do
  gsettings set "$schema" "$key" "$value"
done
echo "power-off: screen blank, lock and suspend are off"
