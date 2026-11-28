#!/usr/bin/env bash
# 08:00: put the screen settings back from ~/soak/power-orig.txt and write a confirmation line to
# ~/soak/power-restored.txt, which the morning report quotes.
FILE="$HOME/soak/power-orig.txt"
DONE="$HOME/soak/power-restored.txt"
stamp="$(date '+%Y-%m-%d %H:%M')"
if [ ! -s "$FILE" ]; then echo "$stamp NOT restored: $FILE is missing or empty" >> "$DONE"; exit 0; fi
n=0; bad=0
# each line: schema, key, then the rest of the line is the value (e.g. uint32 300, or 'suspend')
while read -r schema key value; do
  case "$schema" in ''|\#*) continue ;; esac
  [ -n "$value" ] || continue
  gsettings set "$schema" "$key" "$value" || bad=$((bad+1))
  now="$(gsettings get "$schema" "$key")"
  [ "$now" = "$value" ] || bad=$((bad+1))
  n=$((n+1))
done < "$FILE"
if [ "$n" -eq 0 ]; then
  echo "$stamp NOT restored: $FILE has no "schema key value" lines (unknown format)" >> "$DONE"
elif [ "$bad" -eq 0 ]; then
  echo "$stamp screen settings restored from power-orig.txt ($n keys, checked)" >> "$DONE"
  mv "$FILE" "$FILE.restored"
else
  echo "$stamp restore had $bad problem(s) in $n keys; check the screen settings" >> "$DONE"
fi
tail -n 1 "$DONE"
