# The build box

The owner's M2 Pro Mac mini (`Peters-Mac-mini.local`, 10 cores, 32 GB) runs builds and full test suites so they do not load
the owner's own Mac, where the children play. `scripts/remote-run.sh` runs any command there against **this checkout**: its
commit plus uncommitted edits and new files.

```bash
scripts/remote-run.sh -- npx vitest run
scripts/remote-run.sh -- npx vitest run test/reef.test.js
scripts/remote-run.sh -- 'npm run build && npm run headroom'
```

Several words are run as given; one quoted string is run by `bash -c`, so `&&` and `|` work. The exit status is the
command's, so `&&` chains on your side work as they would locally. Output streams back as it happens.

## How it works

1. Over SSH (key auth from the owner's Mac), it refuses with exit 3 if an overnight soak is running on the box (`WW_BUILD_FORCE=1`
   runs anyway) or another run holds this branch's folder.
2. It pushes the checkout's commit to a private git mirror on the box (`~/builds/ww.git`, seeded once from GitHub). Nothing goes
   to GitHub.
3. It sends uncommitted edits and new (not ignored) files as a tar, and the list of deleted files.
4. On the box, `~/builds/<branch>` checks out that commit, lays the edits on top and reinstalls `node_modules` only when
   `package-lock.json` changed. Node is the one in `~/soak` (the soak's Node 26).

Each branch has its own folder, so two sessions on different branches can use the box at once. With 10 cores, two full suites
at the same time are fine; more will slow every run down. A full suite takes about 6 minutes there.

## When it does not fit

- **Something that needs this Mac**: the iOS app (`npm run ios:refresh`, Xcode), a browser you watch, the soak driver's own
  checks. Run those locally.
- **The privacy scan** (`node scripts/privacy-scan.mjs`): its word list is a gitignored local file that never leaves this Mac,
  so on the box it stops with "no private-denylist.local.txt". Run it locally.
- **The box is off or asleep**: `ssh` fails and the script stops. The box is set never to sleep (`pmset sleep 0`); if it went
  away, it was turned off or lost its network.
- **Another box**: `WW_BUILD_BOX=user@host scripts/remote-run.sh -- ...` (any Apple-silicon Mac with Node in
  `~/soak/node-v*-darwin-arm64` and git).

Folders under `~/builds` can be deleted at any time; the next run makes them again.
