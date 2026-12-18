# Security audit: untrusted text reaching the DOM and other injection sinks

Audited 2026-11-29. Read-only review of `src/`, `public/sw.js`, `ios/WhiskerWalk/*.swift`, `index.html`. Nothing was edited except this file. Line numbers were seen while other workers were editing, so each finding names the function and a quoted snippet as well.

## Status 2026-12-17

Re-read against the code of 2026-12-10 (full table: `docs/reviews/2026-12-10-security-audit-doc.md`) and again on 2026-12-17 (`docs/reviews/2026-12-17-security-audit-doc.md`). The findings below are left as written on 2026-11-29; this section says which still apply.

| # | Status 2026-12-17 |
|---|---|
| 1 | **Fixed.** `index.html` has a CSP meta; `docs/csp.md`; `test/csp.test.js`. The four inline `onerror=` are `data-hide-on-error` (`src/ui/placecard.js`). Residuals in `docs/csp.md` stand (inline styles, no frame-ancestors on Pages). |
| 2 | **Fixed.** `sanitizePetName` (`src/progfields.js`) is used in `src/progsanitize.js`. |
| 3 | **Fixed.** `src/colony.js` uses `safeRemoteName` for partner and invite names. |
| 4 | **Fixed.** `holidayflair.js`, `denshopview.js` and `denshop.js` all import `escapeHtml`; no local escaper is left in `src/`. |
| 5 | **Fixed.** `fetchFriendships` reads through the `friendships_of` RPC; no string-built filter is left. |
| 6 | **Mostly fixed.** Names and goal text are escaped (`src/journal.js`, `src/usage.js`, `src/ui/hud.js`); only catalog art/emoji in `src/journal.js` is bare (constant, allowlisted). |
| 7, 8, 9 | **Stand** as written. |
| 10 | **Fixed.** `NavigationRule.decide` only opens externally on a tapped main-frame navigation. |

Locations moved: the `outerHTML =` is now in `src/ui/homecolony.js`, the walk-ended `insertAdjacentHTML` in `src/boot/frameloop.js`; sink counts in the tables below are 2026-11-29 snapshots (80 `innerHTML =` assignments in 42 files on 2026-12-17, 4 of them `= ''` clears; 4 `insertAdjacentHTML`, 1 `outerHTML =`; `test/htmlsink.scan.test.js` is the live guard, not these counts). Not seen by the original audit and reviewed on 2026-12-10 with nothing found: the cat key (`src/catkey.js`), the family words key, play and speed reports (`src/logsend.js`, `src/perfupload.js`, `src/crashlog.js`), nearby messages (`sanitizeNearby`), the skateboard and holiday text. The loading screens (`src/splash/`) were reviewed on 2026-12-17: no HTML sink, no player text; the stored coat is validated before it reaches CSS.

## Verdict

**Nothing exploitable found.** Every path where another player, a cloud row, a restored save, a URL parameter or a network or Bonjour message controls text ends in one of: `textContent`, `escapeHtml(...)` at the sink, a closed vocabulary (enum id, catalog key), or a strict allowlist check (`safeRemoteName`, `validPetName`, `sanitizePhoto`, `isStrayName`). The weaknesses are defence-in-depth gaps (no CSP, one save field not validated on load, content-safety inconsistencies, duplicate escapers). Each is rated below as hardening or theoretical. None has a proof of exploitation.

How this was checked. All sinks were enumerated by grep over `src/`, `public/`, `index.html`, `ios/`. A script then parsed every template literal in `src/**/*.js` that contains a tag (about 1,196 `${...}` interpolations) and listed those not directly wrapped in `escapeHtml`/`esc`/`e` or a numeric coercion (957). I read every flagged expression whose identifier looks data-bearing (name, label, who, code, thumb, area, text, partner, stem and so on, 100 of them) and traced it to its origin. The rest (class names, `phrase(...)` catalog lines, SVG fragments, pre-escaped `*Html()` helper output, loop counters) were judged by sampling, not each one traced by hand. A sink that takes helper-built HTML (for example `padHtml`, `renderTradesHtml`) was checked in the helper.

## Ranked findings

| # | Sev | Where | What reaches it | Exploitable? | Suggested minimal fix |
|---|-----|-------|-----------------|--------------|-----------------------|
| 1 | Low (hardening) | `index.html` (no CSP anywhere: no `<meta http-equiv="Content-Security-Policy">`, no `_headers`/`netlify.toml`, none in `vite.config.js`) | Any future escaping slip. The page has an inline `<script>` (line ~59) and holds the cloud secret (`whisker-walk-secret`), the family content key (`whisker-walk-family-words`, `src/serieskey.js`) and the save in localStorage. | No, it only turns a future bug into a worse one. | Add a `<meta>` CSP: `default-src 'self'; script-src 'self' 'sha256-<hash of the inline boot script>'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' https://*.supabase.co wss://*.supabase.co; object-src 'none'; base-uri 'none'; frame-src 'none'; form-action 'none'`. **Untested.** First replace the four inline `onerror=` attributes (see the sinks table) with one delegated `error` listener, or the place pictures will not hide on failure. Then needs a real run: three.js, workers, `blob:` audio/textures and the iOS `whiskerwalk:` origin may need extra sources (`'self'` should cover the scheme, but confirm in WKWebView). Ship report-only first. |
| 2 | Low (theoretical) | `src/progression.js` `sanitizeState`: `petName: typeof parsed.petName === 'string' ? parsed.petName.slice(0, 16) : null` (~line 1365) | A restored or cloud-loaded save's own `petName` is length-capped only, not checked with `validPetName`. A 16-char payload such as `<svg onload=x()>` survives load. Attack route: attacker uploads a save to a code, child types the code into "Load from cloud". | Not today. Every sink I traced escapes it: `homebase.js` `renderSavedName` / `renderNameBox` use `escapeHtml(name)`, including the `value="..."` attribute. It also goes out via `pushProfile`, and receivers run `safeRemoteName`. It is the only hand-entered field that is "validated at input, not at load". | In `sanitizeState` use `validPetName(p) ? p : null` (import from `net.js`; check for an import cycle, `offeredWalkingName` in `ui/walkingname.js` may already pull it). Add a test beside `test/namesafety.test.js` that loads a save with a markup name. |
| 3 | Low (content safety, not XSS) | `src/colony.js` invite parse (~line 580) `joinerPetName: validPetName(inv.joiner_pet_name) ? ... : SAFE_PET_NAME`, and the partner parse (~line 436) `petName: validPetName(v.petName) ? v.petName : 'your partner'`; shown in `ui/colonypanel.js` `escapeHtml(invite.joinerPetName)` | Names from the colony server rows are checked with `validPetName` only. Every other receive path uses `safeRemoteName`, which also applies `NEW_NAME_BLOCKLIST` (urls and handles spelled in letters, for example "discord", "snapchat", and rude words). So a letters-only name containing one of those words shows on the "X wants to share your cats" card and as the partner's name. | Escaped, so no injection. A child could be shown a contact-bait name via this one path. The joiner must know the 6-char invite code, so reach is narrow. | Use `safeRemoteName` (or `goodNewPetName`) in both places. `net.js` is already imported by `colony.js`. |
| 4 | Info | `src/ui/holidayflair.js` line ~60: `const esc = (s) => String(s).replace(/[&<>"]/g, ...)` (no `'`); `src/ui/denshopview.js` line ~107 re-implements all five | Local duplicate escapers. Holidayflair's is only used for element content from constant greeting text (line ~138), so the missing `'` is unreachable. | No. | Import `escapeHtml` from `../escapehtml.js` in both, so the regression scan has one escaper to trust. |
| 5 | Info | `src/cloud.js` `fetchFriendships`: ``select('friendships', 'or', `a_id.eq.${myId},b_id.eq.${myId}`)`` | A PostgREST filter built by string interpolation (fallback path, used when no secret or the RPC is missing). `myId` is this device's own player id from localStorage. | No. It would need an attacker who can already write this device's localStorage. | Validate `myId` against the UUID shape before building the filter, or drop the fallback once v8 is everywhere. |
| 6 | Info | `src/ui/journal.js` `renderJournalHtml` (`${c.name}`, `${c.art \|\| c.emoji}`), `src/usage.js` `usageHtml` (`${r.name}`), `src/ui/hud.js` `setGoals` (`${g.text}`) | Interpolated without `escapeHtml`. All origin in static catalogs (`CRITTER_INFO`, usage ids, `GOAL_POOL`). `walkresume.js` restores goal ids only and rebuilds text from the pool, so a saved walk cannot supply text. | No. Constant today. | Wrap in `escapeHtml` anyway: free, and it removes three entries from the allowlist described below. |
| 7 | Info | `src/ui/hud.js` `setHint`/`setPrompt` -> `padHtml(text)` -> `innerHTML` | Prompt and hint lines carry partner and ghost names (`interactions.js`: `` `E — touch noses with ${remote.petName}` ``). Only lines containing `⟦` go through `padHtml`. | No. `tv/glyphs.js` `glyphify` escapes every non-token run with `escapeHtml`. Names cannot contain `⟦` anyway. | None. Keep a test that `padHtml('<b>⟦confirm⟧')` escapes the `<b>`. |
| 8 | Info | `src/main.js` (`?soak=1` loads `soakseam.js`; `?perf` shows the readout) | URL-activated debug surface in production builds. | The soak seam is read-only by design (a test pins this). In the first ~140 lines I read, it exposes area, phase, renderer counts and position, not names, ids or secrets. I did not read the whole file. | Optionally gate behind `import.meta.env.DEV` or a build flag if the soak harness allows. |
| 9 | Info | `public/sw.js` | Only same-origin GET. Navigations are cached under the full request URL, so arbitrary `?x=N` navigations each add a cache entry (bounded in practice by the `otherPages` prune after a successful top-up). Cross-origin (Supabase) is never touched. No user data cached. | No. | Optionally `cache.put` the navigation under `INDEX` only when the path is `/`. |
| 10 | Info | `ios/WhiskerWalk/GameViewController.swift` `decidePolicyFor` / `NavigationRule.decide` | Any `http(s)/mailto/tel` navigation (any frame, not only main) is handed to `UIApplication.open`; `whiskerwalk` and `about` are allowed; all else cancelled. | No. No code in `src/` sets `location`, `window.open`, an `<a href>` or an `<iframe>`. If one were ever injected, it could trigger a Safari, mail or phone hand-off. | Optionally restrict `.openExternally` to `navigationAction.targetFrame?.isMainFrame == true` and a user-initiated `navigationType == .linkActivated`. |

## Things deliberately checked and found sound (not padding, they were the likeliest places to be wrong)

- **`escapeHtml`** (`src/escapehtml.js`): replaces `& < > " '` with entities, coerces `null`/`undefined` to `''`, one dependency-free implementation re-exported by `game/util.js`. Correct for text and for quoted attribute values. It is not safe for unquoted attributes, `javascript:` URLs or inline script/CSS contexts, and no code uses it in those.
- **Attribute contexts**: every interpolation I saw inside `"..."` attributes from non-constant data is escaped at the sink (`data-player-id`, `aria-label="Hide ..."`, `data-cat`, `data-trade-id`, `value=`, `data-cat-fix`, `<img src="${escapeHtml(thumb)}" alt=...>`). `style="..."` attributes only take computed numbers (`Math.round`, `.toFixed`, percentages) or palette constants.
- **Names on receive**: `net.js` `safeRemoteName` (regex `^[A-Za-z][A-Za-z -]{1,15}$`, no multiline flag, then both blocklists) and `safeRemoteBreed` (own-key of `PERSONALITIES`). Applied at: `remotecats.js` `sanitizeProfile`, `ghosts.js` `sanitizeGhostProfile`, `homebase.js` (roster chips, nearby rows, friends list, hidden list, friend-code candidate), `rooms.js`, `crossing.js`, `netevents.js`, `marketplay.js`. Room `capRoster` caps at 4 and drops entries without a string id. Chat is an enum (`chat.js` `isValidChatMsg` requires `phraseId` in the catalog; peers show catalog text, never sent text). `isValidEventMsg` only checks `v/id/type` and a 2 KB size cap, so event payload fields are checked by the handlers; the ones that reach the screen go through `safeRemoteName` and `textContent` toasts (`hud.js` `showToast`: `el.textContent = words(item)`).
- **Stray and colony cats**: names are checked with `isStrayName` (a `Set` of the three name blocks, so `__proto__` is just a stranger). `colonypanel.js` `catCard` escapes `name`, `headline`, `breed`, `fed/where/found` strings and `data-cat`. Trades: every id and item name is looked up in the catalog with `own()` before display.
- **Restored/cloud saves**: `album.js` `sanitizePhoto` (thumb must start `data:image/`, label/area capped at 80, date must match `YYYY-MM-DD`; used only in `<img src>`, where SVG cannot run script), `progression.js` `sanitizeFriends` (name length, breed against catalog) and `asFiniteNonNeg` coercion for every number printed via `innerHTML`. `homebase.js` album and friends renders escape again at the sink.
- **URL parameters** (about 25 readers): all are `=== '1'`/`!== '0'` flags, enum compares (`suit`, `holiday`, `profile`, `rung`, `tv`) or numeric. None reaches the DOM, `location` or a fetch.
- **iOS bridge**: page-to-shell messages are validated (`NearbyCommand.from`: `op` enum, `NearbyRoom` byte-checked ASCII `[A-Z0-9]{4}` code and `[A-Za-z][A-Za-z -]{1,15}` name; Haptic and Launch handlers check the body and `isMainFrame`). Shell-to-page: `NearbyNews.eventScript` builds `evaluateJavaScript` from `JSONSerialization` of already-validated rooms, and `game/nearby.js` `sanitizeNearby` re-validates (code regex, `validPetName`, dedupe, cap) before use. Bonjour discovery info is limited to 8 keys and re-checked on receive. `BundleSchemeHandler` / `WebRoot.fileURL`: serves only `whiskerwalk://app/`, decodes then `standardizedFileURL`, requires the `root/` prefix, refuses directories. `isInspectable` is `#if DEBUG` only. The app's JS bridge is not exposed to subframes.
- **Keys and secrets**: `src/secrets.js` is the unicorn/UFO secret-creature module, not credentials. The Supabase URL and anon key are `VITE_*` (public by design; protection is the RLS and RPC `p_secret` model in `docs/supabase-*.sql`, which I did not audit). `.env.local` is git-ignored; no `service_role`, `sb_secret`, private-key or `sk_` strings in tracked files (the one regex hit, `tools/verify/verify-moor-beauty.html`, is base64 image data). The per-device cloud secret and family key live only in localStorage and are documented as never synced. The server does not validate `pet_name`, so the client check above is the only defence for display names. That is by design (`ghosts.js` comment) but worth remembering when changing it.

## Sinks reviewed and judged safe

| Sink | Count in `src/` | Notes |
|---|---|---|
| `x.innerHTML = ...` | 64 assignments in 29 files | All reviewed. Fed by: constants, numbers, catalog ids/names, escaped templates, helper `*Html()` output with escaping inside. `innerHTML = ''` clears (about 12) trivially safe. |
| `insertAdjacentHTML` | 4 (`freshcat.js` x3, `main.js` x1) | `freshcat` uses `a.escapeHtml`/`e()` and phrase catalog; `main.js` inserts the constant `WALK_ENDED_LINE`. |
| `outerHTML =` | 1 (`homebase.js`, player-pets roster) | Built from the escaped `rowsHtml` above. |
| `document.write`, `eval`, `new Function`, `srcdoc`, `window.open`, `location.* =`, `.href =` | 0 | |
| `setAttribute` of `href`/`src`/`style`/`on*` | 0 | Only `aria-label`, `data-more`, `data-text` and similar, set from escaped or catalog text. |
| `el.src =` | 1 (`catstage.js`) | Own generated thumbnail data URL. |
| `style.cssText =` | about 8 | Computed numbers and constants (`visitcelebration.js` rounds every value). |
| `postMessage` | outbound only (haptics, nearby, launch signal to the iOS shell) | No `message` event listeners. |
| Inline event handlers in templates | 4, all `onerror="this.remove()"` / `this.style.display='none'` on place-picture `<img>` (`ui/dressingroom.js` x2, `ui/homebase.js` ~1972, `ui/placecard.js` ~48) | Constant handler text; only the `src` is interpolated and it is escaped. Everything else uses `addEventListener` / `data-*` delegation. These four would be blocked by a strict CSP (`script-src` without `'unsafe-inline'`/`unsafe-hashes`), so finding 1 must replace them with a capture-phase `error` listener first. |
| `<a href>`, `<iframe>`, `<object>`, `<embed>` in templates | 0 | Only `<form>` in `redeem.js` (local, no action). |
| `tools/verify/*.html` | not shipped | Dev harnesses (mostly git-ignored `verify-*.html`); they use innerHTML with constants and are not a build entry. |

## Proposal: an automated regression check (built, see "Regression check" below)

Goal: a new `${expr}` inside an HTML-building template, or a new `innerHTML` sink, fails CI until a person says why it is safe. Two layers.

### Layer 1: cheap bans in ESLint (`eslint.config.js`, already run by `npm run lint`)

Add to the `src/**/*.js` block:

```js
'no-restricted-syntax': ['error',
  { selector: "CallExpression[callee.object.name='document'][callee.property.name='write']", message: 'document.write is banned' },
  { selector: "CallExpression[callee.name='eval'], NewExpression[callee.name='Function']", message: 'eval / new Function is banned' },
  { selector: "AssignmentExpression[operator='+='][left.property.name=/^(innerHTML|outerHTML)$/]", message: 'build the whole string once; += re-parses and hides escaping' },
  { selector: "CallExpression[callee.property.name='setAttribute'][arguments.0.value=/^(on.*|href|src|srcdoc|style|formaction)$/i]", message: 'dynamic URL/handler/style attribute: use a property or add to the allowlist' },
  { selector: "AssignmentExpression[left.property.name=/^(href|srcdoc|outerHTML)$/]", message: 'needs review' },
],
```

Allow-by-exception with `// eslint-disable-next-line no-restricted-syntax -- why`. Today the first four have 0 hits, so this lands green.

### Layer 2: a vitest scan with a reviewed allowlist (`test/htmlsink.scan.test.js`)

The suite already has this style of test (`test/padkeys.scan.test.js`, `test/privacyscan.test.js`). Use `espree` or `acorn`, both already in `node_modules` through ESLint/Vite; pin as a devDependency if used directly.

Algorithm:

1. Parse every `src/**/*.js` (skip `src/**/*.d.ts`). Walk the AST with a parent stack.
2. **Sink detection** (what counts as "HTML-building"):
   - the right side of an assignment to `.innerHTML` / `.outerHTML`, the second argument of `insertAdjacentHTML`;
   - any `TemplateLiteral` whose quasis contain `/<[A-Za-z\/!]/` (a tag), wherever it sits (it is usually built in a helper and returned, so the sink alone is not enough);
   - any `BinaryExpression '+'` chain with a string literal containing a tag.
3. **For each interpolated expression** classify as safe if it is: a call to `escapeHtml`, `esc`, `e`, `a.escapeHtml` (callee name in `ESCAPERS`); a numeric literal; `Math.*(…)`, `Number(…)`, `.toFixed(…)`, `Math.round(…)`; `phrase(...)`/`tutorialLine(...)`/`denWord(...)` only if the file also escapes them at use (so do not auto-trust these: put them on the allowlist or wrap them); a nested template literal or a call whose callee ends in `Html` or `Svg` (a helper that is itself scanned, so its own interpolations are classified in its own file); a `?:`/`&&`/`||` whose branches are all safe; an empty string.
   - Anything else is **unclassified**.
4. **Allowlist** `test/htmlsink.allow.json`, keyed by a stable id that does not depend on line numbers: `"<file>::<enclosing function name>::<expression source, whitespace-collapsed>"` -> `{ "count": <occurrences>, "why": "constant catalog name (CRITTER_INFO)" }`. The test fails if (a) an unclassified expression is not in the allowlist or appears more times than `count`, or (b) an allowlist entry no longer matches anything (a ratchet: stale entries must be deleted, so the list only shrinks). `why` is required and non-empty. Generate the first baseline with a script mode (`UPDATE_HTMLSINK=1 npx vitest run test/htmlsink.scan.test.js` writes the file with `why: "TODO"`, and a second check fails on any `TODO`). A reviewer then fills each `why`.
5. **Extra hard rule inside the same test**: an identifier whose name matches `/(pet|player|friend|partner|remote|ghost|joiner|inviter|label|caption|thumb|code|msg|message|title|text)$/i` may never be allowlisted bare; it must be wrapped in an escaper. This forces the real risk (names and text that could come from outside) to stay escaped at the sink, even when someone is tempted to add an allowlist line.
6. Size estimate from today's tree: about 957 unclassified by the naive script, but after rules 3 (nested helpers, numeric, phrase-wrapped) I expect on the order of 100 to 200 allowlist entries, mostly constants. Landing it means writing `why` once per file group (for example "ui/denshop.js: all ids from DEN_ITEMS"), and the allowlist format can accept a per-file wildcard `"src/ui/territorymap.js::*"` with a reason for files that build SVG from computed numbers only. Keep wildcards rare, since they hide new interpolations.

### Layer 3: runtime fixtures (small, high value)

One parameterised test that feeds the sentinel `"><img src=x onerror=window.__pwn=1>` and `<svg onload=...>` (16 chars) through each untrusted entry point and asserts `document.querySelector('img[src=x], svg[onload]')` is null: presence roster, `profiles_by_ids` row, `colony` partner/invite/trade rows, friend-code lookup row, a restored save's `petName`/`friends`/`album`, nearby event. `test/homebase.safety.test.js`, `test/netsafety.test.js`, `test/rooms.safety.test.js` and `test/walk.safety.test.js` already cover about half; the restored-save `petName` case (finding 2) is the notable gap.

## Out of scope / not verified

- Server-side RLS and the SQL RPCs in `docs/supabase-*.sql` (who may write a `profiles`, `friendships` or `colony` row). The client assumes hostile rows, which is the right assumption, but the server is the other half.
- The family build (`IS_FAMILY`, sealed word sets, `seriescrypto.js`): read only to confirm key storage; the crypto itself was not reviewed.
- `dist/` and `ios/web/` build output, `tools/`, `scripts/` (dev only).
- Dependency vulnerabilities (`npm audit`).

## Regression check (built)

Layers 1 and 2 above now exist. See `docs/htmlsink-check.md` for the how-to.

- **Layer 1** is in `eslint.config.js` and runs with `npm run lint`: `no-eval`, `no-new-func`, `no-implied-eval`, `no-restricted-properties` (`document.write`/`writeln`) and `no-restricted-syntax` (`innerHTML +=`, `outerHTML =`, non-literal `insertAdjacentHTML`, `href`/`srcdoc` assignment, `setAttribute` of `href`/`src`/`srcdoc`/`style`/`on*`/`formaction` with a non-literal). Scoped exceptions (`eslint.config.js`): `outerHTML =` in `src/ui/homecolony.js`; `insertAdjacentHTML` in `src/ui/freshcat.js`, `src/main.js` and `src/boot/frameloop.js`. Not banned: `setAttribute` with a computed name (three.js `geometry.setAttribute` makes it unusable).
- **Layer 2** is `test/htmlsink.scan.test.js` (scanner in `test/helpers/htmlsink.js`, allowlist in `test/htmlsink.allow.json`). It resolves local `const`s, private-function parameters and array pushes, so the allowlist holds only what needs a judgement. A new `${expr}` in an HTML template that is neither provably safe nor listed fails the test; a listed entry that no longer matches also fails (the list only shrinks).
- A bare identifier that looks like player text (`name`, `label`, `text`, `caption`, ...) can never be allowlisted: escape it in `src/`.
- The test also pins audit findings that are not interpolations (`KNOWN_FINDINGS` is empty today: `F2` and `F3` are fixed). A new one makes the test ask for an entry.
