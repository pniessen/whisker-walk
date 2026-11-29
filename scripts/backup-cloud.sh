#!/usr/bin/env bash
# Take an offline, encrypted copy of the game's cloud data (saves, profiles, friend links, colonies).
#
#   SUPABASE_DB_URL='postgresql://...'  scripts/backup-cloud.sh          # asks for a passphrase (openssl, built into macOS)
#   SUPABASE_DB_URL=... AGE_RECIPIENT=age1...  scripts/backup-cloud.sh  # or encrypt to an age key, if you have age
#   (gpg is used when present and neither of the above is set up; BACKUP_PASSPHRASE=... skips the prompt)
#   scripts/backup-cloud.sh --check        # only report which tools are present (connects to nothing)
#
# The connection string is the project's DATABASE password URL (Supabase dashboard: Project settings > Database >
# Connection string). It is a secret: keep it in your shell or a password manager, never in the repo.
#
# This repository is PUBLIC, and so are its workflow artifacts and logs: the dump holds children's saves, so it is
# written OUTSIDE the repo, encrypted, and this script refuses to write anywhere inside a git checkout. It is meant
# to be run by hand from your own computer; see docs/RECOVERY.md for how often and how to test a restore.
set -euo pipefail

say() { printf '%s\n' "$*" >&2; }
need() { command -v "$1" >/dev/null 2>&1; }
# openssl's passphrase mode (pbkdf2 key stretching): the macOS openssl (LibreSSL) has it; probe so an old one is reported, not a surprise
openssl_ok() { need openssl && echo x | openssl enc -aes-256-cbc -pbkdf2 -iter 1000 -salt -pass pass:x >/dev/null 2>&1; }

if [ "${1:-}" = "--check" ]; then
  for t in pg_dump pg_restore age gpg; do if need "$t"; then say "found    $t"; else say "missing  $t"; fi; done
  if openssl_ok; then say "found    openssl (passphrase encryption works)"; else say "missing  openssl with -pbkdf2 (passphrase encryption)"; fi
  need pg_dump || { say "pg_dump is required (version 17 or newer, to match the project's Postgres 17). Postgres.app (postgresapp.com) has it: add /Applications/Postgres.app/Contents/Versions/17/bin to PATH."; exit 3; }
  if ! need age && ! need gpg && ! openssl_ok; then say "needs openssl (-pbkdf2), age or gpg to encrypt the dump."; exit 3; fi
  exit 0
fi

if [ -z "${SUPABASE_DB_URL:-}" ]; then
  say "SUPABASE_DB_URL is not set. See the header of this script, or docs/RECOVERY.md."
  exit 2
fi
need pg_dump || { say "pg_dump not found (install the Postgres 17 client tools, for example Postgres.app, and put its bin folder on PATH)."; exit 3; }

dir="${BACKUP_DIR:-$HOME/whisker-walk-backups}"
mkdir -p "$dir"
if git -C "$dir" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  say "refusing: $dir is inside a git checkout. Pick a folder outside the repo (BACKUP_DIR=...)."
  exit 2
fi

stamp="$(date -u +%Y%m%dT%H%M%SZ)"
plain="$dir/whisker-walk-$stamp.dump"
umask 077
# The public schema only (the game's tables and functions). The rate-limit tables are throwaway counters.
pg_dump "$SUPABASE_DB_URL" --format=custom --no-owner --no-privileges --schema=public \
  --exclude-table-data='public.ww_rate' --exclude-table-data='public.ww_counts' --file "$plain"

if need age && [ -n "${AGE_RECIPIENT:-}" ]; then
  age -r "$AGE_RECIPIENT" -o "$plain.age" "$plain"; out="$plain.age"
elif need gpg; then
  gpg --batch --yes --symmetric --cipher-algo AES256 -o "$plain.gpg" "$plain"; out="$plain.gpg"
elif openssl_ok; then
  # decrypt with:  openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -in FILE.dump.enc -out FILE.dump
  if [ -n "${BACKUP_PASSPHRASE:-}" ]; then
    openssl enc -aes-256-cbc -pbkdf2 -iter 600000 -salt -pass env:BACKUP_PASSPHRASE -in "$plain" -out "$plain.enc"
  else
    openssl enc -aes-256-cbc -pbkdf2 -iter 600000 -salt -in "$plain" -out "$plain.enc"   # asks for the passphrase twice
  fi
  out="$plain.enc"
else
  if [ "${ALLOW_UNENCRYPTED:-}" = "1" ]; then out="$plain"; say "WARNING: left unencrypted (ALLOW_UNENCRYPTED=1)."
  else rm -f "$plain"; say "no encryption tool (openssl with -pbkdf2, age with AGE_RECIPIENT, or gpg). Nothing was kept."; exit 3; fi
fi
[ "$out" = "$plain" ] || rm -f "$plain"
chmod 600 "$out"
say "wrote $out ($(wc -c < "$out" | tr -d ' ') bytes)"
if need shasum; then shasum -a 256 "$out" >&2; elif need sha256sum; then sha256sum "$out" >&2; fi
