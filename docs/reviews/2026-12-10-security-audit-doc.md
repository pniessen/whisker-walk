# Review 2026-12-10: does docs/security-audit.md still describe the real sinks?

Read-only review of `docs/security-audit.md` (written 2026-11-29) against `main` as of 2026-12-10. No code touched. `docs/PRIVACY.md` and `.github/SECURITY.md` were read only.

**Short answer:** the audit's verdict (nothing exploitable) still holds, but its top finding is out of date. A CSP exists, the four inline `onerror=` handlers are gone, the restored-save `petName` and colony-name gaps are fixed, and the escape scan runs with an empty known-findings list. Three findings still stand (all Info). The sections that said "proposal" now describe built things. No real new sink was found; four follow-ups for the owner are listed at the end.

## Findings table

| # | Audit says (file:line) | Repo says (file:line) | Status | Fix |
|---|---|---|---|---|
| 1 | No CSP anywhere; inline `<script>` and four inline `onerror=` (`docs/security-audit.md:7`, `:15`, `:49`) | `index.html:9` carries the CSP meta (script-src `'self'` + one sha256, no `unsafe-eval`, `object-src 'none'`); `docs/csp.md` explains it; `vite.config.js` recomputes the hash and adds the Supabase origin; `test/csp.test.js` pins it | **Fixed** | Marked in the audit. Residuals listed in `docs/csp.md` stand: `style-src 'unsafe-inline'`, no `frame-ancestors`/reporting on Pages, iOS and Safari not proved on a device. |
| 1b | Four inline `onerror=` on place pictures (`:49`) | `data-hide-on-error` / `data-remove-on-error` plus one capture listener, `src/ui/placecard.js:20-31`, used at `placecard.js:69`, `dressingroom.js:475` | **Fixed** | none |
| 2 | `sanitizeState` keeps `petName` with `slice(0,16)` only (`:16`) | `src/progsanitize.js:577` `petName: sanitizePetName(parsed.petName)`; `src/progfields.js:323`. The audit's own last section already says F2 was fixed | **Fixed** | Marked. |
| 3 | Colony invite and partner names use `validPetName` only (`:17`) | `src/colony.js:436`, `:580`, `:585` all use `safeRemoteName(..., SAFE_PET_NAME)`; `KNOWN_FINDINGS` is `[]` (`test/htmlsink.scan.test.js:16`) | **Fixed** | Marked. |
| 4 | Duplicate escapers in `holidayflair.js` and `denshopview.js` (`:18`) | `holidayflair.js` imports `escapeHtml` (`:10`); `denshopview.js` imports it (`:25`). A local copy remains: `src/ui/denshop.js:38` (full five characters, so correct) | **Mostly fixed; one copy stands (Info)** | Replace `denshop.js:38` with the shared import. Not done here (no code). |
| 5 | `fetchFriendships` builds a PostgREST `or` filter by string (`:19`) | `src/cloud.js:190-195` now reads only through the `friendships_of` RPC with `p_secret`; no `a_id.eq` string anywhere in `src/` | **Fixed** | Marked. |
| 6 | `journal.js`, `usage.js`, `hud.js` interpolate catalog text unescaped (`:20`) | Still: `src/journal.js:147` `${c.name}`, `src/usage.js:93` `${r.name}`, `src/ui/hud.js:411` `${g.text}`; all on the allowlist with a reason | **Stands (Info)** | Wrap in `escapeHtml`; removes allowlist entries. |
| 7 | `padHtml` escapes non-token runs (`:21`) | `src/ui/hud.js:8`, `:128`, `:181` unchanged; scan treats `padHtml` as an escaper | **Stands (sound, no fix needed)** | Keep the `padHtml('<b>⟦confirm⟧')` test. |
| 8 | `?soak=1` and `?perf` in production builds (`:22`) | `src/main.js:310` soak seam still URL-activated; `main.js:136` `?perf` still read, never saved | **Stands (Info)** | Optional gate; unchanged. |
| 9 | Service worker caches navigations under the full URL (`:23`) | `public/sw.js:258-262` same `cache.put(request, copy)` | **Stands (Info)** | Optional. |
| 10 | iOS `.openExternally` for any frame (`:24`) | `ios/WhiskerWalk/NavigationRule.swift:28` now cancels unless `tapped && mainFrame`; `GameViewController.swift:280` passes both | **Fixed** | Marked. |
| 11 | "Proposal: an automated regression check" (`:53-92`) | Layers 1 and 2 built; the audit's own "Regression check (built)" section already says so. `docs/htmlsink-check.md`; `eslint.config.js:12-64`; `test/htmlsink.allow.json` | **Fixed (doc wording)** | Marked as built. Layer 3 (runtime fixtures) is partly covered by the existing `*.safety.test.js` files; not re-verified here. |
| 12 | `outerHTML =` is in `homebase.js` (`:43`, `:105`); `main.js` holds `insertAdjacentHTML` | `outerHTML` is now `src/ui/homecolony.js:187` (override `eslint.config.js:54-57`); the walk-ended insert is `src/boot/frameloop.js:61` (override `:59-62`), constant `WALK_ENDED_LINE`. Both still escaped or constant | **Stale location, still safe** | Locations updated in the status section. |
| 13 | Counts: 64 `innerHTML` assignments; 4 `insertAdjacentHTML` (`:41-42`) | Now about 73 non-empty `innerHTML` assignments; 4 `insertAdjacentHTML` (`freshcat.js` x3, `frameloop.js` x1); 1 `outerHTML`. The scan covers them all (list only shrinks) | **Stale numbers** | Counts are a snapshot; trust the scan, not the table. |

## New since 2026-11-29 (the audit never saw these)

| # | Area | Repo says | Verdict |
|---|---|---|---|
| N1 | Cat key / log in to my cat | `src/catkey.js`: four localStorage values (id, secret, cloud code, cloud secret); never rendered; a save code shares the save, not the key (`catkey.js:1-6`) | No DOM sink. Under the CSP these are only reachable by script that already runs. |
| N2 | Family words key | `src/serieskey.js`, `seriescrypto.js`: key in localStorage. No `innerHTML` in `serieskey.js` | No new sink. Crypto itself still not reviewed (audit's "out of scope" stands). |
| N3 | Telemetry and crash reports | `src/logsend.js` (one `fetch` POST, `TABLES` allowlist, `:38`), `src/perfupload.js` (strict `toPerfRow` allow-list), `src/crashlog.js:30-45` `sanitizeMessage` strips URLs, quoted text, `name=`, emails, ids, codes. Switch: `src/settings.js:59` `crashUpload: true` (on by default in every build, owner 2026-12-06) | Outbound only; no inbound HTML. The `connect-src` is the guard (`docs/csp.md`, family build gets the https origin only). **Privacy wording is the owner's**: see owner list. |
| N4 | Name safety | `src/namesafety.js`: `validPetName`, `goodNewPetName`, `NEW_NAME_BLOCKLIST`; `safeRemoteName` used for every receive path including colony (see #3) | Sound. |
| N5 | Nearby (Bonjour) messages | `src/game/nearby.js:89` `sanitizeNearby` re-validates code, name, dedupe, cap; use at `:243` | Sound. Swift side not re-read. |
| N6 | Cloud rooms | `src/rooms.js` no longer exists at that path; room names go through `safeRemoteName` as before (`docs/security-audit.md:30`). Not re-traced file by file | Not re-verified in depth. |
| N7 | Skateboard | `src/skate/*.js` have no `innerHTML`/`textContent` writes; words in `src/skate/words.js` are catalog text | No sink. |
| N8 | Holiday text | `src/ui/holidayflair.js`: `textContent` at `:108` and `:136`; `innerHTML` at `:130` is constant SVG, `:145` is `escapeHtml(greeting(...))` | Sound. |
| N9 | Loading screens (#720, #729) | No loading-screen source on `main` yet (`grep -i loadingscreen src` returns nothing) | **Cannot be reviewed until merged.** Add to the next pass. |
| N10 | URL parameters | About 55 files read `location.search`; every one I opened is `has(...)` or `=== '1'`/enum flags, plus the `?soak` regex test at `main.js:310`. No value from the URL reaches `innerHTML`, `location` or `fetch` | Matches the audit's claim. Sampled by name, not every one traced. |
| N11 | Family/CSP build modes | `vite.config.js:66-77` adds Supabase origins only | Sound. |

## Checked, nothing found

- `index.html` has exactly one inline script, allowed by hash; no inline `on...=` in `src/` templates (`test/csp.test.js` guards this).
- `src/escapehtml.js:4` still replaces all five of `& < > " '`; null becomes `''`.
- No `document.write`, `eval`, `new Function`, `srcdoc`, `window.open`, `location.* =`, `.href =`, `<a href>`, `<iframe>`, `message` event listener in `src/`.
- `KNOWN_FINDINGS` in `test/htmlsink.scan.test.js:16` is empty.
- `.github/SECURITY.md:28` and `:33` match `docs/csp.md` and `docs/security-audit.md` (no frame-ancestors on Pages; CSP and audit exist).
- No secret, `service_role` key or backup was written into this file.

## For the owner (not done here)

1. **Wording, yours to approve:** `docs/PRIVACY.md` and `.github/SECURITY.md` were read only. Neither names the audit's old "no CSP" line, so nothing there is stale as a result of this review. PRIVACY says reports are on by default (`:35`, `:74`), matching `src/settings.js:59`.
2. Follow-up (Info): replace the local escaper at `src/ui/denshop.js:38` with `escapeHtml` from `src/escapehtml.js`.
3. Follow-up (Info): wrap `src/journal.js:147`, `src/usage.js:93`, `src/ui/hud.js:411` in `escapeHtml` and drop their allowlist entries.
4. Follow-up: when the loading screens (#720, #729) land, run the scan and review any text they show (cat name, tips) for escaping.

No real new sink was found.

## Edits to docs/security-audit.md (all plain, no finding weakened)

1. Added a "Status 2026-12-10" section before "Verdict".
2. Appended "(built, see Regression check below)" to the "Proposal" heading.
